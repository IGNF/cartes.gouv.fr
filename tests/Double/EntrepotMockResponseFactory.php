<?php

namespace App\Tests\Double;

use App\Services\AlertsRssFeed;
use Symfony\Component\HttpClient\Response\MockResponse;
use Symfony\Contracts\HttpClient\ResponseInterface;

/**
 * Réponses de l’API Entrepôt en environnement test (branché via framework.http_client.mock_response_factory).
 */
final class EntrepotMockResponseFactory
{
    public const USER_ID = 'entrepot-user-1';
    public const DATASTORE_ID = 'ds-1';
    public const ALERTS_ANNEXE_ID = 'annexe-alerts';
    // fichier de métadonnée dont l’Entrepôt répond 502 en texte brut
    public const METADATA_ID_UPSTREAM_DOWN = 'upstream-down';
    private const ENTREPOT_HOST = 'entrepot.test';
    private const GEOCAPTCHA_HOST = 'geocaptcha.test';
    private const KEYCLOAK_HOST = 'sso.test';
    public const GEOCAPTCHA_RESOLVED_TOKEN = 'resolved-token';
    public const GEOCAPTCHA_UNRESOLVED_TOKEN = 'unresolved-token';
    public const GEOCAPTCHA_DOWN_TOKEN = 'down-token';
    public const GEOCAPTCHA_FORBIDDEN_TOKEN = 'forbidden-token';
    private const METADATA_FIXTURES_DIR = __DIR__.'/../Fixture/metadata';

    /** @var list<array{method: string, path: string, body: string}> requêtes d’écriture reçues, conservées entre redémarrages du noyau */
    private static array $writeRequests = [];

    private static int $usersMeCalls = 0;
    private static ?int $usersMeErrorStatus = null;
    private static string $usersMeId = self::USER_ID;
    private static bool $usersMeMember = false;
    private static int $datastoreCalls = 0;
    private static bool $datastoreForbidden = false;
    // corps de l’annexe publique des alertes ; null : annexe indisponible
    private static ?string $publicAlertsBody = '[]';
    private static bool $alertsAnnexeExists = false;
    private static bool $entrepotRejectsTokens = false;
    private static int $userinfoStatus = 200;
    private static int $userinfoCalls = 0;

    public static function reset(): void
    {
        self::$entrepotRejectsTokens = false;
        self::$userinfoStatus = 200;
        self::$userinfoCalls = 0;
        self::$writeRequests = [];
        self::$usersMeCalls = 0;
        self::$usersMeErrorStatus = null;
        self::$usersMeId = self::USER_ID;
        self::$usersMeMember = false;
        self::$datastoreCalls = 0;
        self::$datastoreForbidden = false;
        self::$publicAlertsBody = '[]';
        self::$alertsAnnexeExists = false;
    }

    // l’Entrepôt répond 401 à toute requête jusqu’au prochain reset()
    public static function rejectAllTokens(): void
    {
        self::$entrepotRejectsTokens = true;
    }

    // userinfo de Keycloak répond ce statut (0 : erreur réseau) jusqu’au prochain reset()
    public static function answerUserinfoWith(int $status): void
    {
        self::$userinfoStatus = $status;
    }

    public static function userinfoCalls(): int
    {
        return self::$userinfoCalls;
    }

    // la recherche d’annexe par chemin trouve l’annexe des alertes jusqu’au prochain reset()
    public static function addAlertsAnnexe(): void
    {
        self::$alertsAnnexeExists = true;
    }

    // l’annexe publique des alertes répond 503 jusqu’au prochain reset()
    public static function takePublicAlertsDown(): void
    {
        self::$publicAlertsBody = null;
    }

    // l’annexe publique des alertes répond ce corps jusqu’au prochain reset()
    public static function servePublicAlerts(string $body): void
    {
        self::$publicAlertsBody = $body;
    }

    // GET users/me répond avec une appartenance à l’entrepôt de test jusqu’au prochain reset()
    public static function makeUserMemberOfDatastore(): void
    {
        self::$usersMeMember = true;
    }

    public static function removeUserFromDatastore(): void
    {
        self::$usersMeMember = false;
    }

    public static function datastoreCalls(): int
    {
        return self::$datastoreCalls;
    }

    // GET datastores/{id} répond 403 jusqu’au prochain reset()
    public static function forbidDatastore(): void
    {
        self::$datastoreForbidden = true;
    }

    // GET users/me répond pour un autre utilisateur jusqu’au prochain reset()
    public static function answerUsersMeFor(string $userId): void
    {
        self::$usersMeId = $userId;
    }

    public static function usersMeCalls(): int
    {
        return self::$usersMeCalls;
    }

