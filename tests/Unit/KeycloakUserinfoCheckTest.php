<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Security\Cookie\AuthCookieCipher;
use App\Security\KeycloakTokenManager;
use App\Security\KeycloakUserinfoCheck;
use League\OAuth2\Client\Token\AccessToken;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Cache\Adapter\ArrayAdapter;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\MockResponse;
use Symfony\Component\HttpClient\RetryableHttpClient;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\RequestStack;

/**
 * Mémoire de l’avis de Keycloak : une instance par requête, un cache partagé entre requêtes.
 */
final class KeycloakUserinfoCheckTest extends TestCase
{
    private ArrayAdapter $cache;
    private int $status = 200;
    /** @var list<string> jetons reçus par userinfo */
    private array $calls = [];

    protected function setUp(): void
    {
        $this->cache = new ArrayAdapter();
    }

    public function testAcceptedTokenIsNotAskedAgainInTheNextRequest(): void
    {
        $this->requestWithToken('a')->statusOrExpire();
        $status = $this->requestWithToken('a')->statusOrExpire();

        self::assertSame(200, $status);
        self::assertSame(['a'], $this->calls);
    }

    public function testRefusedTokenIsAskedOncePerRequestOnly(): void
    {
        $this->status = 401;

        $check = $this->requestWithToken('a');
        $check->statusOrExpire();
        $check->statusOrExpire();
        $this->requestWithToken('a')->statusOrExpire();

        self::assertSame(['a', 'a'], $this->calls);
    }

    public function testEachTokenGetsItsOwnAnswer(): void
    {
        $this->requestWithToken('a')->statusOrExpire();
        $this->status = 401;

        self::assertSame(401, $this->requestWithToken('b')->statusOrExpire());
        self::assertSame(['a', 'b'], $this->calls);
    }

    private function requestWithToken(string $token): KeycloakUserinfoCheck
    {
        $requestStack = new RequestStack([new Request()]);
        $tokenManager = new KeycloakTokenManager($requestStack, new AuthCookieCipher('test-secret'));
        // jeton récent : un 401 rend son statut au lieu d’effacer le cookie
        $idToken = 'e30.'.rtrim(strtr(base64_encode((string) json_encode(['iat' => time()])), '+/', '-_'), '=').'.sig';
        $tokenManager->setAccessToken(new AccessToken(['access_token' => $token, 'expires' => time() + 3600, 'id_token' => $idToken]));

        $http = new MockHttpClient(function (string $method, string $url, array $options): MockResponse {
            $this->calls[] = substr((string) $options['normalized_headers']['authorization'][0], strlen('Authorization: Bearer '));

            return new MockResponse('{}', ['http_code' => $this->status]);
        });

        // le client de l’application est un RetryableHttpClient, seul à accepter max_retries
        return new KeycloakUserinfoCheck(new RetryableHttpClient($http), $this->cache, $tokenManager, 'https://sso.test', 'test', '', '');
    }
}
