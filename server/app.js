// server/app.js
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

const app = express();
// Tu peux changer le port via une variable d'environnement si besoin
const PORT = process.env.PORT || 3000;

// ----- MIDDLEWARES GLOBAUX ----- //

// Autorise les requêtes venant d'autres origines (utile pour fetch)
app.use(cors());

// Permet de parser le JSON envoyé dans le body des requêtes
app.use(express.json());

// Logger custom pour voir passer les requêtes dans la console
app.use(logger);

// ----- FICHIERS STATIQUES (FRONTEND) ----- //

// Sert tout ce qui est dans /public (index.html, app.js, style.css, images, etc.)
app.use(express.static(path.join(__dirname, "../public")));

// ----- ROUTES API ----- //

// Toutes les routes d'API sont préfixées par /api
// Exemple : GET /api/health
app.use("/api", apiRoutes);

// Si aucune route/API/fichier ne correspond, on renvoie index.html
// et c'est le frontend (public/app.js) qui s'occupe du routing.
app.use((req, res) => {
    res.sendFile(path.join(__dirname, "../public/index.html"));
});

// ----- LANCEMENT DU SERVEUR ----- //

app.listen(PORT, () => {
    console.log(`🚀 Serveur lancé sur http://localhost:${PORT}`);
});
