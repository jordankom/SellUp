// Middleware d'authentification JWT.
// Vérifie le token d'accès envoyé dans le header Authorization.
// Si valide on attache les infos user à req.user.

const jwt = require("jsonwebtoken");

// Même secret que dans auth.service.js
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-a-changer";

/**
 * Middleware pour protéger une route.
 * À utiliser comme : router.get("/route", authMiddleware, handler)
 */
function authMiddleware(req, res, next) {
    const authHeader = req.headers["authorization"];

    // Header absent
    if (!authHeader) {
        return res.status(401).json({
            success: false,
            message: "Authorization header manquant.",
        });
    }

    // Format attendu : "Bearer token"
    const parts = authHeader.split(" ");
    if (parts.length !== 2 || parts[0] !== "Bearer") {
        return res.status(401).json({
            success: false,
            message: "Format du header Authorization invalide.",
        });
    }

    const token = parts[1];

    // Vérifier le token
    try {
        const decoded = jwt.verify(token, JWT_SECRET);

        // On attache les infos du user au req pour la suite
        req.user = {
            id: decoded.id,
            email: decoded.email,
            username: decoded.username,
        };

        next(); // On passe au controller
    } catch (err) {
        console.error("Erreur de vérification du token:", err.message);

        return res.status(401).json({
            success: false,
            message: "Token invalide ou expiré.",
        });
    }
}

module.exports = authMiddleware;
