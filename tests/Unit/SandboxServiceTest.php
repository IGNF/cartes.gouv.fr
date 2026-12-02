<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Dto\Datastore\DatastoreIdentity;
use App\Services\MembershipService;
use App\Services\SandboxService;
use PHPUnit\Framework\TestCase;
use Symfony\Component\DependencyInjection\ParameterBag\ParameterBag;

final class SandboxServiceTest extends TestCase
{
    public function testUnconfiguredSandboxMatchesNoDatastoreWithoutUpstreamCall(): void
    {
        $membershipService = $this->createMock(MembershipService::class);
        $membershipService->expects(self::never())->method('getDatastoreIdentity');

        self::assertFalse($this->service('', $membershipService)->isSandboxDatastore('datastore-1'));
    }

    public function testDatastoreIsSandboxWhenItsCommunityIsTheSandboxCommunity(): void
    {
        $membershipService = $this->createMock(MembershipService::class);
        $membershipService->expects(self::exactly(2))->method('getDatastoreIdentity')->willReturnMap([
            ['datastore-sandbox', new DatastoreIdentity('Découverte', 'sandbox', 'community-sandbox')],
            ['datastore-other', new DatastoreIdentity('Autre', 'autre', 'community-other')],
        ]);
        $service = $this->service('community-sandbox', $membershipService);

        self::assertTrue($service->isSandboxDatastore('datastore-sandbox'));
        self::assertFalse($service->isSandboxDatastore('datastore-other'));
        // deuxième appel servi par la mémoire de la requête
        self::assertTrue($service->isSandboxDatastore('datastore-sandbox'));
    }

    private function service(string $communityId, MembershipService $membershipService): SandboxService
    {
        return new SandboxService(new ParameterBag(['sandbox' => ['community_id' => $communityId]]), $membershipService);
    }
}
