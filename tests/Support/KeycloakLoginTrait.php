<?php

namespace App\Tests\Support;

use App\Security\Authenticator\KeycloakAuthenticator;
use App\Security\Cookie\AuthCookieResponseListener;
use App\Security\State\LoginStateSerializer;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Component\BrowserKit\Cookie;
use Symfony\Component\HttpFoundation\Cookie as HttpCookie;

/**
 * Connexion par le retour Keycloak doublé (FakeKeycloakClient) : le client reçoit le cookie d’authentification.
 */
trait KeycloakLoginTrait
{
    // https : le cookie est Secure, le navigateur de test ne le renvoie qu’en https
    private const BASE = 'https://localhost';

    private function logIn(KernelBrowser $client): void
    {
        $state = self::getContainer()->get(LoginStateSerializer::class)->encode(['referer' => null, 'nonce' => 'test-nonce']);
        // Secure : le navigateur de test ne garde un cookie Secure qu’en https
        $client->getCookieJar()->set(new Cookie(KeycloakAuthenticator::STATE_COOKIE_NAME, 'test-nonce', null, '/', 'localhost', true));
        $client->request('GET', self::BASE.'/login/check?code=fake-code&state='.urlencode($state));
        self::assertResponseRedirects(self::BASE.'/');
    }

    private function loggedInClient(): KernelBrowser
    {
        $client = self::createClient();
        $this->logIn($client);

        return $client;
    }

    // cookie d’authentification posé ou effacé par la dernière réponse
    private function authCookie(KernelBrowser $client): ?HttpCookie
    {
        foreach ($client->getResponse()->headers->getCookies() as $cookie) {
            if (AuthCookieResponseListener::COOKIE_NAME === $cookie->getName()) {
                return $cookie;
            }
        }

        return null;
    }

    /** @return array<mixed> */
    private function jsonResponse(KernelBrowser $client): array
    {
        $json = json_decode((string) $client->getResponse()->getContent(), true, 512, JSON_THROW_ON_ERROR);
        self::assertIsArray($json);

        return $json;
    }
}
