<?php

declare(strict_types=1);

namespace App\Controller;

use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route(
    name: 'cartesgouvfr_public_file_',
    methods: ['GET']
)]
class PublicFileController extends AbstractController
{
    #[Route('/rechercher-une-donnee/sitemap.xml', name: 'catalog_sitemap')]
    public function catalogSitemap(): Response
    {
        // Le job catalog-sitemap-scraping dépose ce fichier sur le S3
        return $this->forward(CartesS3Controller::class.'::getContent', ['path' => 'catalog/sitemap.xml']);
    }

    #[Route('/rss/actualites', name: 'articles')]
    #[Route('/rss/actualites.json', name: 'articles_json')]
    public function articles(): Response
    {
        // Le scraper des articles dépose ce fichier sur le S3 ; la passerelle S3 fournit le cache et le 404
        $response = $this->forward(CartesS3Controller::class.'::getContent', ['path' => 'articles/rss.json']);

        if ($response->isSuccessful()) {
            $response->headers->set('Content-Type', 'application/feed+json');
        }

        return $response;
    }
}