    // GET users/me répond ce statut d’erreur jusqu’au prochain reset()
    public static function takeUsersMeDown(int $status = 503): void
    {
        self::$usersMeErrorStatus = $status;
    }

    /** @return list<array{method: string, path: string, body: string}> */
    public static function writeRequests(): array
    {
        return self::$writeRequests;
    }

    /** @param array<string, mixed> $options */
    public function __invoke(string $method, string $url, array $options): ResponseInterface
    {
        $host = (string) parse_url($url, PHP_URL_HOST);
        $path = (string) parse_url($url, PHP_URL_PATH);

        if (self::GEOCAPTCHA_HOST === $host) {
            return $this->geocaptchaValidation($path, $options);
        }

        if (self::KEYCLOAK_HOST === $host && 'GET' === $method && str_ends_with($path, '/protocol/openid-connect/userinfo')) {
            ++self::$userinfoCalls;
            if (0 === self::$userinfoStatus) {
                return new MockResponse('', ['error' => 'Keycloak injoignable']);
            }

            return $this->json(self::$userinfoStatus < 300 ? ['sub' => self::USER_ID] : ['error' => 'invalid_token'], self::$userinfoStatus);
        }

        // panne mesurée le 18/12/2026 : tout jeton refusé, avec le corps Spring d’une requête anonyme
        if (self::ENTREPOT_HOST === $host && self::$entrepotRejectsTokens) {
            return $this->json(['timestamp' => '2026-12-18T11:44:25.381Z', 'status' => 401, 'error' => 'Unauthorized', 'path' => $path], 401);
        }

        // annexe publique : lue sans jeton
        if (self::ENTREPOT_HOST === $host && 'GET' === $method && str_ends_with($path, AlertsRssFeed::ANNEXE_PATH)) {
            return null === self::$publicAlertsBody ? $this->json(['error' => 'Service Unavailable'], 503) : new MockResponse(self::$publicAlertsBody);
        }

        // l’Entrepôt autorise par le jeton de l’utilisateur : une requête sans le jeton attendu est refusée comme en vrai
        $authorization = $options['normalized_headers']['authorization'][0] ?? '';
        if ('Authorization: Bearer '.FakeKeycloakClient::ACCESS_TOKEN !== $authorization) {
            return $this->json(['error' => 'Unauthorized', 'error_description' => 'Jeton absent ou inattendu'], 401);
        }

        if (self::ENTREPOT_HOST === $host && 'GET' === $method && str_ends_with($path, '/users/me')) {
            ++self::$usersMeCalls;
            if (null !== self::$usersMeErrorStatus) {
                return $this->json(['error' => 'Entrepôt en erreur'], self::$usersMeErrorStatus);
            }

            return $this->json([
                '_id' => self::$usersMeId,
                'email' => FakeKeycloakClient::DEFAULT_RESOURCE_OWNER['email'],
                'creation' => '2026-01-01T00:00:00Z',
                'last_login' => '2026-10-29T08:00:00Z',
                'communities_member' => self::$usersMeMember ? [['rights' => [], 'community' => ['_id' => 'community-1', 'name' => 'Communauté de test', 'technical_name' => 'test', 'datastore' => self::DATASTORE_ID]]] : [],
                'documents_quota' => 10,
                'documents_use' => 0,
                'keys_quota' => 10,
                'keys_use' => 0,
            ]);
        }

        $datastorePath = '/api/datastores/'.self::DATASTORE_ID;

        if (self::ENTREPOT_HOST === $host && 'GET' === $method && $datastorePath === $path) {
            ++self::$datastoreCalls;
            if (self::$datastoreForbidden) {
                return $this->json(['error' => 'Forbidden', 'error_description' => 'Accès refusé'], 403);
            }

            return $this->json([
                '_id' => self::DATASTORE_ID,
                'name' => 'Entrepôt de test',
                'technical_name' => 'test',
                'community' => ['_id' => 'community-1'],
                'endpoints' => [['endpoint' => ['_id' => 'endpoint-1', 'type' => 'WFS', 'open' => true]]],
            ]);
        }

        if (self::ENTREPOT_HOST === $host && 'GET' === $method && $datastorePath.'/annexes' === $path && self::$alertsAnnexeExists) {
            parse_str((string) parse_url($url, PHP_URL_QUERY), $query);
            if (AlertsRssFeed::ANNEXE_PATH === ($query['path'] ?? null)) {
                return $this->json([$this->alertsAnnexe()], 200, ['content-range' => '0-0/1']);
            }
        }

        $isAlertsAnnexeAdd = 'POST' === $method && $datastorePath.'/annexes' === $path;
        $isAlertsAnnexeReplace = 'PUT' === $method && $datastorePath.'/annexes/'.self::ALERTS_ANNEXE_ID === $path;
        if (self::ENTREPOT_HOST === $host && ($isAlertsAnnexeAdd || $isAlertsAnnexeReplace)) {
            self::$writeRequests[] = ['method' => $method, 'path' => $path, 'body' => $this->drainBody($options['body'] ?? '')];

            return $this->json($this->alertsAnnexe());
        }

        // listes vides : entrepôt sans contenu
        if (self::ENTREPOT_HOST === $host && 'GET' === $method && 1 === preg_match('#^'.$datastorePath.'/(processings/executions|offerings|configurations|metadata|statics|annexes|stored_data|uploads)$#', $path)) {
            return $this->json([], 200, ['content-range' => '0-0/0']);
        }

        if (self::ENTREPOT_HOST === $host && 'GET' === $method && 1 === preg_match('#^'.$datastorePath.'/metadata/([\w-]+)/file$#', $path, $matches)) {
            return $this->metadataFile($matches[1]);
        }

        if (self::ENTREPOT_HOST === $host && 'POST' === $method && str_ends_with($path, '/users/me/documents')) {
            self::$writeRequests[] = ['method' => $method, 'path' => $path, 'body' => $this->drainBody($options['body'] ?? '')];

            return $this->json(['_id' => 'doc-1', 'name' => 'document'], 201);
        }

        return $this->json(['error' => 'NotFound', 'error_description' => "Aucune réponse simulée pour $method $path"], 404);
    }

