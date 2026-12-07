<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Dto\Metadata\CswMetadata;
use PHPUnit\Framework\TestCase;

final class CswMetadataTest extends TestCase
{
    public function testFirstDataDateIsThePublicationAndTheNextOnesAreRevisionsInArrivalOrder(): void
    {
        $metadata = new CswMetadata();

        foreach (['2024-05-01', '2025-01-10', '2023-06-30'] as $date) {
            $metadata->addDataDate($date);
        }

        self::assertSame('2024-05-01', $metadata->date_publication);
        self::assertSame(['2025-01-10', '2023-06-30'], $metadata->date_revisions);
    }

    // un rejeu de la même intégration n’ajoute rien
    public function testDateEqualToTheLastOneIsIgnored(): void
    {
        $metadata = new CswMetadata();

        foreach (['2024-05-01', '2024-05-01', '2025-01-10', '2025-01-10', '2024-05-01'] as $date) {
            $metadata->addDataDate($date);
        }

        self::assertSame('2024-05-01', $metadata->date_publication);
        self::assertSame(['2025-01-10', '2024-05-01'], $metadata->date_revisions);
    }
}
