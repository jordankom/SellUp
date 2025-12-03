// server/db/init.js
// ---------------------------------------
// Script d'initialisation de la base de données SQLite.
// - Création des tables si elles n'existent pas
// - Insertion de quelques données de test
// ---------------------------------------

const db = require("./database");

// On exécute toutes les commandes dans un bloc "serialize"
// pour garantir l'ordre.
db.serialize(() => {
    // Activer les clés étrangères (très important en SQLite)
    db.run("PRAGMA foreign_keys = ON");

    console.log("🛠 Création des tables...");

    // ----- TABLE users -----
    db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      email           TEXT NOT NULL UNIQUE,
      password_hash   TEXT NOT NULL,
      username        TEXT NOT NULL,
      avatar_url      TEXT,
      rating_avg      REAL DEFAULT 0,
      rating_count    INTEGER DEFAULT 0,
      created_at      TEXT NOT NULL,
      is_deleted      INTEGER DEFAULT 0
    )
  `);

    // ----- TABLE categories -----
    // parent_id permet d'avoir catégories et sous-catégories
    db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT NOT NULL,
      parent_id   INTEGER,
      FOREIGN KEY (parent_id) REFERENCES categories(id)
    )
  `);

    // ----- TABLE items (annonces) -----
    db.run(`
    CREATE TABLE IF NOT EXISTS items (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      title           TEXT NOT NULL,
      description     TEXT,
      price_initial   REAL NOT NULL,
      price_current   REAL NOT NULL,
      status          TEXT NOT NULL,      -- en_cours, vendu, archive
      end_date        TEXT NOT NULL,      -- ISO string
      created_at      TEXT NOT NULL,
      seller_id       INTEGER NOT NULL,
      category_id     INTEGER,
      location_city   TEXT,
      location_lat    REAL,
      location_lng    REAL,
      is_deleted      INTEGER DEFAULT 0,
      FOREIGN KEY (seller_id) REFERENCES users(id),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    )
  `);

    // 🔹 Tu pourras plus tard ajouter ici :
    // - TABLE offers (offres / enchères)
    // - TABLE messages (messagerie)
    // - TABLE favorites, cart, transactions, etc.

    console.log("✅ Tables créées (si elles n'existaient pas).");

    // ----- INSERTION DE DONNÉES DE TEST -----

    console.log("🧪 Insertion de données de test...");

    // Utilisateur de test
    db.run(
        `
      INSERT OR IGNORE INTO users (email, password_hash, username, created_at)
      VALUES (?, ?, ?, datetime('now'))
    `,
        [
            "test@example.com",
            "hash_de_mot_de_passe", // tu remplaceras plus tard par un vrai hash bcrypt
            "TestUser",
        ]
    );

    // Catégories de test
    db.run(
        `
      INSERT OR IGNORE INTO categories (id, name, parent_id)
      VALUES 
        (1, 'Vélos', NULL),
        (2, 'VTT', 1),
        (3, 'Route', 1)
    `
    );

    // Annonce de test
    db.run(
        `
      INSERT OR IGNORE INTO items 
        (title, description, price_initial, price_current, status, end_date, created_at, seller_id, category_id, location_city)
      VALUES 
        ('Vélo de route carbone', 'Super vélo pour débutant', 500, 500, 'en_cours', datetime('now', '+7 days'), datetime('now'), 1, 3, 'Paris')
    `
    );

    console.log("✅ Données de test insérées (si absentes).");
});

// On ferme la connexion proprement à la fin
db.close((err) => {
    if (err) {
        console.error("❌ Erreur lors de la fermeture de la DB :", err.message);
    } else {
        console.log("🔒 Connexion à la DB fermée.");
    }
});
