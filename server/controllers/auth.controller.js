// Controller pour l'authentification (inscription, login, etc.)

const authService = require("../services/auth.service");

/**
 * POST /api/auth/register
 * Body attendu : { email, password, username }
 */
async function register(req, res) {
    try {
        const { email, password, username } = req.body;

        // Validation très basique côté backend
        if (!email || !password || !username) {
            return res.status(400).json({
                success: false,
                message: "email, password et username sont obligatoires.",
            });
        }

        // Appel au service
        const user = await authService.registerUser({ email, password, username });

        // On ne renvoie jamais le hash du mot de passe
        return res.status(201).json({
            success: true,
            message: "Utilisateur créé avec succès.",
            user, // contient id, email, username, created_at
        });
    } catch (error) {
        console.error("Erreur dans register:", error);

        // Gestion des erreurs fonctionnelles (ex: email déjà utilisé)
        if (error.type === "EMAIL_ALREADY_USED") {
            return res.status(409).json({
                success: false,
                message: "Cet email est déjà utilisé.",
            });
        }

        // Erreur générique
        return res.status(500).json({
            success: false,
            message: "Erreur serveur lors de l'inscription.",
        });
    }
}

/**
 * POST /api/auth/login
 * Body attendu : { email, password }
 */
async function login(req, res) {
    try {
        const { email, password } = req.body;

        // Validation basique
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "email et password sont obligatoires.",
            });
        }

        // Appel au service
        const result = await authService.loginUser({ email, password });

        // result contient : user, accessToken, refreshToken
        return res.status(200).json({
            success: true,
            message: "Connexion réussie.",
            user: result.user,
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
        });
    } catch (error) {
        console.error("Erreur dans login:", error);

        // Mauvais identifiants
        if (error.type === "INVALID_CREDENTIALS") {
            return res.status(401).json({
                success: false,
                message: "Email ou mot de passe incorrect.",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Erreur serveur lors de la connexion.",
        });
    }
}

/**
 * GET /api/auth/me
 * Nécessite authMiddleware (req.user doit être défini)
 */
function getMe(req, res) {
    // req.user est rempli par le middleware
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: "Non authentifié.",
        });
    }

    return res.json({
        success: true,
        user: req.user,
    });
}
module.exports = {
    register,
    login,
    getMe,
};

