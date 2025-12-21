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
      image_url       TEXT,
      is_deleted      INTEGER DEFAULT 0,
      FOREIGN KEY (seller_id) REFERENCES users(id),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    )
  `);

    // Ajouter la colonne image_url si elle n'existe pas (pour les bases existantes)
    db.run(`
      ALTER TABLE items ADD COLUMN image_url TEXT
    `, (err) => {
        // Ignorer l'erreur si la colonne existe déjà
        if (err && !err.message.includes('duplicate column')) {
            console.warn("⚠️ Erreur lors de l'ajout de la colonne image_url:", err.message);
        }
    });

    // ----- TABLE offers (offres / enchères) -----
    db.run(`
    CREATE TABLE IF NOT EXISTS offers (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      item_id         INTEGER NOT NULL,
      buyer_id        INTEGER NOT NULL,
      amount          REAL NOT NULL,
      status          TEXT NOT NULL DEFAULT 'pending',  -- pending, accepted, rejected
      created_at      TEXT NOT NULL,
      FOREIGN KEY (item_id) REFERENCES items(id),
      FOREIGN KEY (buyer_id) REFERENCES users(id)
    )
  `);

    // ----- TABLE messages (messagerie) -----
    db.run(`
    CREATE TABLE IF NOT EXISTS messages (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      item_id         INTEGER NOT NULL,
      sender_id       INTEGER NOT NULL,
      recipient_id    INTEGER NOT NULL,
      message         TEXT NOT NULL,
      created_at      TEXT NOT NULL,
      is_read         INTEGER DEFAULT 0,
      FOREIGN KEY (item_id) REFERENCES items(id),
      FOREIGN KEY (sender_id) REFERENCES users(id),
      FOREIGN KEY (recipient_id) REFERENCES users(id)
    )
  `);

    console.log("✅ Tables créées (si elles n'existaient pas).");

    // ----- INSERTION DE DONNÉES DE TEST -----

    console.log("🧪 Insertion de données de test...");

    // Utilisateurs de test
    db.run(
        `
      INSERT OR IGNORE INTO users (id, email, password_hash, username, created_at)
      VALUES 
        (1, 'test@example.com', 'hash_de_mot_de_passe', 'TestUser', datetime('now')),
        (2, 'marie.dupont@example.com', 'hash_de_mot_de_passe', 'MarieD', datetime('now')),
        (3, 'jean.martin@example.com', 'hash_de_mot_de_passe', 'JeanM', datetime('now')),
        (4, 'sophie.bernard@example.com', 'hash_de_mot_de_passe', 'SophieB', datetime('now')),
        (5, 'pierre.durand@example.com', 'hash_de_mot_de_passe', 'PierreD', datetime('now'))
    `
    );

    // Catégories de test
    db.run(
        `
      INSERT OR IGNORE INTO categories (id, name, parent_id)
      VALUES 
        (1, 'Vélos', NULL),
        (2, 'VTT', 1),
        (3, 'Route', 1),
        (4, 'Électronique', NULL),
        (5, 'Smartphones', 4),
        (6, 'Ordinateurs', 4),
        (7, 'Meubles', NULL),
        (8, 'Canapés', 7),
        (9, 'Tables', 7),
        (10, 'Vêtements', NULL),
        (11, 'Chaussures', 10),
        (12, 'Livres', NULL),
        (13, 'Sport', NULL),
        (14, 'Instruments de musique', NULL)
    `
    );

    // Annonces de test variées
    db.run(
        `
      INSERT OR IGNORE INTO items 
        (title, description, price_initial, price_current, status, end_date, created_at, seller_id, category_id, location_city)
      VALUES 
        ('Vélo de route carbone', 'Super vélo pour débutant, très bon état, peu utilisé', 500, 450, 'en_cours', datetime('now', '+7 days'), datetime('now'), 1, 3, 'Paris'),
        ('iPhone 13 Pro 128GB', 'Téléphone en excellent état, boîte et chargeur inclus, écran parfait', 800, 750, 'en_cours', datetime('now', '+5 days'), datetime('now'), 2, 5, 'Lyon'),
        ('MacBook Pro 13 pouces 2020', 'Ordinateur portable Apple, 8GB RAM, 256GB SSD, très bon état', 1200, 1100, 'en_cours', datetime('now', '+10 days'), datetime('now'), 3, 6, 'Marseille'),
        ('Canapé 3 places gris', 'Canapé d''angle en excellent état, tissu gris anthracite, très confortable', 400, 350, 'en_cours', datetime('now', '+6 days'), datetime('now'), 4, 8, 'Toulouse'),
        ('Table à manger en chêne', 'Belle table en bois massif, 6 places, quelques traces d''usage mais solide', 300, 280, 'en_cours', datetime('now', '+8 days'), datetime('now'), 5, 7, 'Nice'),
        ('Baskets Nike Air Max', 'Chaussures de sport taille 42, portées quelques fois, état quasi neuf', 80, 65, 'en_cours', datetime('now', '+4 days'), datetime('now'), 2, 11, 'Lyon'),
        ('Collection Harry Potter complète', '7 livres Harry Potter en français, édition originale, bon état', 50, 45, 'en_cours', datetime('now', '+9 days'), datetime('now'), 1, 12, 'Paris'),
        ('Guitare électrique Fender', 'Guitare Fender Stratocaster, ampli inclus, parfaite pour débuter', 600, 550, 'en_cours', datetime('now', '+12 days'), datetime('now'), 3, 14, 'Marseille'),
        ('Raquette de tennis Wilson', 'Raquette professionnelle, cordage récent, très bon état', 120, 100, 'en_cours', datetime('now', '+5 days'), datetime('now'), 4, 13, 'Toulouse'),
        ('PlayStation 5', 'Console PS5 avec 2 manettes, quelques jeux inclus, comme neuve', 500, 480, 'en_cours', datetime('now', '+3 days'), datetime('now'), 5, 6, 'Nice'),
        ('Vélo VTT tout-terrain', 'Vélo de montagne, suspension avant, freins à disque, prêt pour l''aventure', 350, 320, 'vendu', datetime('now', '-2 days'), datetime('now', '-10 days'), 1, 2, 'Paris'),
        ('iPad Air 4ème génération', 'Tablette Apple 64GB, écran 10.9 pouces, avec étui et stylet', 450, 420, 'en_cours', datetime('now', '+7 days'), datetime('now'), 2, 4, 'Lyon'),
        ('Chaise de bureau ergonomique', 'Chaise de bureau confortable, réglable en hauteur, dossier inclinable', 150, 130, 'en_cours', datetime('now', '+6 days'), datetime('now'), 3, 9, 'Marseille'),
        ('Manteau d''hiver doudoune', 'Doudoune chaude pour l''hiver, taille M, couleur noire, très bon état', 60, 50, 'en_cours', datetime('now', '+11 days'), datetime('now'), 4, 10, 'Toulouse'),
        ('Piano numérique Yamaha', 'Piano 88 touches, son réaliste, parfait pour débuter ou se perfectionner', 800, 750, 'en_cours', datetime('now', '+14 days'), datetime('now'), 5, 14, 'Nice'),
        ('Livre "Le Seigneur des Anneaux"', 'Trilogie complète en un volume, édition collector, excellent état', 25, 20, 'archive', datetime('now', '-5 days'), datetime('now', '-20 days'), 1, 12, 'Paris')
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
