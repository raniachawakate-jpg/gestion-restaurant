# Application de gestion d'un restaurant

Application web qui regroupe la gestion des plats, des tables, des commandes et le suivi des commandes en cuisine, avec une prise de commande par QR code depuis le téléphone du client.

**Réalisé par :** Rania Chawakate, Rim Harir, Hiba Jarmouni
**Filière :** Ingénierie Informatique, année universitaire 2026-2027

## Fonctionnalités

### Gestion
- **Plats et catégories** : ajout, affichage, modification, suppression, prix, descriptions et photos.
- **Tables** : ajout, affichage, modification, suppression, disponibilité (disponible ou occupée).
- **Commandes** : création avec plusieurs plats et quantités, **calcul automatique du total**, suivi du statut (en attente, en préparation, prête, servie).
- **Cuisine** : écran en trois colonnes, **actualisé automatiquement toutes les 5 secondes**.

### Trois profils avec droits différents
| Profil | Accès |
|---|---|
| Administrateur | Tout : tableau de bord, plats, tables, QR codes, commandes, cuisine |
| Serveur | Prise de commande et suivi des commandes |
| Personnel de cuisine | Écran de cuisine |

### Fonctionnalités supplémentaires
- **QR code par table** : le client scanne le code de sa table, consulte le menu sur son téléphone et envoie sa commande directement en cuisine.
- **Tableau de bord** : chiffre d'affaires du jour, commandes du jour et en cours, taux d'occupation des tables, graphique des 7 derniers jours, plats les plus vendus.
- **Ticket de caisse** imprimable ou enregistrable en PDF.
- **Authentification** par jeton et **protection de l'API selon le rôle**.
- Le prix de chaque plat est **copié dans la ligne de commande** : l'historique ne change pas si le prix évolue.

## Technologies

| Rôle | Technologie |
|---|---|
| Interface | React (Vite), HTML, CSS, Bootstrap |
| Serveur | PHP 8.2, Symfony 7.4, API JSON |
| Base de données | MySQL (Doctrine ORM, migrations, fixtures) |
| Environnement | XAMPP, Composer, Node.js |
| Versions | Git et GitHub |

## Architecture

```
React (port 5173)  ──►  API Symfony (port 8000)  ──►  MySQL
   interface              logique, sécurité           données
```

React envoie des requêtes HTTP (JSON) à l'API Symfony, qui lit et écrit dans la base MySQL.

### Modèle de données
`Categorie` 1──N `Plat` · `RestaurantTable` 1──N `Commande` · `Utilisateur` (serveur) 1──N `Commande` · `Commande` 1──N `DetailCommande` N──1 `Plat`

## Installation

**Prérequis :** XAMPP (PHP 8.2 ou plus), Composer, Node.js, Git.

```bash
# 1. Récupérer le projet
git clone https://github.com/raniachawakate-jpg/gestion-restaurant.git
cd gestion-restaurant

# 2. Backend (MySQL doit être démarré dans XAMPP)
cd backend
composer install
php bin/console doctrine:database:create
php bin/console doctrine:migrations:migrate
php bin/console doctrine:fixtures:load
php -S 0.0.0.0:8000 -t public

# 3. Frontend (dans un autre terminal)
cd frontend
npm install
npm run dev -- --host
```

L'application est disponible sur `http://localhost:5173`.

## Comptes de démonstration

| Profil | Email | Mot de passe |
|---|---|---|
| Administrateur | admin@resto.com | password123 |
| Serveur | serveur@resto.com | password123 |
| Cuisine | cuisine@resto.com | password123 |

## Démonstration avec un téléphone

1. Relever l'adresse IP du PC sur le Wi-Fi (`ipconfig`).
2. Ouvrir `http://ADRESSE-IP:5173`, se connecter en administrateur et afficher la page **QR codes**.
3. Scanner le QR code d'une table avec le téléphone (même réseau Wi-Fi), choisir des plats et envoyer la commande.
4. La commande apparaît dans l'écran **Cuisine**.

## API (extraits)

| Méthode | Route | Description |
|---|---|---|
| POST | `/api/login` | Connexion, renvoie un jeton |
| GET, POST | `/api/plats` | Lister, ajouter un plat |
| GET, PUT, DELETE | `/api/plats/{id}` | Voir, modifier, supprimer un plat |
| GET, POST | `/api/tables` | Lister, ajouter une table |
| GET, PUT, DELETE | `/api/tables/{id}` | Voir, modifier, supprimer une table |
| GET, POST | `/api/commandes` | Lister, créer une commande |
| PATCH | `/api/commandes/{id}/statut` | Changer le statut d'une commande |
| GET | `/api/stats` | Statistiques du tableau de bord (admin) |
| POST | `/api/client/commandes` | Commande envoyée par un client via QR code |

## Structure du projet

```
gestion-restaurant/
├── backend/    API Symfony (entités, contrôleurs, migrations, fixtures)
└── frontend/   Interface React (pages, composants, styles)
```

## Améliorations possibles
- Paiement en ligne et gestion des utilisateurs par l'administrateur.
- Notifications en temps réel (WebSocket) à la place de l'actualisation périodique.
- Historique des commandes avec filtres par date.