
// Routes d'authentification (inscription, login, etc.)

const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");
const authMiddleware = require("../middlewares/auth.middleware");

// Route d'inscription
// POST /api/auth/register
router.post("/register", authController.register);
router.post("/login", authController.login);

//Route protégée : profil de l'utilisateur connecté
router.get("/me", authMiddleware, authController.getMe);

module.exports = router;
