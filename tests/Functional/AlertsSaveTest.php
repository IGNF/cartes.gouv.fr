<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Double\EntrepotMockResponseFactory;
use App\Tests\Support\KeycloakLoginTrait;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Enregistrement des alertes : l’annexe publique est remplacée si elle existe, créée sinon.
 */
final class AlertsSaveTest extends WebTestCase
{
    use KeycloakLoginTrait;

    private const URL = self::BASE.'/api/datastores/'.EntrepotMockResponseFactory::DATASTORE_ID.'/alerts';
    private const ALERTS = '[{"id":"a1","title":"Maintenance","date":"2026-12-17T08:00:00.000Z"}]';

    protected function setUp(): void
    {
        EntrepotMockResponseFactory::reset();
    }

    public function testReplacesTheExistingAnnexe(): void
    {
        EntrepotMockResponseFactory::addAlertsAnnexe();
        $client = self::createClient();
        $this->logIn($client);

        $client->xmlHttpRequest('PUT', self::URL, content: self::ALERTS);

        self::assertResponseStatusCodeSame(204);
        $writes = EntrepotMockResponseFactory::writeRequests();
        self::assertCount(1, $writes);
        self::assertSame('PUT', $writes[0]['method']);
        self::assertStringEndsWith('/annexes/'.EntrepotMockResponseFactory::ALERTS_ANNEXE_ID, $writes[0]['path']);
        self::assertStringContainsString(self::ALERTS, $writes[0]['body']);
    }

    public function testCreatesTheAnnexeWhenMissing(): void
    {
        $client = self::createClient();
        $this->logIn($client);

        $client->xmlHttpRequest('PUT', self::URL, content: self::ALERTS);

        self::assertResponseStatusCodeSame(204);
        $writes = EntrepotMockResponseFactory::writeRequests();
        self::assertCount(1, $writes);
        self::assertSame('POST', $writes[0]['method']);
        self::assertStringEndsWith('/annexes', $writes[0]['path']);
        self::assertStringContainsString(self::ALERTS, $writes[0]['body']);
        self::assertStringContainsString('/public/alerts.json', $writes[0]['body']);
    }

    public function testAcceptsAnEmptyList(): void
    {
        EntrepotMockResponseFactory::addAlertsAnnexe();
        $client = self::createClient();
        $this->logIn($client);

        $client->xmlHttpRequest('PUT', self::URL, content: '[]');

        self::assertResponseStatusCodeSame(204);
        self::assertCount(1, EntrepotMockResponseFactory::writeRequests());
    }

    #[DataProvider('notAListProvider')]
    public function testRejectsABodyThatIsNotAList(string $body): void
    {
        $client = self::createClient();
        $this->logIn($client);

        $client->xmlHttpRequest('PUT', self::URL, content: $body);

        self::assertResponseStatusCodeSame(400);
        self::assertSame([], EntrepotMockResponseFactory::writeRequests());
    }

    /** @return iterable<string, array{string}> */
    public static function notAListProvider(): iterable
    {
        yield 'objet' => ['{"title":"Maintenance"}'];
        yield 'objet vide' => ['{}'];
        yield 'objet à clés numériques' => ['{"0":{"id":"a1"}}'];
        yield 'JSON invalide' => ['pas du JSON'];
    }
}
