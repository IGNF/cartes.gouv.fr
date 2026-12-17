<?php

declare(strict_types=1);

namespace App\Controller\Entrepot;

use App\Exception\AppException;
use App\Services\AlertsRssFeed;
use App\Services\EntrepotApi\AnnexeApiService;
use OpenApi\Attributes as OA;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\Filesystem\Filesystem;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route(
    '/api/datastores/{datastoreId}/alerts',
    name: 'cartesgouvfr_api_alerts_',
    options: ['expose' => true])]
#[OA\Tag(name: '[cartes.gouv.fr] alerts', description: 'Liste des alertes stockée en annexe publique')]
class AlertsController extends AbstractController
{
    public function __construct(
        private readonly AnnexeApiService $annexeApiService,
        private readonly Filesystem $filesystem,
    ) {
    }

    #[Route('', name: 'save', methods: ['PUT'])]
    public function save(string $datastoreId, Request $request): Response
    {
        $content = $request->getContent();
        // sans décodage associatif, un objet JSON reste un objet et ne passe pas pour une liste
        $alerts = json_decode($content);
        if (!is_array($alerts)) {
            throw new AppException('Liste des alertes invalide', Response::HTTP_BAD_REQUEST, ['message' => 'Liste des alertes invalide']);
        }

        $annexes = $this->annexeApiService->getAll($datastoreId, path: AlertsRssFeed::ANNEXE_PATH)->resolve();
        $annexeId = $annexes[0]['_id'] ?? null;

        $filePath = $this->filesystem->tempnam(sys_get_temp_dir(), 'alerts-', '.json');
        try {
            $this->filesystem->dumpFile($filePath, $content);

            if (null === $annexeId) {
                $this->annexeApiService->add($datastoreId, $filePath, [AlertsRssFeed::ANNEXE_PATH]);
            } else {
                $this->annexeApiService->replaceFile($datastoreId, $annexeId, $filePath);
            }
        } finally {
            // le service ne supprime le fichier qu’après un envoi réussi
            $this->filesystem->remove($filePath);
        }

        return new Response(null, Response::HTTP_NO_CONTENT);
    }
}
