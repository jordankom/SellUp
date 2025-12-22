// Logique métier liée à l'authentification.
// - Vérifie si l'email existe déjà
// - Hash le mot de passe
// - Crée l'utilisateur en base

const bcrypt = require("bcryptjs");
const db = require("../db/database");
const jwt = require("jsonwebtoken");

// Secret JWT (en prod : à mettre dans process.env.JWT_SECRET)
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-a-changer";

// Durées des tokens
const ACCESS_TOKEN_EXPIRES_IN =
    process.env.JWT_ACCESS_EXPIRES || "1h";

const REFRESH_TOKEN_EXPIRES_IN =
    process.env.JWT_REFRESH_EXPIRES || "7d";

//helper pour faire des requêtes SQL avec des Promises
function runQuery(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err) return reject(err);
            // this.lastID, this.changes disponibles ici
            resolve(this);
        });
    });
}

function getQuery(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, function (err, row) {
            if (err) return reject(err);
            resolve(row);
        });
    });
}

/**
 * Inscription d'un utilisateur
 * @param {Object} payload
 * @param {string} payload.email
 * @param {string} payload.password
 * @param {string} payload.username
 */
async function registerUser({ email, password, username }) {
    // 1. Vérifier si l'email existe déjà
    const existingUser = await getQuery(
        "SELECT id FROM users WHERE email = ? AND is_deleted = 0",
        [email]
    );

    if (existingUser) {
        const error = new Error("Email déjà utilisé");
        error.type = "EMAIL_ALREADY_USED";
        throw error;
    }

    // 2. Hasher le mot de passe
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 3. Insérer l'utilisateur
    const now = new Date().toISOString();

    const result = await runQuery(
        `
    INSERT INTO users (email, password_hash, username, created_at, is_deleted)
    VALUES (?, ?, ?, ?, 0)
  `,
        [email, passwordHash, username, now]
    );

    const newUserId = result.lastID;

    // 4. Retourner un objet user "safe"
    return {
        id: newUserId,
        email,
        username,
        created_at: now,
    };
}

//connection d'un utilisateur//

async function loginUser({ email, password }) {
    // 1. Chercher l'utilisateur par email
    const user = await getQuery(
        "SELECT id, email, username, password_hash, created_at FROM users WHERE email = ? AND is_deleted = 0",
        [email]
    );

    if (!user) {
        const error = new Error("Identifiants invalides");
        error.type = "INVALID_CREDENTIALS";
        throw error;
    }

    // 2. Vérifier le mot de passe
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
        const error = new Error("Identifiants invalides");
        error.type = "INVALID_CREDENTIALS";
        throw error;
    }

    // 3. Construire le payload du token
    const payload = {
        id: user.id,
        email: user.email,
        username: user.username,
    };

    // 4. Générer l'access token (1h) et le refresh token (7j)
    const accessToken = jwt.sign(payload, JWT_SECRET, {
        expiresIn: ACCESS_TOKEN_EXPIRES_IN,
    });

    const refreshToken = jwt.sign(
        { id: user.id }, // payload plus léger pour le refresh
        JWT_SECRET,
        { expiresIn: REFRESH_TOKEN_EXPIRES_IN }
    );

    // 5. Retourner un objet "safe"
    return {
        user: {
            id: user.id,
            email: user.email,
            username: user.username,
            created_at: user.created_at,
        },
        accessToken,
        refreshToken,
    };
}


module.exports = {
    registerUser,
    loginUser,
};
