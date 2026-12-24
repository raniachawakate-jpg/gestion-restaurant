<?php

namespace App\Controller;

use App\Entity\Categorie;
use App\Repository\CategorieRepository;
use Doctrine\DBAL\Exception\ForeignKeyConstraintViolationException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/categories')]
class CategorieController extends AbstractController
{
    private function toArray(Categorie $categorie): array
    {
        return [
            'id' => $categorie->getId(),
            'nom' => $categorie->getNom(),
        ];
    }

    // READ : liste des catégories
    #[Route('', name: 'categorie_index', methods: ['GET'])]
    public function index(CategorieRepository $repository): JsonResponse
    {
        $categories = array_map(
            fn (Categorie $c) => $this->toArray($c),
            $repository->findBy([], ['nom' => 'ASC'])
        );

        return $this->json($categories);
    }

    // CREATE : ajouter une catégorie
    #[Route('', name: 'categorie_create', methods: ['POST'])]
    public function create(Request $request, EntityManagerInterface $em): JsonResponse
    {
        $data = json_decode($request->getContent(), true) ?? [];
        $nom = trim($data['nom'] ?? '');

        if ($nom === '') {
            return $this->json(['erreur' => 'Le nom est obligatoire.'], 422);
        }

        $categorie = new Categorie();
        $categorie->setNom($nom);

        $em->persist($categorie);
        $em->flush();

        return $this->json($this->toArray($categorie), 201);
    }

    // UPDATE : renommer une catégorie
    #[Route('/{id}', name: 'categorie_update', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function update(Categorie $categorie, Request $request, EntityManagerInterface $em): JsonResponse
    {
        $data = json_decode($request->getContent(), true) ?? [];
        $nom = trim($data['nom'] ?? '');

        if ($nom === '') {
            return $this->json(['erreur' => 'Le nom est obligatoire.'], 422);
        }

        $categorie->setNom($nom);
        $em->flush();

        return $this->json($this->toArray($categorie));
    }

    // DELETE : supprimer une catégorie (refusé si elle contient des plats)
    #[Route('/{id}', name: 'categorie_delete', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function delete(Categorie $categorie, EntityManagerInterface $em): JsonResponse
    {
        try {
            $em->remove($categorie);
            $em->flush();
        } catch (ForeignKeyConstraintViolationException) {
            return $this->json(
                ['erreur' => 'Cette catégorie contient des plats, impossible de la supprimer.'],
                409
            );
        }

        return $this->json(null, 204);
    }
}