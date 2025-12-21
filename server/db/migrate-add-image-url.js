// server/db/migrate-add-image-url.js
// Script de migration pour ajouter la colonne image_url à la table items

const db = require("./database");

db.serialize(() => {
    console.log("🔄 Migration : Ajout de la colonne image_url...");
    
    db.run(`
        ALTER TABLE items ADD COLUMN image_url TEXT
    `, (err) => {
        if (err) {
            if (err.message.includes('duplicate column')) {
                console.log("✅ La colonne image_url existe déjà, pas besoin de migration.");
            } else {
                console.error("❌ Erreur lors de la migration:", err.message);
            }
        } else {
            console.log("✅ Colonne image_url ajoutée avec succès !");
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

