<?php

namespace App\Controller;

use App\Entity\Commande;
use App\Entity\DetailCommande;
use App\Repository\PlatRepository;
use App\Repository\RestaurantTableRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

// Routes publiques : utilisées par les clients qui scannent le QR code de leur table
#[Route('/api/client')]
class ClientController extends AbstractController
{
    // Vérifie qu'une table existe (pour afficher "Table N" au client)
    #[Route('/tables/{numero}', name: 'client_table', requirements: ['numero' => '\d+'], methods: ['GET'])]
    public function table(int $numero, RestaurantTableRepository $tables): JsonResponse
    {
        $table = $tables->findOneBy(['numero' => $numero]);
        if (!$table) {
            return $this->json(['erreur' => 'Table introuvable.'], 404);
        }

        return $this->json(['numero' => $table->getNumero()]);
    }

    // Le client envoie sa commande
    #[Route('/commandes', name: 'client_commande', methods: ['POST'])]
    public function commander(
        Request $request,
        EntityManagerInterface $em,
        RestaurantTableRepository $tables,
        PlatRepository $plats
    ): JsonResponse {
        $data = json_decode($request->getContent(), true) ?? [];

        $table = $tables->findOneBy(['numero' => (int) ($data['tableNumero'] ?? 0)]);
        if (!$table) {
            return $this->json(['erreur' => 'Table introuvable.'], 422);
        }

        $lignes = $data['lignes'] ?? [];
        if (!is_array($lignes) || count($lignes) === 0 || count($lignes) > 30) {
            return $this->json(['erreur' => 'Choisissez au moins un plat.'], 422);
        }

        $commande = new Commande();
        $commande->setDateCreation(new \DateTimeImmutable());
        $commande->setStatut('en_attente');
        $commande->setRestaurantTable($table);
        $commande->setServeur(null);

        $total = 0.0;
        $details = [];

        foreach ($lignes as $ligne) {
            $plat = $plats->find($ligne['platId'] ?? 0);
            $quantite = (int) ($ligne['quantite'] ?? 0);

            if (!$plat) {
                return $this->json(['erreur' => 'Plat introuvable.'], 422);
            }
            if ($quantite < 1 || $quantite > 20) {
                return $this->json(['erreur' => 'Quantité invalide (entre 1 et 20).'], 422);
            }

            $detail = new DetailCommande();
            $detail->setCommande($commande);
            $detail->setPlat($plat);
            $detail->setQuantite($quantite);
            $detail->setPrixUnitaire($plat->getPrix());

            $total += $plat->getPrix() * $quantite;
            $details[] = $detail;
        }

        $commande->setMontantTotal($total);
        $table->setStatut('occupee');

        $em->persist($commande);
        foreach ($details as $detail) {
            $em->persist($detail);
        }
        $em->flush();

        return $this->json(['id' => $commande->getId(), 'montantTotal' => $total], 201);
    }
}