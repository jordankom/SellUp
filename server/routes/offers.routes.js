// server/routes/offers.routes.js
// Routes pour les offres (enchères)

const express = require("express");
const router = express.Router();
const offersController = require("../controllers/offers.controller");
const authMiddleware = require("../middlewares/auth.middleware");

// POST /api/offers - Crée une nouvelle offre (protégé par authentification)
router.post("/", authMiddleware, offersController.createOffer);

// GET /api/offers/item/:item_id - Récupère toutes les offres pour une annonce
router.get("/item/:item_id", offersController.getOffersByItem);

// GET /api/offers/user - Récupère toutes les offres de l'utilisateur connecté (protégé par authentification)
router.get("/user", authMiddleware, offersController.getOffersByUser);

module.exports = router;


