// server/db/migrate-add-messages.js
// Script de migration pour ajouter la table messages

const db = require("./database");

db.serialize(() => {
    console.log("🔄 Migration : Création de la table messages...");
    
    // Activer les clés étrangères
    db.run("PRAGMA foreign_keys = ON");
    
    // Créer la table messages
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
    `, (err) => {
        if (err) {
            console.error("❌ Erreur lors de la création de la table messages:", err.message);
        } else {
            console.log("✅ Table messages créée avec succès !");
        }
        
        db.close((closeErr) => {
            if (closeErr) {
                console.error("❌ Erreur lors de la fermeture:", closeErr.message);
            } else {
                console.log("🔒 Connexion fermée.");
            }
        });
    });
});

