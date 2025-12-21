 // server/routes/items.routes.js
// Routes pour les annonces (items)

const express = require("express");
const router = express.Router();
const itemsController = require("../controllers/items.controller");
const authMiddleware = require("../middlewares/auth.middleware");

// GET /api/items - Récupère toutes les annonces
router.get("/", itemsController.getAllItems);

// GET /api/items/my - Récupère les annonces de l'utilisateur connecté (protégé par authentification)
router.get("/my", authMiddleware, itemsController.getMyItems);

// GET /api/items/:id - Récupère une annonce par son ID
router.get("/:id", itemsController.getItemById);

// POST /api/items - Crée une nouvelle annonce (protégé par authentification)
router.post("/", authMiddleware, itemsController.createItem);

module.exports = router;



