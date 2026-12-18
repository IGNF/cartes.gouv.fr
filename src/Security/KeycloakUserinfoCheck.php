<?php

declare(strict_types=1);

namespace App\Security;

use League\OAuth2\Client\Token\AccessToken;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\Exception\AuthenticationExpiredException;
use Symfony\Contracts\Cache\CacheInterface;
use Symfony\Contracts\Cache\ItemInterface;
use Symfony\Contracts\HttpClient\Exception\TransportExceptionInterface;
use Symfony\Contracts\HttpClient\HttpClientInterface;
use Symfony\Contracts\Service\ResetInterface;

/**
 * Avis de Keycloak (userinfo) sur le jeton du cookie, pour départager un 401 de l'Entrepôt (voir docs/developer/api-client).
 */
class KeycloakUserinfoCheck implements ResetInterface
{
    // pas de rejeu : un Keycloak lent ne doit pas immobiliser les threads PHP pendant une panne de l'Entrepôt
    private const MAX_DURATION_SECONDS = 2;
    private const CACHE_TTL_SECONDS = 30;
    private const RECENT_TOKEN_SECONDS = 60;

    private readonly HttpClientInterface $httpClient;

    /** @var array<string, int> statut par clé de jeton, pour la requête courante */
    private array $statusByKey = [];

    public function __construct(
        HttpClientInterface $httpClient,
        private readonly CacheInterface $cache,
        private readonly KeycloakTokenManager $tokenManager,
        #[Autowire(param: 'iam_url')] string $iamUrl,
        #[Autowire(param: 'iam_realm')] string $iamRealm,
        #[Autowire(param: 'http_proxy')] string $proxy,
        #[Autowire(param: 'no_proxy')] string $noProxy,
    ) {
        $this->httpClient = $httpClient->withOptions([
            'base_uri' => "$iamUrl/realms/$iamRealm/protocol/openid-connect/",
            'proxy' => $proxy,
            'no_proxy' => $noProxy,
            'max_duration' => self::MAX_DURATION_SECONDS,
            'max_retries' => 0,
        ]);
    }

    /**
     * Statut de userinfo (0 sans jeton ni réponse), gardé 30 s sauf un 401.
     *
     * @throws AuthenticationExpiredException Keycloak refuse un jeton de plus de 60 s : le cookie est effacé
     */
    public function statusOrExpire(): int
    {
        $status = $this->status();
        // jeton de moins de 60 s : renvoyer au login bouclerait sur un nouveau jeton refusé (émetteur, horloge)
        if (Response::HTTP_UNAUTHORIZED === $status && !$this->isRecentToken()) {
            $this->tokenManager->clearAccessToken();
            throw new AuthenticationExpiredException('Jeton refusé par Keycloak');
        }

        return $status;
    }

    public function reset(): void
    {
        $this->statusByKey = [];
    }

    private function status(): int
    {
        $token = $this->tokenManager->getAccessToken();
        if (!$token instanceof AccessToken) {
            return 0;
        }

        $key = 'keycloak-userinfo-'.hash('xxh128', $token->getToken());

        return $this->statusByKey[$key] ??= $this->cache->get($key, function (ItemInterface $item, bool &$save) use ($token): int {
            $item->expiresAfter(self::CACHE_TTL_SECONDS);
            $status = $this->fetchStatus($token);
            $save = Response::HTTP_UNAUTHORIZED !== $status;

            return $status;
        });
    }

    private function isRecentToken(): bool
    {
        $issuedAt = $this->tokenManager->getIdTokenClaims()['iat'] ?? null;

        return is_int($issuedAt) && time() - $issuedAt < self::RECENT_TOKEN_SECONDS;
    }

    private function fetchStatus(AccessToken $token): int
    {
        try {
            return $this->httpClient->request('GET', 'userinfo', ['auth_bearer' => $token->getToken()])->getStatusCode();
        } catch (TransportExceptionInterface) {
            return 0;
        }
    }
}
