<?php

namespace App\DataFixtures;

use App\Entity\Categorie;
use App\Entity\Plat;
use App\Entity\RestaurantTable;
use App\Entity\Utilisateur;
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Persistence\ObjectManager;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

class AppFixtures extends Fixture
{
    public function __construct(private UserPasswordHasherInterface $hasher)
    {
    }

    public function load(ObjectManager $manager): void
    {
        // ---- Catégories et plats ----
        $menu = [
            'Entrées' => [
                ['Salade marocaine', 'Tomates, concombre, oignon, huile d\'olive', 25],
                ['Soupe harira', 'Soupe traditionnelle aux lentilles et pois chiches', 30],
            ],
            'Plats' => [
                ['Tajine de poulet', 'Poulet aux olives et citron confit', 70],
                ['Couscous royal', 'Semoule, légumes, agneau et merguez', 95],
                ['Pizza margherita', 'Sauce tomate, mozzarella, basilic', 55],
            ],
            'Desserts' => [
                ['Pastilla au lait', 'Feuilletée, crème et amandes', 35],
                ['Salade de fruits', 'Fruits frais de saison', 28],
                ['Glace', 'Trois boules au choix', 20],
            ],
            'Boissons' => [
                ['Thé à la menthe', 'Thé vert, menthe fraîche', 15],
                ['Jus d\'orange', 'Pressé minute', 20],
                ['Jus de citron', 'Citron frais et menthe', 18],
            ],
        ];

        foreach ($menu as $nomCategorie => $plats) {
            $categorie = new Categorie();
            $categorie->setNom($nomCategorie);
            $manager->persist($categorie);

            foreach ($plats as [$nom, $description, $prix]) {
                $plat = new Plat();
                $plat->setNom($nom);
                $plat->setDescription($description);
                $plat->setPrix($prix);
                $plat->setCategorie($categorie);
                $manager->persist($plat);
            }
        }

        // ---- Tables du restaurant ----
        for ($i = 1; $i <= 8; $i++) {
            $table = new RestaurantTable();
            $table->setNumero($i);
            $table->setCapacite($i <= 4 ? 2 : ($i <= 6 ? 4 : 6));
            $table->setStatut('disponible');
            $table->setQrCode('http://localhost:5173/menu?table=' . $i);
            $manager->persist($table);
        }

        // ---- Utilisateurs de test (mot de passe : password123) ----
        $utilisateurs = [
            ['admin@resto.com', 'Admin', ['ROLE_ADMIN']],
            ['serveur@resto.com', 'Serveur Test', ['ROLE_SERVEUR']],
            ['cuisine@resto.com', 'Cuisinier Test', ['ROLE_CUISINE']],
        ];

        foreach ($utilisateurs as [$email, $nom, $roles]) {
            $utilisateur = new Utilisateur();
            $utilisateur->setEmail($email);
            $utilisateur->setNom($nom);
            $utilisateur->setRoles($roles);
            $utilisateur->setPassword(
                $this->hasher->hashPassword($utilisateur, 'password123')
            );
            $manager->persist($utilisateur);
        }

        $manager->flush();
    }
}