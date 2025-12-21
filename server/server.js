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
const http = require("http");
const { Server } = require("socket.io");

// Middlewares et routes internes
const logger = require("./middlewares/logger.middleware");
const apiRoutes = require("./routes/index.routes");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Tu peux changer le port via une variable d'environnement si besoin
const PORT = process.env.PORT || 3000;

// Exporter io pour l'utiliser dans les contrôleurs
app.set("io", io);

// ----- MIDDLEWARES GLOBAUX ----- //

// Autorise les requêtes venant d'autres origines (utile pour fetch)
app.use(cors());

// Permet de parser le JSON envoyé dans le body des requêtes
app.use(express.json());

// Logger custom pour voir passer les requêtes dans la console
app.use(logger);

// ----- ROUTES API ----- //

// Toutes les routes d'API sont préfixées par /api
// Exemple : GET /api/health
app.use("/api", apiRoutes);

// ----- FICHIERS STATIQUES (FRONTEND) ----- //

// Sert tout ce qui est dans /public (index.html, app.js, style.css, images, etc.)
// Mais seulement pour les fichiers qui existent réellement
app.use(express.static(path.join(__dirname, "../public"), {
    // Ne pas renvoyer index.html automatiquement pour les fichiers qui n'existent pas
    // On le gère manuellement dans le middleware catch-all ci-dessous
    index: false
}));

// Si aucune route/API/fichier ne correspond, on renvoie index.html
// et c'est le frontend (public/app.js) qui s'occupe du routing.
// Cela permet de gérer le routage côté client même lors d'un rafraîchissement (F5)
app.use((req, res) => {
    // Ne pas intercepter les routes API (elles sont déjà gérées plus haut)
    if (req.path.startsWith("/api")) {
        return res.status(404).json({ error: "Route API non trouvée" });
    }
    // Pour toutes les autres routes, renvoyer index.html pour le routage côté client
    res.sendFile(path.join(__dirname, "../public/index.html"));
});

// ----- GESTION SOCKET.IO ----- //

const jwt = require("jsonwebtoken");
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-a-changer";

// Middleware d'authentification pour Socket.IO
io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    
    if (!token) {
        return next(new Error("Token d'authentification manquant"));
    }
    
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        socket.userId = decoded.id;
        socket.user = {
            id: decoded.id,
            email: decoded.email,
            username: decoded.username
        };
        next();
    } catch (err) {
        return next(new Error("Token invalide"));
    }
});

// Gestion des connexions Socket.IO
io.on("connection", (socket) => {
    console.log(`✅ Client connecté: ${socket.user.username} (ID: ${socket.userId})`);
    
    // Rejoindre les rooms pour les items où l'utilisateur a des conversations
    socket.on("join-item", (itemId) => {
        socket.join(`item-${itemId}`);
        console.log(`📦 ${socket.user.username} a rejoint la room item-${itemId}`);
    });
    
    socket.on("leave-item", (itemId) => {
        socket.leave(`item-${itemId}`);
        console.log(`📦 ${socket.user.username} a quitté la room item-${itemId}`);
    });
    
    socket.on("disconnect", () => {
        console.log(`❌ Client déconnecté: ${socket.user.username}`);
    });
});

// ----- LANCEMENT DU SERVEUR ----- //

server.listen(PORT, () => {
    console.log(`🚀 Serveur lancé sur http://localhost:${PORT}`);
});
