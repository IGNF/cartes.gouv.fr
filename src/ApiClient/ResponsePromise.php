<?php

namespace App\ApiClient;

use App\ApiClient\ErrorParser\ErrorParserInterface;
use App\Exception\ApiException;
use Psr\Log\LoggerInterface;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\Exception\AuthenticationExpiredException;
use Symfony\Contracts\HttpClient\Exception\DecodingExceptionInterface;
use Symfony\Contracts\HttpClient\Exception\TransportExceptionInterface;
use Symfony\Contracts\HttpClient\HttpClientInterface;
use Symfony\Contracts\HttpClient\ResponseInterface;

final readonly class ResponsePromise
{
    public function __construct(
        private ResponseInterface $response,
        private ErrorParserInterface $errorParser,
    ) {
    }

    /**
     * Consomme la réponse comme un tableau JSON parsé.
     *
     * @return array<mixed>
     *
     * @throws ApiException
     * @throws AuthenticationExpiredException 401 de l'Entrepôt confirmé par Keycloak
     */
    public function array(): array
    {
        $this->assertSuccess();

        try {
            $content = $this->response->getContent();
            if ('' === $content) {
                return [];
            }

            return $this->response->toArray();
        } catch (DecodingExceptionInterface $e) {
            throw new ApiException(sprintf('Réponse JSON invalide: %s', $e->getMessage()), Response::HTTP_BAD_GATEWAY, previous: $e);
        } catch (TransportExceptionInterface $e) {
            throw new ApiException(sprintf('Erreur réseau lors de la lecture du corps: %s', $e->getMessage()), Response::HTTP_SERVICE_UNAVAILABLE, previous: $e);
        }
    }

    /**
     * Consomme la réponse comme une chaîne de texte brute.
     *
     * @throws ApiException
     * @throws AuthenticationExpiredException 401 de l'Entrepôt confirmé par Keycloak
     */
    public function text(): string
    {
        $this->assertSuccess();

        try {
            return $this->response->getContent();
        } catch (TransportExceptionInterface $e) {
            throw new ApiException(sprintf('Erreur réseau lors de la lecture du corps: %s', $e->getMessage()), Response::HTTP_SERVICE_UNAVAILABLE, previous: $e);
        }
    }

    /**
     * Consomme la réponse comme un tableau JSON parsé, et retourne aussi les headers de la réponse (pour les endpoints paginés).
     *
     * @throws ApiException
     * @throws AuthenticationExpiredException 401 de l'Entrepôt confirmé par Keycloak
     */
    public function arrayWithHeaders(): PaginatedResponse
    {
        return new PaginatedResponse($this->array(), $this->response->getHeaders(false));
    }

    /**
     * Alias de array(), plus lisible dans les contextes synchrones/bloquants.
     *
     * @return array<mixed>
     *
     * @throws ApiException
     * @throws AuthenticationExpiredException 401 de l'Entrepôt confirmé par Keycloak
     */
    public function await(): array
    {
        return $this->array();
    }

    /**
     * Consomme la réponse JSON et applique une transformation au résultat. Raccourci pour éviter une variable intermédiaire.
     *
     * @param callable(array<mixed>): mixed $transform
     */
    public function then(callable $transform): mixed
    {
        return $transform($this->array());
    }

    public function getResponse(): ResponseInterface
    {
        return $this->response;
    }

    /**
     * Consomme plusieurs ResponsePromises en parallèle (équivalent de Promise.all).
     * Toutes les réponses doivent provenir de la même instance de HttpClient pour permettre le streaming.
     * Les erreurs HTTP et les timeouts sont ignorés si $continueOnError=true, auquel cas les réponses en erreur auront une valeur null dans le tableau de résultats.
     * Sinon, la première réponse en erreur lève son ApiException (statut amont) et toutes les réponses du lot sont annulées.
     *
     * @param array<int|string,ResponsePromise> $pendingsByKey
     *
     * @return array<int|string,array<mixed>|null>
     */
    public static function all(
        HttpClientInterface $httpClient,
        array $pendingsByKey,
        bool $continueOnError = false,
        ?LoggerInterface $logger = null,
    ): array {
        if ([] === $pendingsByKey) {
            return [];
        }

        $resolved = array_fill_keys(array_keys($pendingsByKey), null);
        $responseKeyMap = [];
        $responseList = [];

        foreach ($pendingsByKey as $key => $pending) {
            $response = $pending->getResponse();
            $responseList[] = $response;
            $responseKeyMap[spl_object_id($response)] = ['key' => $key, 'pending' => $pending];
        }

        $processedIds = [];

        try {
            foreach ($httpClient->stream($responseList) as $response => $chunk) {
                $responseId = spl_object_id($response);
                $entry = $responseKeyMap[$responseId] ?? null;

                if (null === $entry || isset($processedIds[$responseId])) {
                    continue;
                }

                if ($chunk->isTimeout()) {
                    if (!$continueOnError) {
                        throw new ApiException('Timeout de stream lors de la résolution asynchrone', Response::HTTP_GATEWAY_TIMEOUT, ['key' => $entry['key']]);
                    }

                    $logger?->warning('Timeout de stream détecté lors de la résolution asynchrone', [
                        'key' => $entry['key'],
                    ]);

                    continue;
                }

                // statut lu au premier bloc : sinon le flux lève l’erreur HTTP brute (500) au lieu de l’ApiException
                $failed = $chunk->isFirst() && $response->getStatusCode() >= 300;
                if (!$failed && !$chunk->isLast()) {
                    continue;
                }

                $processedIds[$responseId] = true;
                try {
                    $resolved[$entry['key']] = $entry['pending']->array();
                } catch (\Throwable $exception) {
                    if (!$continueOnError) {
                        throw $exception;
                    }

                    $logger?->warning('Requête asynchrone ignorée après échec', [
                        'key' => $entry['key'],
                        'error' => $exception->getMessage(),
                    ]);
                }
            }
        } catch (\Throwable $exception) {
            // une réponse du lot détruite sans lecture lèverait son erreur HTTP à la place de celle-ci
            foreach ($responseList as $pendingResponse) {
                $pendingResponse->cancel();
            }

            throw $exception;
        }

        ksort($resolved);

        return $resolved;
    }

    /**
     * Vérifie le statut de la réponse et lève une ApiException si ce n'est pas un code 2xx.
     *
     * @throws ApiException
     * @throws AuthenticationExpiredException 401 de l'Entrepôt confirmé par Keycloak
     */
    private function assertSuccess(): void
    {
        try {
            $statusCode = $this->response->getStatusCode();
        } catch (TransportExceptionInterface $e) {
            throw new ApiException(sprintf('Erreur réseau: %s', $e->getMessage()), Response::HTTP_SERVICE_UNAVAILABLE, previous: $e);
        }

        if ($statusCode >= 200 && $statusCode < 300) {
            return;
        }

        $errorResponse = $this->errorParser->extractErrorResponse($this->response);
        $errorMessage = $this->errorParser->extractErrorMessage($errorResponse, $this->response);

        throw $this->errorParser->createApiException($errorMessage, $statusCode, $errorResponse);
    }
}
