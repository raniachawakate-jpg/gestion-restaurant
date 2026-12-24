<?php

namespace App\Controller;

use App\Entity\RestaurantTable;
use App\Repository\RestaurantTableRepository;
use Doctrine\DBAL\Exception\ForeignKeyConstraintViolationException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/tables')]
class RestaurantTableController extends AbstractController
{
    private const STATUTS = ['disponible', 'occupee'];

    // Transforme une table en tableau simple pour le JSON
    private function toArray(RestaurantTable $table): array
    {
        return [
            'id' => $table->getId(),
            'numero' => $table->getNumero(),
            'capacite' => $table->getCapacite(),
            'statut' => $table->getStatut(),
            'qrCode' => $table->getQrCode(),
        ];
    }

    // Remplit une table avec les données reçues. Retourne un message d'erreur, ou null si tout va bien
    private function fill(RestaurantTable $table, array $data): ?string
    {
        if (!isset($data['numero']) || !is_numeric($data['numero']) || $data['numero'] <= 0) {
            return 'Le numéro doit être un nombre positif.';
        }
        if (!isset($data['capacite']) || !is_numeric($data['capacite']) || $data['capacite'] <= 0) {
            return 'La capacité doit être un nombre positif.';
        }
        $statut = $data['statut'] ?? 'disponible';
        if (!in_array($statut, self::STATUTS, true)) {
            return 'Le statut doit être "disponible" ou "occupee".';
        }

        $table->setNumero((int) $data['numero']);
        $table->setCapacite((int) $data['capacite']);
        $table->setStatut($statut);
        // Si aucun lien QR n'est fourni, on le génère à partir du numéro de la table
        $table->setQrCode($data['qrCode'] ?? 'http://localhost:5173/menu?table=' . (int) $data['numero']);

        return null;
    }

    // READ : liste de toutes les tables
    #[Route('', name: 'table_index', methods: ['GET'])]
    public function index(RestaurantTableRepository $repository): JsonResponse
    {
        $tables = array_map(
            fn (RestaurantTable $table) => $this->toArray($table),
            $repository->findBy([], ['numero' => 'ASC'])
        );

        return $this->json($tables);
    }

    // READ : une seule table
    #[Route('/{id}', name: 'table_show', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function show(RestaurantTable $table): JsonResponse
    {
        return $this->json($this->toArray($table));
    }

    // CREATE : ajouter une table
    #[Route('', name: 'table_create', methods: ['POST'])]
    public function create(Request $request, EntityManagerInterface $em): JsonResponse
    {
        $data = json_decode($request->getContent(), true) ?? [];
        $table = new RestaurantTable();

        $erreur = $this->fill($table, $data);
        if ($erreur) {
            return $this->json(['erreur' => $erreur], 422);
        }

        $em->persist($table);
        $em->flush();

        return $this->json($this->toArray($table), 201);
    }

    // UPDATE : modifier une table
    #[Route('/{id}', name: 'table_update', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function update(RestaurantTable $table, Request $request, EntityManagerInterface $em): JsonResponse
    {
        $data = json_decode($request->getContent(), true) ?? [];

        $erreur = $this->fill($table, $data);
        if ($erreur) {
            return $this->json(['erreur' => $erreur], 422);
        }

        $em->flush();

        return $this->json($this->toArray($table));
    }

    // DELETE : supprimer une table
    #[Route('/{id}', name: 'table_delete', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function delete(RestaurantTable $table, EntityManagerInterface $em): JsonResponse
    {
        try {
            $em->remove($table);
            $em->flush();
        } catch (ForeignKeyConstraintViolationException) {
            // La table est utilisée par des commandes : on refuse de la supprimer
            return $this->json(
                ['erreur' => 'Cette table a des commandes, impossible de la supprimer.'],
                409
            );
        }

        return $this->json(null, 204);
    }
}