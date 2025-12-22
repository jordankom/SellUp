# SellUp – Plateforme d’enchères et de petites annonces

## 📌 Présentation du projet

**SellUp** est une application web de type marketplace / enchères, inspirée de plateformes comme eBay. Elle permet aux utilisateurs de :

* consulter des annonces,
* filtrer par catégorie, prix, statut, ville,
* s’inscrire et se connecter,
* publier des annonces,
* faire des offres (enchères),
* contacter les vendeurs via un système de messages,

Le projet a été développé dans un cadre académique (HELHa – Web 2) avec une architecture **frontend / backend séparée**, une base de données SQLite et une API REST.

---

## 🧱 Architecture générale

### Frontend

* HTML / CSS / JavaScript 
* SPA simple avec routing côté client (`history.pushState`)
* Dossier : `public/`

### Backend

* Node.js + Express
* API REST
* Authentification JWT (access token + refresh token)
* WebSockets avec Socket.IO (temps réel)
* Base de données SQLite
* Dossier : `server/`

---

## 📂 Arborescence du projet

```
groupe11/
│
├── public/
│   ├── asset/               # Images, icônes, assets statiques
│   ├── js/
│   │   ├── announcements.js # Gestion des annonces côté front
│   │   ├── auth.js           # Authentification côté front
│   │   ├── chat.js           # Messagerie temps réel
│   │   ├── config.js         # Configuration front
│   │   ├── offers.js         # Gestion des offres / enchères
│   │   ├── panels.js         # Gestion des panels (login, register, publish)
│   │   ├── router.js         # Router SPA
│   │   ├── utils.js          # Fonctions utilitaires
│   │   └── app.js            # Point d’entrée frontend
│   ├── index.html
│   └── style.css
│
├── server/
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── health.controller.js
│   │   ├── items.controller.js
│   │   ├── messages.controller.js
│   │   └── offers.controller.js
│   │
│   ├── services/
│   │   └── auth.service.js   # Logique métier d’authentification
│   │
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── health.routes.js
│   │   ├── items.routes.js
│   │   ├── messages.routes.js
│   │   └── offers.routes.js
│   │
│   ├── middlewares/
│   │   ├── auth.middleware.js
│   │   └── logger.middleware.js
│   │
│   ├── db/
│   │   ├── database.js       # Connexion SQLite
│   │   ├── database.sqlite   # Base de données
│   │   ├── init.js           # Initialisation DB
│   │   ├── seed-items.js     # Script de seed (données de test)
│   │   └── migrations/*.js   # Scripts de migration
│   │
│   └── server.js             # Point d’entrée backend
│
├── .env                      # Variables d’environnement
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

---

## 🔐 Variables d’environnement (.env)

Créer un fichier `.env` à la racine du projet :

```env
PORT=3000
JWT_SECRET=une_cle_secrete_tres_longue
```

### Où sont utilisées ces variables ?

* `JWT_SECRET` → `server/services/auth.service.js`
* `PORT` → `server/server.js`

---

## ▶️ Lancer le projet

### 1️⃣ Installer les dépendances

```bash
npm install
```

### 2️⃣ Initialiser la base de données

```bash
node server/db/init.js
```

### 3️⃣ (Optionnel) Générer des données de test

```bash
npm run seed-items
```

### 4️⃣ Lancer le serveur

```bash
npm run dev
```

Le projet est accessible sur :
👉 [http://localhost:3000](http://localhost:3000)

---

## 🎥 Vidéo de démonstration

👉 **Lien vers la vidéo de démonstration :**

*https://youtu.be/LHESHdZWmk4*

---

## ✨ Fonctionnalités principales

* Authentification sécurisée (JWT)
* Interface d’accueil type marketplace
* Navigation SPA fluide
* Filtres avancés sur les annonces
* Publication et gestion d’annonces
* Enchères en temps réel
* Messagerie vendeur ↔ acheteur
* Mise à jour en temps réel (Socket.IO)

---

## 🚧 Améliorations possibles / à venir

* Gestion des images via upload (Multer)
* Système de favoris
* Tableau de bord utilisateur (statistiques)
* Gestion avancée des permissions
* Rafraîchissement automatique des tokens
* Tests unitaires / e2e

---

## 👥 Équipe

Projet réalisé par le **Groupe 11** dans le cadre du cours **Web 2** (HELHa).

---

## 📄 Licence

Projet académique – usage pédagogique.
