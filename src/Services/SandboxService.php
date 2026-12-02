<?php

declare(strict_types=1);

namespace App\Services;

use App\Exception\ApiException;
use Symfony\Component\DependencyInjection\ParameterBag\ParameterBagInterface;
use Symfony\Component\Security\Core\Exception\AuthenticationExpiredException;
use Symfony\Contracts\Service\ResetInterface;

class SandboxService implements ResetInterface
{
    private readonly ?string $sandboxCommunityId;
    /** @var array<string,bool> */
    private array $isSandboxByDatastoreId = [];

    public function __construct(
        private readonly ParameterBagInterface $parameterBag,
        private readonly MembershipService $membershipService,
    ) {
        // id vide dans la config par défaut : bac à sable non configuré
        $this->sandboxCommunityId = $this->parameterBag->get('sandbox')['community_id'] ?: null;
    }

    public function getProcIntegrateVectorFilesInBase(string $datastoreId): string
    {
        return $this->getProcessings($datastoreId)['int_vect_files_db'];
    }

    public function getProcGeneratePyramidVector(string $datastoreId): string
    {
        return $this->getProcessings($datastoreId)['create_vect_pyr'];
    }

    public function getProcGeneratePyramidRaster(string $datastoreId): string
    {
        return $this->getProcessings($datastoreId)['create_rast_pyr'];
    }

    /** null si le bac à sable n'est pas configuré */
    public function getSandboxCommunityId(): ?string
    {
        return $this->sandboxCommunityId;
    }

    /**
     * Mémorisé par requête : appelé une fois par offre dans les listes de services.
     *
     * @throws ApiException                   datastore illisible pour l'utilisateur
     * @throws AuthenticationExpiredException
     */
    public function isSandboxDatastore(string $datastoreId): bool
    {
        if (null === $this->sandboxCommunityId) {
            return false;
        }

        return $this->isSandboxByDatastoreId[$datastoreId] ??= $this->membershipService->getDatastoreIdentity($datastoreId)->communityId === $this->sandboxCommunityId;
    }

    public function reset(): void
    {
        $this->isSandboxByDatastoreId = [];
    }

    /**
     * @return array<string,string>
     */
    private function getProcessings(string $datastoreId): array
    {
        $apiEntrepot = $this->isSandboxDatastore($datastoreId) ? 'sandbox' : 'api_entrepot';

        return $this->parameterBag->get($apiEntrepot)['processings'];
    }
}
