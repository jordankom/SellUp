// =======================================
// Point d'entrée principal du serveur.
// - Configure Express
// - Ajoute les middlewares globaux
// - Sert les fichiers statiques du frontend
// - Monte les routes API sous /api
// =======================================

const express = require("express");
const path = require("path");
const cors = require("cors");

// Middlewares et routes internes
const logger = require("./middlewares/logger.middleware");
const apiRoutes = require("./routes/index.routes");

const server = express();
// Tu peux changer le port via une variable d'environnement si besoin
const PORT = process.env.PORT || 3000;

// ----- MIDDLEWARES GLOBAUX ----- //

// Autorise les requêtes venant d'autres origines (utile pour fetch)
server.use(cors());

// Permet de parser le JSON envoyé dans le body des requêtes
server.use(express.json());

// Logger custom pour voir passer les requêtes dans la console
server.use(logger);

// ----- ROUTES API ----- //

// Toutes les routes d'API sont préfixées par /api
// Exemple : GET /api/health
server.use("/api", apiRoutes);

// ----- FICHIERS STATIQUES (FRONTEND) ----- //

// Sert tout ce qui est dans /public (index.html, app.js, style.css, images, etc.)
// Mais seulement pour les fichiers qui existent réellement
server.use(express.static(path.join(__dirname, "../public"), {
    // Ne pas renvoyer index.html automatiquement pour les fichiers qui n'existent pas
    // On le gère manuellement dans le middleware catch-all ci-dessous
    index: false
}));

// Si aucune route/API/fichier ne correspond, on renvoie index.html
// et c'est le frontend (public/app.js) qui s'occupe du routing.
// Cela permet de gérer le routage côté client même lors d'un rafraîchissement (F5)
server.use((req, res) => {
    // Ne pas intercepter les routes API (elles sont déjà gérées plus haut)
    if (req.path.startsWith("/api")) {
        return res.status(404).json({ error: "Route API non trouvée" });
    }
    // Pour toutes les autres routes, renvoyer index.html pour le routage côté client
    res.sendFile(path.join(__dirname, "../public/index.html"));
});

// ----- LANCEMENT DU SERVEUR ----- //

server.listen(PORT, () => {
    console.log(`🚀 Serveur lancé sur http://localhost:${PORT}`);
});
