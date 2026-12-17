<?php

namespace App\Controller;

use App\Services\AlertsRssFeed;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\Cache;
use Symfony\Component\Routing\Attribute\Route;

class AlertsRssController extends AbstractController
{
    #[Route('/rss/alertes', name: 'cartesgouvfr_alerts_rss', methods: ['GET'])]
    #[Cache(public: true, maxage: 3600, mustRevalidate: true)]
    public function alerts(AlertsRssFeed $alertsRssFeed): Response
    {
        try {
            $xml = $alertsRssFeed->renderRssAlerts();

            return new Response($xml, Response::HTTP_OK, [
                'Content-Type' => 'application/xml',
            ]);
        } catch (\Throwable $th) {
            return new Response($th->getMessage(), Response::HTTP_INTERNAL_SERVER_ERROR);
        }
    }
}
