<?php

namespace App\Controller;

use App\Repository\UtilisateurRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\Routing\Attribute\Route;

class AuthController extends AbstractController
{
    #[Route('/api/login', name: 'api_login', methods: ['POST'])]
    public function login(
        Request $request,
        UtilisateurRepository $utilisateurs,
        UserPasswordHasherInterface $hasher,
        EntityManagerInterface $em
    ): JsonResponse {
        $data = json_decode($request->getContent(), true) ?? [];

        $utilisateur = $utilisateurs->findOneBy(['email' => $data['email'] ?? '']);

        if (!$utilisateur || !$hasher->isPasswordValid($utilisateur, $data['password'] ?? '')) {
            return $this->json(['erreur' => 'Email ou mot de passe incorrect.'], 401);
        }

        // Jeton aléatoire que React gardera et enverra à chaque requête
        $token = bin2hex(random_bytes(32));
        $utilisateur->setApiToken($token);
        $em->flush();

        return $this->json([
            'token' => $token,
            'utilisateur' => [
                'id' => $utilisateur->getId(),
                'nom' => $utilisateur->getNom(),
                'email' => $utilisateur->getEmail(),
                'roles' => $utilisateur->getRoles(),
            ],
        ]);
    }
}