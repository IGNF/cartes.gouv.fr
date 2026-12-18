<?php

namespace App\ApiClient\ErrorParser;

use App\Exception\ApiException;
use App\Security\KeycloakUserinfoCheck;
use Symfony\Component\HttpClient\Exception\JsonException;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\Exception\AuthenticationExpiredException;
use Symfony\Contracts\HttpClient\ResponseInterface;

class EntrepotErrorParser implements ErrorParserInterface
{
    public function __construct(
        private readonly ?KeycloakUserinfoCheck $userinfoCheck = null,
    ) {
    }

    public function extractErrorResponse(ResponseInterface $response): mixed
    {
        try {
            return $response->toArray(false);
        } catch (JsonException) {
            return $response->getContent(false);
        }
    }

    public function extractErrorMessage(mixed $errorResponse, ResponseInterface $response): string
    {
        if (is_array($errorResponse) && array_key_exists('error_description', $errorResponse)) {
            return is_array($errorResponse['error_description'])
                ? implode(', ', $errorResponse['error_description'])
                : $errorResponse['error_description'];
        }

        if (is_array($errorResponse) && array_key_exists('message', $errorResponse) && is_string($errorResponse['message'])) {
            return $errorResponse['message'];
        }

        if (is_string($errorResponse) && '' !== trim($errorResponse)) {
            return $errorResponse;
        }

        return 'Entrepot API Error';
    }

    /**
     * Avec la vérification Keycloak (client au jeton de l'utilisateur), un 401 devient une reconnexion si Keycloak refuse aussi le jeton, sinon un 503.
     *
     * @throws AuthenticationExpiredException Keycloak refuse le jeton : le cookie est effacé
     */
    public function createApiException(string $message, int $statusCode, mixed $details = []): ApiException
    {
        $details = is_string($details) ? ['message' => $details] : $details;

        if (Response::HTTP_UNAUTHORIZED !== $statusCode || !$this->userinfoCheck instanceof KeycloakUserinfoCheck) {
            return new ApiException($message, $statusCode, $details);
        }

        $keycloakStatus = $this->userinfoCheck->status();
        if (Response::HTTP_UNAUTHORIZED === $keycloakStatus && !$this->userinfoCheck->isRecentToken()) {
            $this->userinfoCheck->clearToken();
            throw new AuthenticationExpiredException('Jeton refusé par l’Entrepôt et par Keycloak');
        }

        // diagnostic dans les journaux (exception précédente) et dans la console du navigateur (details)
        $diagnostic = "L’Entrepôt refuse un jeton que Keycloak ne refuse pas (Entrepôt 401, Keycloak $keycloakStatus)";

        return new ApiException('L’Entrepôt est temporairement indisponible.', Response::HTTP_SERVICE_UNAVAILABLE, ['diagnostic' => $diagnostic], new \RuntimeException($diagnostic));
    }
}
