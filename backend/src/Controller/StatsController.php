<?php

namespace App\Controller;

use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

// Statistiques du dashboard (réservé à l'administrateur par le gardien de l'API)
#[Route('/api/stats')]
class StatsController extends AbstractController
{
    #[Route('', name: 'stats_index', methods: ['GET'])]
    public function index(EntityManagerInterface $em): JsonResponse
    {
        $debutJour = new \DateTimeImmutable('today');

        $commandesDuJour = (int) $em->createQuery(
            'SELECT COUNT(c.id) FROM App\Entity\Commande c WHERE c.dateCreation >= :debut'
        )->setParameter('debut', $debutJour, 'datetime_immutable')->getSingleScalarResult();

        $caDuJour = (float) $em->createQuery(
            'SELECT COALESCE(SUM(c.montantTotal), 0) FROM App\Entity\Commande c WHERE c.dateCreation >= :debut'
        )->setParameter('debut', $debutJour, 'datetime_immutable')->getSingleScalarResult();

        $commandesEnCours = (int) $em->createQuery(
            'SELECT COUNT(c.id) FROM App\Entity\Commande c WHERE c.statut IN (:statuts)'
        )->setParameter('statuts', ['en_attente', 'en_preparation', 'prete'])->getSingleScalarResult();

        $tablesTotal = (int) $em->createQuery('SELECT COUNT(t.id) FROM App\Entity\RestaurantTable t')
            ->getSingleScalarResult();
        $tablesOccupees = (int) $em->createQuery(
            'SELECT COUNT(t.id) FROM App\Entity\RestaurantTable t WHERE t.statut = :statut'
        )->setParameter('statut', 'occupee')->getSingleScalarResult();

        // Les 5 plats les plus vendus
        $lignesTop = $em->createQuery(
            'SELECT p.nom AS nom, SUM(d.quantite) AS quantite
             FROM App\Entity\DetailCommande d JOIN d.plat p
             GROUP BY p.id, p.nom
             ORDER BY quantite DESC'
        )->setMaxResults(5)->getArrayResult();

        $topPlats = array_map(
            fn (array $ligne) => ['nom' => $ligne['nom'], 'quantite' => (int) $ligne['quantite']],
            $lignesTop
        );

        // Chiffre d'affaires des 7 derniers jours (les jours sans vente valent 0)
        $debutSemaine = $debutJour->modify('-6 days');
        $commandesSemaine = $em->createQuery(
            'SELECT c.dateCreation AS date, c.montantTotal AS montant
             FROM App\Entity\Commande c WHERE c.dateCreation >= :debut'
        )->setParameter('debut', $debutSemaine, 'datetime_immutable')->getArrayResult();

        $ventes = [];
        for ($i = 0; $i < 7; $i++) {
            $jour = $debutSemaine->modify("+$i days");
            $ventes[$jour->format('Y-m-d')] = ['jour' => $jour->format('d/m'), 'montant' => 0.0];
        }
        foreach ($commandesSemaine as $ligne) {
            $cle = $ligne['date']->format('Y-m-d');
            if (isset($ventes[$cle])) {
                $ventes[$cle]['montant'] += (float) $ligne['montant'];
            }
        }

        return $this->json([
            'commandesDuJour' => $commandesDuJour,
            'caDuJour' => $caDuJour,
            'commandesEnCours' => $commandesEnCours,
            'tablesTotal' => $tablesTotal,
            'tablesOccupees' => $tablesOccupees,
            'topPlats' => $topPlats,
            'ventes' => array_values($ventes),
        ]);
    }
}