<?php

namespace App\Controller;

use App\Entity\Plat;
use App\Repository\CategorieRepository;
use App\Repository\PlatRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/plats')]
class PlatController extends AbstractController
{
    // Transforme un Plat en tableau simple pour le JSON
    private function toArray(Plat $plat): array
    {
        return [
            'id' => $plat->getId(),
            'nom' => $plat->getNom(),
            'description' => $plat->getDescription(),
            'prix' => $plat->getPrix(),
            'image' => $plat->getImage(),
            'categorie' => [
                'id' => $plat->getCategorie()?->getId(),
                'nom' => $plat->getCategorie()?->getNom(),
            ],
        ];
    }

    // Remplit un Plat avec les données reçues. Retourne un message d'erreur, ou null si tout va bien
    private function fill(Plat $plat, array $data, CategorieRepository $categories): ?string
    {
        if (empty($data['nom'])) {
            return 'Le nom est obligatoire.';
        }
        if (!isset($data['prix']) || !is_numeric($data['prix']) || $data['prix'] <= 0) {
            return 'Le prix doit être un nombre positif.';
        }
        $categorie = $categories->find($data['categorieId'] ?? 0);
        if (!$categorie) {
            return 'Catégorie introuvable.';
        }

        $plat->setNom($data['nom']);
        $plat->setDescription($data['description'] ?? null);
        $plat->setPrix((float) $data['prix']);
       if (array_key_exists('image', $data)) {
    $plat->setImage($data['image']);
}
        $plat->setCategorie($categorie);

        return null;
    }

    // READ : liste de tous les plats
    #[Route('', name: 'plat_index', methods: ['GET'])]
    public function index(PlatRepository $repository): JsonResponse
    {
        $plats = array_map(
            fn (Plat $plat) => $this->toArray($plat),
            $repository->findAll()
        );

        return $this->json($plats);
    }

    // READ : un seul plat
    #[Route('/{id}', name: 'plat_show', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function show(Plat $plat): JsonResponse
    {
        return $this->json($this->toArray($plat));
    }

    // CREATE : ajouter un plat
    #[Route('', name: 'plat_create', methods: ['POST'])]
    public function create(
        Request $request,
        EntityManagerInterface $em,
        CategorieRepository $categories
    ): JsonResponse {
        $data = json_decode($request->getContent(), true) ?? [];
        $plat = new Plat();

        $erreur = $this->fill($plat, $data, $categories);
        if ($erreur) {
            return $this->json(['erreur' => $erreur], 422);
        }

        $em->persist($plat);
        $em->flush();

        return $this->json($this->toArray($plat), 201);
    }

    // UPDATE : modifier un plat
    #[Route('/{id}', name: 'plat_update', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function update(
        Plat $plat,
        Request $request,
        EntityManagerInterface $em,
        CategorieRepository $categories
    ): JsonResponse {
        $data = json_decode($request->getContent(), true) ?? [];

        $erreur = $this->fill($plat, $data, $categories);
        if ($erreur) {
            return $this->json(['erreur' => $erreur], 422);
        }

        $em->flush();

        return $this->json($this->toArray($plat));
    }
    // IMAGE : envoyer la photo d'un plat
    #[Route('/{id}/image', name: 'plat_image', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function uploadImage(Plat $plat, Request $request, EntityManagerInterface $em): JsonResponse
    {
        $fichier = $request->files->get('image');
        if (!$fichier) {
            return $this->json(['erreur' => 'Aucune image reçue.'], 422);
        }

        $extension = strtolower($fichier->getClientOriginalExtension());
        if (!in_array($extension, ['jpg', 'jpeg', 'png', 'webp'], true)) {
            return $this->json(['erreur' => 'Format accepté : jpg, png ou webp.'], 422);
        }
        if ($fichier->getSize() > 3 * 1024 * 1024) {
            return $this->json(['erreur' => 'Image trop lourde (3 Mo maximum).'], 422);
        }
        if (@getimagesize($fichier->getPathname()) === false) {
            return $this->json(['erreur' => "Ce fichier n'est pas une image valide."], 422);
        }

        $dossier = $this->getParameter('kernel.project_dir') . '/public/uploads/plats';
        $nom = 'plat-' . $plat->getId() . '-' . bin2hex(random_bytes(4)) . '.' . $extension;
        $fichier->move($dossier, $nom);

        $plat->setImage('/uploads/plats/' . $nom);
        $em->flush();

        return $this->json($this->toArray($plat));
    }
    // DELETE : supprimer un plat
    #[Route('/{id}', name: 'plat_delete', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function delete(Plat $plat, EntityManagerInterface $em): JsonResponse
    {
        $em->remove($plat);
        $em->flush();

        return $this->json(null, 204);
    }
}