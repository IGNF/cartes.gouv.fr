<?php

namespace App\ApiClient;

use App\ApiClient\Auth\AuthenticatedHttpClient;
use App\ApiClient\Auth\ServiceAccountHttpClient;
use App\ApiClient\Auth\ServiceAccountRetryStrategy;
use App\ApiClient\ErrorParser\EntrepotErrorParser;
use App\ApiClient\ErrorParser\EspaceCoErrorParser;
use App\ApiClient\ErrorParser\GeocaptchaErrorParser;
use App\Security\KeycloakTokenManager;
use App\Security\KeycloakUserinfoCheck;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\ParameterBag\ParameterBagInterface;
use Symfony\Component\HttpClient\RetryableHttpClient;
use Symfony\Contracts\Cache\CacheInterface;
use Symfony\Contracts\HttpClient\HttpClientInterface;

final readonly class ApiClientFactory
{
    private const SERVICE_ACCOUNT_MAX_DURATION_SECONDS = 10;

    public function __construct(
        private HttpClientInterface $httpClient,
        private ParameterBagInterface $parameters,
        private KeycloakTokenManager $tokenManager,
        private LoggerInterface $logger,
        private CacheInterface $cache,
        private KeycloakUserinfoCheck $userinfoCheck,
    ) {
    }

    public function createEntrepotClient(): ApiClient
    {
        $authenticated = $this->buildAuthenticatedClient('api_entrepot_url');

        return new ApiClient($authenticated, new EntrepotErrorParser($this->userinfoCheck), $this->logger);
    }

    public function createEspaceCoClient(): ApiClient
    {
        $authenticated = $this->buildAuthenticatedClient('api_espaceco_url');

        return new ApiClient($authenticated, new EspaceCoErrorParser(), $this->logger);
    }

    /**
     * Cas particulier pour l'API Style d'EspaceCo.
     */
    public function createEspaceCoStyleClient(): ApiClient
    {
        $baseUrl = str_replace('/api', '/style', (string) $this->parameters->get('api_espaceco_url'));
        $authenticated = new AuthenticatedHttpClient($this->scopedClient($baseUrl), $this->tokenManager);

        return new ApiClient($authenticated, new EspaceCoErrorParser(), $this->logger);
    }

    public function createSandboxServiceAccountClient(): ApiClient
    {
        // 10 s par appel (token, puis appel Entrepôt) : l'ajout au bac à sable attend la réponse
        $timeout = ['max_duration' => self::SERVICE_ACCOUNT_MAX_DURATION_SECONDS];
        $tokenClient = $this->scopedClient(sprintf(
            '%s/realms/%s/protocol/openid-connect',
            (string) $this->parameters->get('iam_url'),
            (string) $this->parameters->get('iam_realm'),
        ))->withOptions($timeout);
        $credentials = $this->parameters->get('sandbox_service_account');

        $authenticated = new ServiceAccountHttpClient(
            $this->scopedClient((string) $this->parameters->get('api_entrepot_url'))->withOptions($timeout),
            $tokenClient,
            $this->cache,
            (string) $credentials['client_id'],
            (string) $credentials['client_secret'],
        );
        // le retry enveloppe le décorateur : l'appel rejoué repasse par request() et prend un token neuf
        $retrying = new RetryableHttpClient($authenticated, new ServiceAccountRetryStrategy($authenticated), 1, $this->logger);

        return new ApiClient($retrying, new EntrepotErrorParser(), $this->logger);
    }

    // clé d’application, sans jeton utilisateur : l’API GéoCaptcha valide des challenges anonymes
    public function createGeocaptchaClient(): ApiClient
    {
        $baseUrl = $this->parameters->get('geocaptcha_api_base_url');
        if ('' === $baseUrl) {
            throw new \LogicException('Paramètre geocaptcha_api_base_url absent ou invalide');
        }

        $client = $this->scopedClient($baseUrl)->withOptions(['headers' => [
            'x-app-id' => (string) $this->parameters->get('geocaptcha_app_id'),
            'x-api-key' => (string) $this->parameters->get('geocaptcha_api_key'),
        ]]);

        return new ApiClient($client, new GeocaptchaErrorParser(), $this->logger);
    }

    private function buildAuthenticatedClient(string $urlParameter): AuthenticatedHttpClient
    {
        $baseUrl = $this->parameters->get($urlParameter);
        if (!is_string($baseUrl) || '' === $baseUrl) {
            throw new \LogicException("Paramètre $urlParameter absent ou invalide");
        }

        return new AuthenticatedHttpClient($this->scopedClient($baseUrl), $this->tokenManager);
    }

    private function scopedClient(string $baseUrl): HttpClientInterface
    {
        return $this->httpClient->withOptions([
            'base_uri' => $baseUrl.'/',
            'proxy' => $this->parameters->get('http_proxy'),
            'no_proxy' => $this->parameters->get('no_proxy'),
        ]);
    }
}
