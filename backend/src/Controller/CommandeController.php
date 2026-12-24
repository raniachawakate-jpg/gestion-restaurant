<?php

namespace App\Controller;

use App\Entity\Commande;
use App\Entity\DetailCommande;
use App\Repository\CommandeRepository;
use App\Repository\DetailCommandeRepository;
use App\Repository\PlatRepository;
use App\Repository\RestaurantTableRepository;
use App\Repository\UtilisateurRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/commandes')]
class CommandeController extends AbstractController
{
    private const STATUTS = ['en_attente', 'en_preparation', 'prete', 'servie'];

    // Transforme une commande (et ses lignes) en tableau simple pour le JSON
    private function toArray(Commande $commande, DetailCommandeRepository $details): array
    {
        $lignes = array_map(
            fn (DetailCommande $d) => [
                'id' => $d->getId(),
                'plat' => [
                    'id' => $d->getPlat()?->getId(),
                    'nom' => $d->getPlat()?->getNom(),
                ],
                'quantite' => $d->getQuantite(),
                'prixUnitaire' => $d->getPrixUnitaire(),
            ],
            $details->findBy(['commande' => $commande])
        );

        return [
            'id' => $commande->getId(),
            'dateCreation' => $commande->getDateCreation()->format('Y-m-d H:i:s'),
            'statut' => $commande->getStatut(),
            'montantTotal' => $commande->getMontantTotal(),
            'table' => [
                'id' => $commande->getRestaurantTable()?->getId(),
                'numero' => $commande->getRestaurantTable()?->getNumero(),
            ],
            'serveur' => [
                'id' => $commande->getServeur()?->getId(),
                'nom' => $commande->getServeur()?->getNom(),
            ],
            'lignes' => $lignes,
        ];
    }

    // READ : liste des commandes (filtre possible : /api/commandes?statut=en_attente)
    #[Route('', name: 'commande_index', methods: ['GET'])]
    public function index(
        Request $request,
        CommandeRepository $repository,
        DetailCommandeRepository $details
    ): JsonResponse {
        $criteres = [];
        $statut = $request->query->get('statut');
        if ($statut) {
            $criteres['statut'] = $statut;
        }

        $commandes = array_map(
            fn (Commande $c) => $this->toArray($c, $details),
            $repository->findBy($criteres, ['dateCreation' => 'DESC'])
        );

        return $this->json($commandes);
    }

    // READ : une seule commande
    #[Route('/{id}', name: 'commande_show', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function show(Commande $commande, DetailCommandeRepository $details): JsonResponse
    {
        return $this->json($this->toArray($commande, $details));
    }

    // CREATE : créer une commande avec ses plats
    #[Route('', name: 'commande_create', methods: ['POST'])]
    public function create(
        Request $request,
        EntityManagerInterface $em,
        RestaurantTableRepository $tables,
        UtilisateurRepository $utilisateurs,
        PlatRepository $plats,
        DetailCommandeRepository $details
    ): JsonResponse {
        $data = json_decode($request->getContent(), true) ?? [];

        $table = $tables->find($data['tableId'] ?? 0);
        if (!$table) {
            return $this->json(['erreur' => 'Table introuvable.'], 422);
        }

        $serveur = $utilisateurs->find($data['serveurId'] ?? 0);
        if (!$serveur) {
            return $this->json(['erreur' => 'Serveur introuvable.'], 422);
        }

        $lignes = $data['lignes'] ?? [];
        if (!is_array($lignes) || count($lignes) === 0) {
            return $this->json(['erreur' => 'Ajoutez au moins un plat à la commande.'], 422);
        }

        $commande = new Commande();
        $commande->setDateCreation(new \DateTimeImmutable());
        $commande->setStatut('en_attente');
        $commande->setRestaurantTable($table);
        $commande->setServeur($serveur);

        $total = 0.0;
        $lignesACreer = [];

        foreach ($lignes as $ligne) {
            $plat = $plats->find($ligne['platId'] ?? 0);
            $quantite = $ligne['quantite'] ?? 0;

            if (!$plat) {
                return $this->json(['erreur' => 'Plat introuvable.'], 422);
            }
            if (!is_numeric($quantite) || (int) $quantite <= 0) {
                return $this->json(['erreur' => 'La quantité doit être un nombre positif.'], 422);
            }

            $detail = new DetailCommande();
            $detail->setCommande($commande);
            $detail->setPlat($plat);
            $detail->setQuantite((int) $quantite);
            $detail->setPrixUnitaire($plat->getPrix());

            $total += $plat->getPrix() * (int) $quantite;
            $lignesACreer[] = $detail;
        }

        $commande->setMontantTotal($total);
        $table->setStatut('occupee');

        $em->persist($commande);
        foreach ($lignesACreer as $detail) {
            $em->persist($detail);
        }
        $em->flush();

        return $this->json($this->toArray($commande, $details), 201);
    }

    // UPDATE : changer le statut d'une commande
    #[Route('/{id}/statut', name: 'commande_statut', requirements: ['id' => '\d+'], methods: ['PATCH'])]
    public function updateStatut(
        Commande $commande,
        Request $request,
        EntityManagerInterface $em,
        DetailCommandeRepository $details
    ): JsonResponse {
        $data = json_decode($request->getContent(), true) ?? [];
        $statut = $data['statut'] ?? null;

        if (!in_array($statut, self::STATUTS, true)) {
            return $this->json(
                ['erreur' => 'Statut invalide. Valeurs possibles : ' . implode(', ', self::STATUTS)],
                422
            );
        }

        $commande->setStatut($statut);
                if ($statut === 'servie') {
            $commande->getRestaurantTable()?->setStatut('disponible');
        }
        $em->flush();

        return $this->json($this->toArray($commande, $details));
    }
}