    /** @param array<string, mixed> $options */
    private function geocaptchaValidation(string $path, array $options): MockResponse
    {
        // réponses de l’API GéoCaptcha réelle (dépôt IGNF/GeoCaptchaAPI, challengeRoute.js et auth.js)
        if (!isset($options['normalized_headers']['x-api-key'], $options['normalized_headers']['x-app-id'])) {
            return $this->json(['msg' => 'Authentication error'], 403);
        }

        return match ($path) {
            '/api/v1/challenge/'.self::GEOCAPTCHA_RESOLVED_TOKEN.'/validation' => $this->json(['result' => true, 'msg' => ['success' => true, 'attempts' => 1, 'available' => false]]),
            '/api/v1/challenge/'.self::GEOCAPTCHA_UNRESOLVED_TOKEN.'/validation' => $this->json(['result' => false, 'msg' => ['success' => false, 'attempts' => 1, 'available' => false]]),
            '/api/v1/challenge/'.self::GEOCAPTCHA_DOWN_TOKEN.'/validation' => $this->json(['msg' => 'no challenge available'], 500),
            '/api/v1/challenge/'.self::GEOCAPTCHA_FORBIDDEN_TOKEN.'/validation' => $this->json(['msg' => 'Authentication error'], 403),
            default => $this->json(['msg' => 'Challenge ID parsing error'], 400),
        };
    }

    private function metadataFile(string $metadataId): MockResponse
    {
        if (self::METADATA_ID_UPSTREAM_DOWN === $metadataId) {
            return new MockResponse('upstream down', ['http_code' => 502, 'response_headers' => ['content-type' => 'text/plain']]);
        }

        $fixture = self::METADATA_FIXTURES_DIR."/$metadataId.xml";
        if (!is_file($fixture)) {
            return $this->json(['error' => 'NotFound', 'error_description' => "Aucune fixture de métadonnée $metadataId"], 404);
        }

        return new MockResponse((string) file_get_contents($fixture), ['http_code' => 200, 'response_headers' => ['content-type' => 'application/xml']]);
    }

    /** @return array<string, mixed> */
    private function alertsAnnexe(): array
    {
        return ['_id' => self::ALERTS_ANNEXE_ID, 'paths' => [AlertsRssFeed::ANNEXE_PATH], 'published' => true];
    }

    // le corps multipart arrive sous forme de générateur : on le lit en entier pour pouvoir l’inspecter
    private function drainBody(mixed $body): string
    {
        if (is_string($body)) {
            return $body;
        }

        $raw = '';
        if ($body instanceof \Closure) {
            while ('' !== ($chunk = $body(8192))) {
                $raw .= $chunk;
            }
        } elseif (is_iterable($body)) {
            foreach ($body as $chunk) {
                $raw .= $chunk;
            }
        }

        return $raw;
    }

    /**
     * @param array<mixed>          $body
     * @param array<string, string> $headers
     */
    private function json(array $body, int $status = 200, array $headers = []): MockResponse
    {
        return new MockResponse(json_encode($body, JSON_THROW_ON_ERROR), [
            'http_code' => $status,
            'response_headers' => ['content-type' => 'application/json'] + $headers,
        ]);
    }
}
