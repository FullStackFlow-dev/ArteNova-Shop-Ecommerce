# ArtéNova Shop — E-commerce Platform

<p align="center">
  <strong>Une expérience e-commerce moderne, élégante et intelligente.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" alt="Vite">
  <img src="https://img.shields.io/badge/Firebase-13-FFCA28?logo=firebase&logoColor=black" alt="Firebase">
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/License-Proprietary-red" alt="License">
</p>

---

## Table des matières

1. [Aperçu de l'interface](#-aperçu-de-linterface)
2. [Présentation du projet](#-présentation-du-projet)
3. [Objectifs du projet](#-objectifs-du-projet)
4. [Fonctionnalités principales](#-fonctionnalités-principales)
5. [Architecture technique](#-architecture-technique)
6. [Stack technologique](#-stack-technologique)
7. [Structure du projet](#-structure-du-projet)
8. [Prérequis](#-prérequis)
9. [Installation et configuration](#-installation-et-configuration)
10. [Configuration Firebase](#-configuration-firebase)
11. [Modèle de données](#-modèle-de-données)
12. [Sécurité](#-sécurité)
13. [SEO et GEO](#-seo-et-geo)
14. [Installation et développement](#-installation-et-développement)
15. [Build et déploiement](#-build-et-déploiement)
16. [Variables d'environnement](#-variables-denvironnement)
17. [Contributions](#-contributions)
18. [Roadmap](#-roadmap)
19. [Auteur et contact](#-auteur-et-contact)

---

# Aperçu de l'interface

### Boutique en ligne — Accueil & Catalogue (Mode clair)

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/storefront-hero-light.png" alt="Page d'accueil ArtéNova Shop en mode clair" />
      <br />
      <sub><strong>Page d'accueil</strong> — En-tête affiné et section héro éditoriale</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/storefront-catalog-light.png" alt="Catalogue produits ArtéNova Shop" />
      <br />
      <sub><strong>Catalogue produits</strong> — Filtrage par catégories et collections</sub>
    </td>
  </tr>
</table>

### Mode sombre, Pied de page & Expérience Mobile

<table>
  <tr>
    <td align="center" width="68%">
      <img src="docs/screenshots/storefront-dark-footer.png" alt="Mode sombre et pied de page avec logos de paiement officiels" />
      <br />
      <sub><strong>Mode sombre & Pied de page</strong> — Newsletter, liens compacts et logos officiels (Visa, Mastercard, Djamo, Wizall, Wave, Orange Money, Ecobank, Coris Bank)</sub>
    </td>
    <td align="center" width="32%">
      <img src="docs/screenshots/mobile-storefront.png" alt="Version mobile responsive d'ArtéNova Shop" width="240" />
      <br />
      <sub><strong>Mobile Responsive</strong> — Navigation et mise en page adaptées</sub>
    </td>
  </tr>
</table>

### Console d'Administration & Analytique CEO

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/admin-dashboard.png" alt="Console d'administration ArtéNova Shop" />
      <br />
      <sub><strong>Tableau de bord Admin</strong> — Vue d'ensemble, alertes stocks et gestion boutique</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/admin-analytics.png" alt="Analytique boutique, trafic en direct et cockpit CEO" />
      <br />
      <sub><strong>Analytique & Cockpit CEO</strong> — Trafic en direct, tunnel de conversion et métriques</sub>
    </td>
  </tr>
</table>

---

# 1. Présentation du projet

**ArtéNova Shop** est une plateforme e-commerce dédiée à la vente de vêtements, chaussures et accessoires de mode.

La plateforme propose une expérience d'achat numérique orientée vers le marché sénégalais, avec une identité visuelle premium associant élégance, simplicité et modernité.

Le projet repose sur une architecture frontend React et une infrastructure Firebase permettant notamment :

- L'authentification des utilisateurs.
- La gestion dynamique du catalogue.
- La synchronisation des données en temps réel.
- La gestion des commandes et des paniers.
- L'administration de la boutique.
- Le suivi des interactions commerciales.
- La gestion des paramètres SEO et GEO.

L'application est conçue pour proposer une expérience adaptée aux utilisateurs mobiles et desktop.

### Informations générales

| Élément | Description |
|---|---|
| Nom | ArtéNova Shop |
| Type | Application e-commerce |
| Domaine | Commerce électronique / Fashion |
| Localisation | Dakar, Sénégal |
| Devise | XOF (Franc CFA) |
| Frontend | React + TypeScript |
| Backend / BaaS | Firebase |
| Base de données | Cloud Firestore |
| Authentification | Firebase Authentication |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Déploiement cible | Vercel / environnement compatible |

---

# 2. Objectifs du projet

Le projet poursuit plusieurs objectifs :

### Objectifs commerciaux

- Digitaliser la distribution de produits de mode.
- Développer une boutique accessible en ligne.
- Faciliter la découverte et l'achat de produits.
- Améliorer l'expérience client.
- Centraliser les opérations commerciales.

### Objectifs techniques

- Construire une application moderne et évolutive.
- Exploiter une base de données NoSQL.
- Mettre en place une synchronisation des données en temps réel.
- Séparer les responsabilités entre composants, services et données.
- Sécuriser les opérations administratives.
- Intégrer des mécanismes de suivi analytique.
- Optimiser la visibilité sur les moteurs de recherche et les moteurs de réponse IA.

---

# 3. Fonctionnalités principales

## 3.1. Boutique en ligne

La boutique constitue l'interface principale destinée aux visiteurs et aux clients.

Fonctionnalités :

- Présentation des produits.
- Navigation par catégories.
- Consultation des fiches produits.
- Recherche de produits.
- Filtrage par catégorie.
- Consultation des promotions.
- Sélection des tailles et couleurs disponibles.
- Gestion des favoris.
- Affichage des informations commerciales.
- Interface responsive.

### Catégories de produits

- Vêtements.
- Chaussures.
- Accessoires.

## 3.2. Gestion du catalogue

Le catalogue repose sur Cloud Firestore.

Les produits peuvent être chargés dynamiquement depuis la collection `products`.

Chaque produit peut contenir :

- Identifiant.
- Nom.
- Catégorie.
- Référence SKU.
- Prix.
- Prix promotionnel initial.
- Stock.
- Description.
- Image.
- Tailles disponibles.
- Couleurs disponibles.
- État de publication.
- Dates de création et de modification.

Les produits possèdent trois états :

- `active`
- `draft`
- `deleted`

La boutique publique affiche uniquement les produits actifs provenant de Firestore. Des données locales prédéfinies servent également de catalogue de démonstration et de solution de repli.

## 3.3. Panier d'achat

Le panier permet aux clients de préparer leurs achats.

Fonctionnalités :

- Ajouter un produit.
- Modifier les quantités.
- Supprimer un produit.
- Sélectionner une taille.
- Sélectionner une couleur.
- Calculer le montant total.
- Conserver les données du panier localement.
- Synchroniser les informations du panier avec Firestore pour les utilisateurs authentifiés.

La persistance locale utilise `localStorage`.

Clé de stockage :

`artenova_cart_v1`

## 3.4. Liste de souhaits

Les utilisateurs peuvent enregistrer leurs produits favoris.

La liste de souhaits est conservée localement à travers :

`artenova_wishlist_v1`

## 3.5. Authentification

Le projet utilise Firebase Authentication.

Fonctionnalités :

- Authentification Google.
- Écoute des changements d'état d'authentification.
- Synchronisation du profil utilisateur.
- Vérification du statut administrateur.
- Déconnexion.

Les rôles utilisateurs comprennent :

- `customer`
- `admin`

Les profils possèdent également un statut :

- `active`
- `suspended`

## 3.6. Espace d'administration

Le projet comprend une interface d'administration distincte de la boutique.

L'accès administratif repose sur :

- Une authentification utilisateur.
- Une vérification des autorisations administrateur.
- Un mécanisme de verrouillage par code d'accès.
- Une interface de gestion protégée.

Un raccourci clavier permet d'ouvrir le mécanisme d'accès administrateur :

- `Ctrl + Shift + A`
- `Ctrl + Shift + L`

Sur macOS, les combinaisons correspondantes utilisent `Cmd`.

Le raccourci ne constitue pas une protection de sécurité à lui seul. Les autorisations doivent être garanties par Firebase Security Rules.

## 3.7. Gestion commerciale

Les modèles de données prévoient la gestion de :

- Commandes.
- Clients.
- Paniers.
- Statuts de commande.
- Statuts de paiement.
- Zones de livraison.
- Paramètres de la boutique.

### Cycle de vie des commandes

Les statuts disponibles sont :

| Statut | Signification |
|---|---|
| `pending` | En attente |
| `confirmed` | Confirmée |
| `processing` | En préparation |
| `shipped` | Expédiée |
| `delivered` | Livrée |
| `cancelled` | Annulée |

### Statuts de paiement

| Statut | Signification |
|---|---|
| `pending` | En attente |
| `paid` | Payé |
| `refunded` | Remboursé |

Le modèle de données prévoit également la conservation du mode de paiement et des frais de livraison.

L'intégration d'une passerelle de paiement externe doit être configurée séparément avant de considérer les paiements en ligne comme opérationnels.

## 3.8. Blog et contenu éditorial

La plateforme intègre une section éditoriale destinée à présenter :

- Les tendances de la mode.
- Les nouveautés.
- Les conseils vestimentaires.
- Les actualités de la boutique.
- La communauté ArtéNova.

Les publications de démonstration sont définies dans les données locales du projet.

## 3.9. Newsletter

Une interface d'inscription à la newsletter est intégrée à l'expérience de la boutique.

La connexion à un véritable fournisseur d'envoi d'e-mails nécessite une intégration backend ou un service externe.

---

# 4. Architecture technique

## 4.1. Vue d'ensemble

L'application repose sur une architecture frontend modulaire associée à Firebase comme infrastructure Backend-as-a-Service.

```mermaid
flowchart TD

    A["👤 Client / Utilisateur"]

    B["⚛️ React Application"]

    C["🛍️ Storefront"]
    D["Admin Dashboard"]

    E["Application Layer"]

    F["Components"]
    G["Services"]
    H["Utils"]

    I["🔥 Firebase SDK"]

    J["🔐 Firebase Auth"]
    K["☁️ Cloud Firestore"]

    L["👤 Authentication"]
    M["📊 Real-time Database"]

    N["🛡️ Firebase Security Rules"]

    A --> B

    B --> C
    B --> D

    C --> E
    D --> E

    E --> F
    E --> G
    E --> H

    F --> I
    G --> I
    H --> I

    I --> J
    I --> K

    J --> L
    K --> M

    L --> N
    M --> N

    classDef frontend fill:#dbeafe,stroke:#2563eb,color:#000;
    classDef app fill:#fde68a,stroke:#f59e0b,color:#000;
    classDef firebase fill:#fed7aa,stroke:#ea580c,color:#000;
    classDef security fill:#dcfce7,stroke:#16a34a,color:#000;

    class A,B,C,D frontend;
    class E,F,G,H app;
    class I,J,K,L,M firebase;
    class N security;
```

## 4.2. Couche présentation

Technologies :

- React 19.
- TypeScript.
- Tailwind CSS 4.
- Motion.
- Lucide React.

Responsabilités :

- Affichage des interfaces.
- Gestion des interactions.
- Navigation entre les sections.
- Gestion des états locaux.
- Affichage des données commerciales.

## 4.3. Couche métier

Les services centralisent les opérations métier.

Principaux services :

`storeService.ts`

Responsabilités :

- Synchronisation des profils.
- Vérification des administrateurs.
- Gestion des paniers.
- Gestion des données commerciales.
- Fonctions liées à Firestore.

`analyticsService.ts`

Responsabilités :

- Application des paramètres SEO/GEO.
- Collecte des événements analytiques.
- Suivi des interactions utilisateurs.

## 4.4. Couche données

Cloud Firestore constitue la principale base de données opérationnelle.

Les données sont organisées en collections.

L'application utilise notamment :

- `products`
- `catalogs`
- `users`
- `admins`
- `carts`
- `orders`
- `storeSettings`
- `analyticsEvents`
- `activeSessions`
- `seoGeoConfig`

Les lectures temps réel sont réalisées avec `onSnapshot()`.

---

# 5. Stack technologique

| Technologie | Utilisation |
|---|---|
| React 19 | Interface utilisateur |
| TypeScript 5.8 | Typage statique |
| Vite 6 | Développement et build |
| Tailwind CSS 4 | Stylisation |
| Motion | Animations |
| Lucide React | Icônes |
| Firebase 13 | Infrastructure backend |
| Firebase Authentication | Authentification |
| Cloud Firestore | Base de données NoSQL |
| Google GenAI SDK | Dépendance IA disponible dans le projet |
| Express 4 | Dépendance serveur disponible |
| ESLint | Qualité du code |
| Node.js | Environnement d'exécution |

---

# 6. Structure du projet

```text
Art-Nova-Shop-Ecommerce/
│
├── public/
│
├── src/
│   │
│   ├── components/
│   │   ├── admin/
│   │   │   ├── AdminDashboard.tsx
│   │   │   └── AdminLockModal.tsx
│   │   │
│   │   ├── Navbar.tsx
│   │   ├── ProductCard.tsx
│   │   ├── ProductModal.tsx
│   │   ├── CartDrawer.tsx
│   │   ├── CheckoutModal.tsx
│   │   ├── BlogSection.tsx
│   │   ├── AboutSection.tsx
│   │   ├── ServicesSection.tsx
│   │   ├── DealsSection.tsx
│   │   ├── InfoModal.tsx
│   │   ├── Toast.tsx
│   │   └── ErrorBoundary.tsx
│   │
│   ├── services/
│   │   ├── storeService.ts
│   │   └── analyticsService.ts
│   │
│   ├── utils/
│   │   └── shopUtils.ts
│   │
│   ├── App.tsx
│   ├── main.tsx
│   ├── firebase.ts
│   ├── constants.ts
│   ├── types.ts
│   └── index.css
│
├── .env.example
├── .gitignore
├── firebase-applet-config.json
├── firestore.rules
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

*Cette arborescence présente les principaux fichiers identifiés dans le dépôt. Elle ne constitue pas un inventaire exhaustif de tous les fichiers.*

---

# 7. Prérequis

Avant de commencer, installer :

| Outil | Version recommandée |
|---|---|
| Node.js | 20.19+ ou 22.12+ |
| npm | Version compatible avec Node.js |
| Git | Version récente |
| Visual Studio Code | Recommandé |

Services nécessaires :

- Un compte Google.
- Un projet Firebase.
- Une application Firebase configurée.
- Une base Cloud Firestore.
- Firebase Authentication activé.

---

# 8. Installation et configuration

## 8.1. Cloner le dépôt

```bash
git clone https://github.com/FullStackFlow-dev/Art-Nova-Shop-Ecommerce.git
```

Accéder au projet :

```bash
cd Art-Nova-Shop-Ecommerce
```

## 8.2. Installer les dépendances

```bash
npm install
```

## 8.3. Configurer les variables d'environnement

Créer un fichier `.env.local` à la racine du projet.

Sous Windows PowerShell :

```powershell
Copy-Item .env.example .env.local
```

Compléter ensuite les paramètres Firebase.

## 8.4. Lancer le serveur de développement

```bash
npm run dev
```

L'application est accessible à :

```text
http://localhost:3000
```

---

# 9. Configuration Firebase

## 9.1. Créer un projet Firebase

Accéder à :

https://console.firebase.google.com/

Créer un projet Firebase et enregistrer une application Web.

## 9.2. Activer Firebase Authentication

Dans Firebase Console :

1. Ouvrir Authentication.
2. Accéder à Sign-in method.
3. Activer Google Authentication.
4. Configurer les domaines autorisés.

## 9.3. Configurer Cloud Firestore

Créer une base Cloud Firestore.

Configurer les règles de sécurité à partir du fichier :

```text
firestore.rules
```

## 9.4. Configurer les variables Firebase

Renseigner les informations du projet dans `.env.local`.

Les paramètres permettent de connecter l'application à :

- Firebase Authentication.
- Cloud Firestore.
- Google OAuth.

Le fichier `firebase-applet-config.json` constitue également une source de configuration de repli dans l'implémentation actuelle.

Il doit être traité comme un fichier de configuration et non comme un emplacement destiné aux secrets privés.

## 9.5. Collections Firestore

Créer ou initialiser les collections suivantes selon les besoins de l'application :

| Collection | Description |
|---|---|
| `products` | Catalogue de produits |
| `catalogs` | Catalogues et regroupements |
| `users` | Profils utilisateurs |
| `admins` | Autorisations administratives |
| `carts` | Paniers utilisateurs |
| `orders` | Commandes |
| `storeSettings` | Paramètres commerciaux |
| `analyticsEvents` | Événements analytiques |
| `activeSessions` | Sessions actives |
| `seoGeoConfig` | Configuration SEO/GEO |

Les documents doivent respecter les structures et validations définies dans les services et les règles Firestore.

---

# 10. Modèle de données

Le projet utilise TypeScript pour définir ses principales structures métier.

## 10.1. Product

```typescript
interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  catalogId?: string;
  sku?: string;
  price: number;
  originalPrice?: number;
  stock?: number;
  status?: ProductStatus;
  rating?: number;
  isDeal?: boolean;
  image: string;
  description: string;
  sizes?: string[];
  colors?: {
    name: string;
    hex: string;
  }[];
  createdAt?: string;
  updatedAt?: string;
}
```

## 10.2. UserProfile

```typescript
interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  address?: string;
  role: 'customer' | 'admin';
  status: 'active' | 'suspended';
  ordersCount?: number;
  totalSpent?: number;
  createdAt?: string;
  updatedAt?: string;
}
```

## 10.3. AdminOrder

```typescript
interface AdminOrder {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  shippingAddress: string;
  geoZone?: string;
  shippingFee?: number;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  items: AdminCartItemSnapshot[];
  totalAmount: number;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}
```

## 10.4. AnalyticsEvent

```typescript
interface AnalyticsEvent {
  id: string;
  sessionId: string;
  type: AnalyticsEventType;
  page?: string;
  productId?: string;
  productName?: string;
  category?: string;
  amount?: number;
  searchQuery?: string;
  source: TrafficSource;
  device: VisitorDevice;
  city: string;
  country: string;
  createdAt?: string;
}
```

---

# 11. Sécurité

La sécurité des données repose principalement sur Firebase Authentication et Cloud Firestore Security Rules.

## 11.1. Contrôle des accès

Les règles Firestore prévoient :

- La vérification de l'authentification.
- La vérification de l'adresse e-mail.
- La distinction entre clients et administrateurs.
- La validation des identifiants.
- La validation des structures documentaires.
- Le contrôle des opérations de création, modification et suppression.

## 11.2. Validation des données

Les règles définissent des fonctions de validation pour :

- Les produits.
- Les catalogues.
- Les profils utilisateurs.
- Les paniers.
- Les commandes.
- Les paramètres de la boutique.
- Les événements analytiques.
- Les sessions actives.
- La configuration SEO/GEO.

## 11.3. Gestion des secrets

Ne jamais publier :

- Les clés privées.
- Les identifiants de comptes de service.
- Les clés secrètes API.
- Les mots de passe.
- Les codes administrateur.

Le fichier `.env.local` doit rester exclu du dépôt Git.

Attention : les variables `VITE_*` sont intégrées au bundle frontend. Elles ne doivent donc jamais contenir de secrets confidentiels.

Les autorisations administratives doivent toujours être appliquées côté Firebase, indépendamment de l'interface utilisateur.

---

# 12. SEO et GEO

ArtéNova Shop intègre une approche de visibilité numérique combinant SEO traditionnel et GEO (Generative Engine Optimization).

## 12.1. SEO

Le projet prévoit :

- Meta title.
- Meta description.
- Meta keywords.
- Canonical URL.
- Open Graph.
- Twitter Cards.
- Indexation des pages.
- Données structurées Schema.org.

## 12.2. GEO

La configuration GEO permet de gérer :

- Une présentation structurée de la marque.
- Des informations contextuelles.
- Des questions et réponses fréquentes.
- Les zones géographiques de livraison.
- Les informations utiles aux moteurs de recherche et systèmes d'IA.

## 12.3. Données structurées

Le fichier `index.html` contient des données JSON-LD de type `Store`.

Ces données permettent de décrire :

- Le nom de la boutique.
- La description.
- Le téléphone.
- L'adresse e-mail.
- La localisation.
- La fourchette de prix.

---

# 13. Installation et développement

## Commandes disponibles

| Commande | Description |
|---|---|
| `npm install` | Installation des dépendances |
| `npm run dev` | Serveur de développement |
| `npm run build` | Compilation de production |
| `npm run preview` | Prévisualisation du build |
| `npm run lint` | Vérification TypeScript |
| `npm run clean` | Nettoyage des fichiers de build |

## Vérification du projet

Avant chaque déploiement :

```bash
npm run lint
```

Puis :

```bash
npm run build
```

La compilation génère les fichiers de production dans :

```text
dist/
```

---

# 14. Build et déploiement

## 14.1. Préparer la production

Exécuter :

```bash
npm run lint
npm run build
```

Vérifier que le dossier `dist/` est correctement généré.

## 14.2. Déploiement Vercel

ArtéNova Shop utilise une architecture compatible avec les plateformes d'hébergement frontend prenant en charge Vite.

Pour Vercel :

1. Connecter le dépôt GitHub.
2. Importer le projet.
3. Sélectionner Vite comme framework.
4. Configurer les variables d'environnement.
5. Définir la commande de build.
6. Déployer l'application.

Configuration principale :

| Paramètre | Valeur |
|---|---|
| Framework | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` |

Les règles Firestore doivent être déployées séparément dans Firebase.

---

# 15. Variables d'environnement

Les variables suivantes sont définies dans `.env.example`.

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | Clé API Google Gemini |
| `APP_URL` | URL de déploiement de l'application |
| `VITE_FIREBASE_API_KEY` | Clé API Firebase |
| `VITE_FIREBASE_AUTH_DOMAIN` | Domaine d'authentification |
| `VITE_FIREBASE_PROJECT_ID` | Identifiant du projet Firebase |
| `VITE_FIREBASE_STORAGE_BUCKET` | Bucket de stockage |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Identifiant de messagerie |
| `VITE_FIREBASE_APP_ID` | Identifiant de l'application |
| `VITE_FIREBASE_FIRESTORE_DATABASE_ID` | Identifiant de la base Firestore |
| `VITE_FIREBASE_OAUTH_CLIENT_ID` | Client OAuth Google |
| `VITE_FIREBASE_MEASUREMENT_ID` | Identifiant de mesure |
| `VITE_ADMIN_EMAILS` | Liste des e-mails administrateurs initialisés |
| `VITE_ADMIN_PASSCODE` | Code d'accès administratif |

Les valeurs doivent être adaptées à l'environnement utilisé.

Ne jamais versionner les fichiers contenant des secrets.

---

# 16. Contributions

Les contributions sont organisées autour des bonnes pratiques de développement logiciel.

Avant toute modification :

1. Examiner l'architecture existante.
2. Identifier les composants concernés.
3. Préserver les conventions TypeScript.
4. Vérifier les règles Firestore.
5. Tester les fonctionnalités concernées.
6. Exécuter les vérifications avant livraison.

### Workflow Git recommandé

Créer une branche :

```bash
git checkout -b feature/nom-de-la-fonctionnalite
```

Effectuer les modifications puis :

```bash
git add .
git commit -m "feat: description de la fonctionnalite"
git push origin feature/nom-de-la-fonctionnalite
```

Ouvrir ensuite une Pull Request.

---

# 17. Roadmap

Les évolutions suivantes constituent des pistes d'amélioration technique et fonctionnelle.

| Domaine | Évolution envisagée |
|---|---|
| Architecture | Séparation renforcée des couches métier |
| Backend | API sécurisée pour les opérations sensibles |
| Paiement | Intégration Wave et Orange Money |
| Livraison | Gestion avancée des transporteurs |
| Stock | Gestion transactionnelle des stocks |
| Analytics | Tableaux de bord commerciaux avancés |
| SEO | Optimisation technique et Core Web Vitals |
| GEO | Amélioration de la visibilité dans les moteurs IA |
| Notifications | E-mails et notifications transactionnelles |
| Tests | Tests unitaires, intégration et E2E |
| CI/CD | Automatisation GitHub Actions |
| Sécurité | Audit approfondi des autorisations et règles Firestore |
| Performance | Optimisation du chargement et des ressources |

Cette roadmap représente des axes d'évolution et non des fonctionnalités dont la disponibilité est déjà garantie.

---

# 18. Auteur et contact

**Projet : ArtéNova Shop**

Développement et architecture : **Merphy - Mademba - FullStackFlow-dev** alias(Merph-dev )

GitHub : https://github.com/FullStackFlow-dev

Dépôt du projet : https://github.com/FullStackFlow-dev/Art-Nova-Shop-Ecommerce

Contact commercial :

- **[Portfolio](https://merphy-data-architect-kqextfs52-fullstackflow-devs-projects.vercel.app/)**
- **Téléphone :** (+221) 76 558 78 77
- **Email :** [merphy.softwareengineer@gmail.com](mailto:merphy.softwareengineer@gmail.com)
- **LinkedIn :** [Merph-dev](https://www.linkedin.com/in/merph-dev)
- **GitHub :** [FullStackFlow-dev](https://github.com/FullStackFlow-dev)
- **E-mail support :** support@artenovashop.com
- **Localisation :** Dakar, Sénégal
  
---

## 18. Licence

### Licence et utilisation

Ce projet est développé à des fins d’apprentissage, d’expérimentation technique, d’amélioration des compétences en ingénierie logicielle et de constitution d’un portfolio professionnel.

La licence définitive sera choisie et ajoutée au dépôt avant toute publication officielle sous licence open source.

En attendant, aucun droit de réutilisation, de modification ou de redistribution n’est implicitement accordé.

---

<p align="center">
  <strong>ArtéNova Shop</strong>
  <br>
  L'élégance rencontre la technologie.
  <br><br>
  Built with modern web technologies.
</p>
