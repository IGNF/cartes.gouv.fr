<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Double\EntrepotMockResponseFactory;
use App\Tests\Double\FakeKeycloakClient;
use App\Tests\Support\KeycloakLoginTrait;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Page d’erreur HTML hors debug : l’application React l’affiche, sans données utilisateur.
 */
final class ErrorPageTest extends WebTestCase
{
    use KeycloakLoginTrait;

    protected function setUp(): void
    {
        FakeKeycloakClient::reset();
        EntrepotMockResponseFactory::reset();
    }

    public function testEntrepotOutageRendersTheErrorPageWithoutTheUser(): void
    {
        // en debug, Symfony affiche sa page de débogage au lieu du gabarit
        $client = self::createClient(['debug' => false]);
        $this->logIn($client);
        EntrepotMockResponseFactory::rejectAllTokens();

        $crawler = $client->request('GET', self::BASE.'/publier-une-donnee');

        self::assertResponseStatusCodeSame(503);
        self::assertSame('503', $crawler->filter('#root')->attr('data-error-status'));
        self::assertStringStartsWith('Erreur 503 :', $crawler->filter('noscript p')->first()->text());
        self::assertCount(0, $crawler->filter('#user'));
        // seule la déconnexion reste proposée
        self::assertNotNull($crawler->filter('#root')->attr('data-error-authenticated'));
    }

    public function testAnyProfileErrorRendersTheUnavailablePage(): void
    {
        $client = self::createClient(['debug' => false]);
        $this->logIn($client);
        EntrepotMockResponseFactory::takeUsersMeDown(404);

        $crawler = $client->request('GET', self::BASE.'/publier-une-donnee');

        // sans quoi la racine afficherait « Page non trouvée » sur toutes les adresses
        self::assertResponseStatusCodeSame(503);
        self::assertSame('503', $crawler->filter('#root')->attr('data-error-status'));
    }

    public function testAnonymousPageHasNoErrorStatus(): void
    {
        $client = self::createClient(['debug' => false]);

        $crawler = $client->request('GET', self::BASE.'/publier-une-donnee');

        self::assertResponseIsSuccessful();
        self::assertNull($crawler->filter('#root')->attr('data-error-status'));
        self::assertNull($crawler->filter('#root')->attr('data-error-authenticated'));
        self::assertStringStartsWith('JavaScript', $crawler->filter('noscript p')->first()->text());
    }
}
