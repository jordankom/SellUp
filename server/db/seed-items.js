// server/db/seed-items.js

const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const dbPath = path.join(__dirname, "database.sqlite");
const db = new sqlite3.Database(dbPath);

// -------- LISTE DES CATÉGORIES -------- //
const categories = [
    "Smartphones",
    "Ordinateurs",
    "Consoles & jeux",
    "Maison & jardin",
    "Montres & bijoux",
    "Sports & loisirs",
];

// -------- UTILISATEUR PAR DÉFAUT -------- //
// (il faut au moins 1 vendeur dans la table users)
const DEFAULT_SELLER_ID = 1;

// -------- GÉNÉRATION D'UNE DATE DE FIN -------- //
function randomEndDate() {
    const now = new Date();
    const addDays = Math.floor(Math.random() * 10) + 3; // entre 3 et 12 jours
    now.setDate(now.getDate() + addDays);
    return now.toISOString();
}

// -------- GÉNÉRATION D'UNE VILLE -------- //
const cities = ["Paris", "Bruxelles", "Lille", "Namur", "Tournai", "Liège"];

function randomCity() {
    return cities[Math.floor(Math.random() * cities.length)];
}

// -------- INSÉRER UNE CATÉGORIE -------- //
function insertCategory(name) {
    return new Promise((resolve, reject) => {
        db.run(
            `INSERT INTO categories (name) VALUES (?)`,
            [name],
            function (err) {
                if (err) return reject(err);
                resolve(this.lastID);
            }
        );
    });
}

// -------- INSÉRER UN ARTICLE -------- //
function insertItem({ title, desc, price, categoryId }) {
    return new Promise((resolve, reject) => {
        db.run(
            `
            INSERT INTO items 
            (title, description, price_initial, price_current, status, end_date, created_at, seller_id, category_id, location_city)
            VALUES (?, ?, ?, ?, "en_cours", ?, ?, ?, ?, ?)
        `,
            [
                title,
                desc,
                price,
                price,
                randomEndDate(),
                new Date().toISOString(),
                DEFAULT_SELLER_ID,
                categoryId,
                randomCity(),
            ],
            function (err) {
                if (err) return reject(err);
                resolve(this.lastID);
            }
        );
    });
}

// -------- GÉNÉRATION DE 20 ARTICLES PAR CATÉGORIE -------- //
async function generateSeed() {
    console.log("🌱 Génération de données fictives…");

    try {
        for (const cat of categories) {
            console.log(`➡️  Catégorie : ${cat}`);

            // 1. Créer la catégorie
            const categoryId = await insertCategory(cat);

            // 2. Générer 20 articles
            for (let i = 1; i <= 20; i++) {
                await insertItem({
                    title: `${cat} - Article ${i}`,
                    desc: `Description automatique pour ${cat} article ${i}.`,
                    price: (Math.random() * 200 + 20).toFixed(2),
                    categoryId,
                });
            }

            console.log(`   ✔ 20 articles ajoutés dans ${cat}`);
        }

        console.log("🎉 Génération terminée !");
        db.close();
    } catch (err) {
        console.error("❌ Erreur lors du seed :", err);
        db.close();
    }
}

generateSeed();
