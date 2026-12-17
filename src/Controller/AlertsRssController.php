<?php

namespace App\Controller;

use App\Services\AlertsRssFeed;
use Psr\Log\LoggerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\Cache;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Contracts\HttpClient\Exception\DecodingExceptionInterface;
use Symfony\Contracts\HttpClient\Exception\HttpExceptionInterface;
use Symfony\Contracts\HttpClient\Exception\TransportExceptionInterface;

class AlertsRssController extends AbstractController
{
    public function __construct(
        private readonly LoggerInterface $logger,
    ) {
    }

    #[Route('/rss/alertes', name: 'cartesgouvfr_alerts_rss', methods: ['GET'])]
    #[Cache(public: true, maxage: 3600, mustRevalidate: true)]
    public function alerts(AlertsRssFeed $alertsRssFeed): Response
    {
        try {
            $xml = $alertsRssFeed->renderRssAlerts();

            return new Response($xml, Response::HTTP_OK, [
                'Content-Type' => 'application/xml',
            ]);
        } catch (TransportExceptionInterface|HttpExceptionInterface $th) {
            return $this->errorResponse($th, 'Les alertes sont momentanément indisponibles. Réessayez plus tard.');
        } catch (DecodingExceptionInterface $th) {
            return $this->errorResponse($th, 'La liste des alertes est illisible.');
        } catch (\Throwable $th) {
            return $this->errorResponse($th, 'Le flux des alertes n’a pas pu être généré.');
        }
    }

    // le détail de l’erreur part dans les journaux, jamais dans la réponse publique
    private function errorResponse(\Throwable $th, string $message): Response
    {
        $this->logger->error('Flux RSS des alertes : {error}', ['error' => $th->getMessage(), 'exception' => $th]);

        return new Response($message, Response::HTTP_INTERNAL_SERVER_ERROR);
    }
}
