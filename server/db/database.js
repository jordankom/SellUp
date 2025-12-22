// Connexion SQLite centralisée

const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const dbPath =
    process.env.DB_PATH ||
    path.join(__dirname, "database.sqlite");

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error("❌ Erreur DB :", err.message);
    } else {
        console.log("✅ Base SQLite connectée :", dbPath);
    }
});

module.exports = db;
