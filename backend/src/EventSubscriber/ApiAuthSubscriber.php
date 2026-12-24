<?php

namespace App\EventSubscriber;

use App\Repository\UtilisateurRepository;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\KernelEvents;

// Ce "gardien" s'exécute avant chaque requête /api et vérifie le jeton et le rôle
class ApiAuthSubscriber implements EventSubscriberInterface
{
    public function __construct(private UtilisateurRepository $utilisateurs)
    {
    }

    public static function getSubscribedEvents(): array
    {
        return [KernelEvents::REQUEST => ['onRequest', 10]];
    }

    public function onRequest(RequestEvent $event): void
    {
        if (!$event->isMainRequest()) {
            return;
        }

        $request = $event->getRequest();
        $chemin = $request->getPathInfo();
        $methode = $request->getMethod();

        // Ce qui reste libre : hors API, pré-vérifications du navigateur (CORS), connexion et routes clients
        if (
            !str_starts_with($chemin, '/api')
            || $methode === 'OPTIONS'
            || $chemin === '/api/login'
            || str_starts_with($chemin, '/api/client')
        ) {
            return;
        }

        // Le menu est public (clients qui scannent le QR code)
        if ($methode === 'GET' && (str_starts_with($chemin, '/api/plats') || str_starts_with($chemin, '/api/categories'))) {
            return;
        }

        // Vérification du jeton
        $entete = $request->headers->get('Authorization', '');
        $token = str_starts_with($entete, 'Bearer ') ? substr($entete, 7) : '';
        $utilisateur = $token !== '' ? $this->utilisateurs->findOneBy(['apiToken' => $token]) : null;

        if (!$utilisateur) {
            $event->setResponse(new JsonResponse(['erreur' => 'Connexion requise.'], 401));
            return;
        }

        $request->attributes->set('utilisateur', $utilisateur);
        $roles = $utilisateur->getRoles();

        // L'administrateur a accès à tout
        if (in_array('ROLE_ADMIN', $roles, true)) {
            return;
        }

        if (count(array_intersect($roles, $this->rolesAutorises($chemin, $methode))) === 0) {
            $event->setResponse(new JsonResponse(['erreur' => 'Accès refusé pour votre rôle.'], 403));
        }
    }

    // Rôles autorisés (en plus de l'admin) pour chaque route
    private function rolesAutorises(string $chemin, string $methode): array
    {
        if (str_starts_with($chemin, '/api/commandes')) {
            if ($methode === 'POST') {
                return ['ROLE_SERVEUR'];
            }
            return ['ROLE_SERVEUR', 'ROLE_CUISINE'];
        }

        if (str_starts_with($chemin, '/api/tables') && $methode === 'GET') {
            return ['ROLE_SERVEUR', 'ROLE_CUISINE'];
        }

        // Tout le reste (ajout, modification, suppression, statistiques) : admin seulement
        return [];
    }
}