<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Double\EntrepotMockResponseFactory;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Flux RSS des alertes : les erreurs donnent un message lisible, sans détail interne.
 */
final class AlertsRssTest extends WebTestCase
{
    private const URL = 'https://localhost/rss/alertes';

    protected function setUp(): void
    {
        EntrepotMockResponseFactory::reset();
    }

    public function testRendersTheFeed(): void
    {
        $client = self::createClient();

        $client->request('GET', self::URL);

        self::assertResponseIsSuccessful();
        self::assertResponseHeaderSame('content-type', 'application/xml');
    }

    public function testUnavailableAnnexeGivesAReadableMessage(): void
    {
        EntrepotMockResponseFactory::takePublicAlertsDown();
        $client = self::createClient();

        $client->request('GET', self::URL);

        self::assertResponseStatusCodeSame(500);
        self::assertSame('Les alertes sont momentanément indisponibles. Réessayez plus tard.', $client->getResponse()->getContent());
    }

    public function testMalformedAnnexeGivesAReadableMessage(): void
    {
        EntrepotMockResponseFactory::servePublicAlerts('pas du JSON');
        $client = self::createClient();

        $client->request('GET', self::URL);

        self::assertResponseStatusCodeSame(500);
        self::assertSame('La liste des alertes est illisible.', $client->getResponse()->getContent());
    }

    public function testOtherErrorGivesTheGenericMessage(): void
    {
        EntrepotMockResponseFactory::servePublicAlerts('[{"date": "pas une date", "link": {"url": "/aide"}}]');
        $client = self::createClient();

        $client->request('GET', self::URL);

        self::assertResponseStatusCodeSame(500);
        self::assertSame('Le flux des alertes n’a pas pu être généré.', $client->getResponse()->getContent());
    }
}
