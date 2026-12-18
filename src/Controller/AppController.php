<?php

namespace App\Controller;

use App\Exception\ApiException;
use App\Security\User;
use App\Services\CartesUserPayload;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\ServiceUnavailableHttpException;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Requirement\Requirement;

class AppController extends AbstractController
{
    public const HEALTH_ROUTE = 'cartesgouvfr_app_health';
    public const READY_ROUTE = 'cartesgouvfr_app_ready';

    #[Route(
        '/{reactRouting}',
        name: 'cartesgouvfr_app',
        priority: -1,
        defaults: ['reactRouting' => null],
        requirements: ['reactRouting' => Requirement::CATCH_ALL],
        options: ['expose' => true]
    )]
    public function app(CartesUserPayload $cartesUserPayload): Response
    {
        $user = $this->getUser();

        try {
            $userPayload = $user instanceof User ? $cartesUserPayload->build($user, false) : null;
        } catch (ApiException $e) {
            // profil Entrepôt illisible : la page d’erreur dit « Service indisponible » quel que soit le statut amont (404, 403...)
            throw new ServiceUnavailableHttpException(null, 'Profil Entrepôt indisponible', $e);
        }

        return $this->render('app.html.twig', ['user_payload' => $userPayload]);
    }

    #[Route(
        '/tableau-de-bord/health',
        name: self::HEALTH_ROUTE,
        options: ['expose' => true]
    )]
    public function health(): Response
    {
        return new Response('OK', Response::HTTP_OK);
    }

    /**
     * Readiness : aucun appel amont, une panne de l'Entrepôt ne doit pas sortir le pod du service.
     */
    #[Route(
        '/tableau-de-bord/ready',
        name: self::READY_ROUTE,
        options: ['expose' => true]
    )]
    public function ready(): Response
    {
        return new Response('READY', Response::HTTP_OK);
    }
}
