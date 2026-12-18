<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Exception\ApiErrorType;
use App\Exception\ApiException;
use App\Security\Cookie\AuthCookieResponseListener;
use App\Security\KeycloakTokenManager;
use App\Services\EntrepotApi\UserApiService;
use App\Tests\Double\EntrepotMockResponseFactory;
use App\Tests\Double\FakeKeycloakClient;
use App\Tests\Support\KeycloakLoginTrait;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\HttpFoundation\Cookie;
use Symfony\Component\HttpFoundation\Request;

/**
 * 401 de l’Entrepôt départagé par Keycloak : reconnexion si Keycloak refuse aussi le jeton, sinon 503.
 */
final class EntrepotUnauthorizedTest extends WebTestCase
{
    use KeycloakLoginTrait;

    protected function setUp(): void
    {
        FakeKeycloakClient::reset();
        EntrepotMockResponseFactory::reset();
    }

    /** @return iterable<string, array{int}> */
    public static function keycloakAnswersOtherThanRefusal(): iterable
    {
        yield 'Keycloak accepte le jeton' => [200];
        yield 'Keycloak sans scope openid' => [403];
        yield 'Keycloak en panne' => [503];
        yield 'Keycloak injoignable' => [0];
    }

    #[DataProvider('keycloakAnswersOtherThanRefusal')]
    public function testEntrepotRefusalWithoutKeycloakRefusalAnswers503(int $keycloakStatus): void
    {
        $client = $this->loggedInClient();
        EntrepotMockResponseFactory::rejectAllTokens();
        EntrepotMockResponseFactory::answerUserinfoWith($keycloakStatus);

        $client->xmlHttpRequest('GET', self::BASE.'/api/users/me');
        self::assertResponseStatusCodeSame(503);
        self::assertResponseHeaderSame('content-type', 'application/problem+json');
        $problem = $this->jsonResponse($client);
        self::assertSame('L’Entrepôt est temporairement indisponible.', $problem['detail']);
        self::assertSame("L’Entrepôt refuse un jeton que Keycloak ne refuse pas (Entrepôt 401, Keycloak $keycloakStatus)", $problem['details']['diagnostic']);
        self::assertNull($this->authCookie($client));
        // sans rejeu, même sur 503 ou erreur réseau
        self::assertSame(1, EntrepotMockResponseFactory::userinfoCalls());

        $client->request('GET', self::BASE.'/publier-une-donnee');
        self::assertResponseStatusCodeSame(503);
    }

    public function testRefusalConfirmedByKeycloakLogsTheUserOutAndClearsTheCookie(): void
    {
        $client = $this->loggedInClient();
        EntrepotMockResponseFactory::rejectAllTokens();
        EntrepotMockResponseFactory::answerUserinfoWith(401);

        $client->xmlHttpRequest('GET', self::BASE.'/api/users/me');

        self::assertResponseStatusCodeSame(401);
        self::assertSame(ApiErrorType::ANONYMOUS, $this->jsonResponse($client)['type']);
        self::assertTrue($this->authCookie($client)?->isCleared());
    }

    public function testRefusalConfirmedByKeycloakOnAPageRedirectsToLogin(): void
    {
        $client = $this->loggedInClient();
        EntrepotMockResponseFactory::rejectAllTokens();
        EntrepotMockResponseFactory::answerUserinfoWith(401);

        $client->request('GET', self::BASE.'/publier-une-donnee');

        self::assertResponseRedirects('/login');
        self::assertTrue($this->authCookie($client)?->isCleared());
    }

    public function testRefusalOfAFreshTokenAnswers503ToAvoidALoginLoop(): void
    {
        FakeKeycloakClient::issueFreshTokens();
        $client = $this->loggedInClient();
        EntrepotMockResponseFactory::rejectAllTokens();
        EntrepotMockResponseFactory::answerUserinfoWith(401);

        $client->request('GET', self::BASE.'/publier-une-donnee');

        self::assertResponseStatusCodeSame(503);
        self::assertNull($this->authCookie($client));
    }

    public function testTwoEntrepotRefusalsInOneRequestAskKeycloakOnce(): void
    {
        EntrepotMockResponseFactory::rejectAllTokens();
        self::getContainer()->get('request_stack')->push(new Request());
        self::getContainer()->get(KeycloakTokenManager::class)->setAccessToken(FakeKeycloakClient::createAccessToken());
        $userApi = self::getContainer()->get(UserApiService::class);

        foreach ([1, 2] as $attempt) {
            try {
                $userApi->getMe()->array();
                self::fail("l’appel $attempt aurait dû échouer");
            } catch (ApiException $e) {
                self::assertSame(503, $e->getStatusCode());
            }
        }

        self::assertSame(1, EntrepotMockResponseFactory::userinfoCalls());
    }

    private function loggedInClient(): KernelBrowser
    {
        $client = self::createClient();
        $this->logIn($client);

        return $client;
    }

    private function authCookie(KernelBrowser $client): ?Cookie
    {
        foreach ($client->getResponse()->headers->getCookies() as $cookie) {
            if (AuthCookieResponseListener::COOKIE_NAME === $cookie->getName()) {
                return $cookie;
            }
        }

        return null;
    }
}
