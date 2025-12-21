// server/controllers/items.controller.js
// Contrôleur pour gérer les annonces (items)

const db = require("../db/database");

/**
 * Récupère toutes les annonces actives (non supprimées)
 */
function getAllItems(req, res) {
    const query = `
        SELECT 
            i.id,
            i.title,
            i.description,
            i.price_initial,
            i.price_current,
            i.status,
            i.end_date,
            i.created_at,
            i.location_city,
            i.image_url,
            u.username as seller_username,
            c.name as category_name
        FROM items i
        LEFT JOIN users u ON i.seller_id = u.id
        LEFT JOIN categories c ON i.category_id = c.id
        WHERE i.is_deleted = 0
        ORDER BY i.created_at DESC
    `;

    db.all(query, [], (err, rows) => {
        if (err) {
            console.error("❌ Erreur lors de la récupération des annonces:", err);
            return res.status(500).json({
                error: "Erreur lors de la récupération des annonces",
                details: err.message
            });
        }

        res.json({
            success: true,
            count: rows.length,
            items: rows
        });
    });
}

/**
 * Récupère une annonce par son ID
 */
function getItemById(req, res) {
    const { id } = req.params;

    const query = `
        SELECT 
            i.id,
            i.title,
            i.description,
            i.price_initial,
            i.price_current,
            i.status,
            i.end_date,
            i.created_at,
            i.location_city,
            i.image_url,
            u.username as seller_username,
            c.name as category_name
        FROM items i
        LEFT JOIN users u ON i.seller_id = u.id
        LEFT JOIN categories c ON i.category_id = c.id
        WHERE i.id = ? AND i.is_deleted = 0
    `;

    db.get(query, [id], (err, row) => {
        if (err) {
            console.error("❌ Erreur lors de la récupération de l'annonce:", err);
            return res.status(500).json({
                error: "Erreur lors de la récupération de l'annonce",
                details: err.message
            });
        }

        if (!row) {
            return res.status(404).json({
                error: "Annonce non trouvée"
            });
        }

        res.json({
            success: true,
            item: row
        });
    });
}

/**
 * Crée une nouvelle annonce
 */
function createItem(req, res) {
    const { title, description, price_initial, category_id, category_name, location_city, end_date, image_url } = req.body;
    const seller_id = req.user?.id; // Récupéré du middleware d'authentification

    // Validations
    if (!title || !price_initial || !seller_id || !end_date) {
        return res.status(400).json({
            error: "Champs requis manquants: title, price_initial, end_date"
        });
    }

    if (price_initial <= 0) {
        return res.status(400).json({
            error: "Le prix doit être positif"
        });
    }

    // Fonction pour créer l'annonce une fois qu'on a le category_id
    const createItemWithCategory = (finalCategoryId) => {
        const query = `
            INSERT INTO items (
                title, 
                description, 
                price_initial, 
                price_current, 
                status, 
                end_date, 
                created_at, 
                seller_id, 
                category_id, 
                location_city,
                image_url
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const created_at = new Date().toISOString();
        const status = "en_cours";
        const price_current = price_initial;

        db.run(
            query,
            [title, description, price_initial, price_current, status, end_date, created_at, seller_id, finalCategoryId || null, location_city || null, image_url || null],
            function(err) {
                if (err) {
                    console.error("❌ Erreur lors de la création de l'annonce:", err);
                    return res.status(500).json({
                        error: "Erreur lors de la création de l'annonce",
                        details: err.message
                    });
                }

                // Récupérer l'annonce créée
                const selectQuery = `
                    SELECT 
                        i.id,
                        i.title,
                        i.description,
                        i.price_initial,
                        i.price_current,
                        i.status,
                        i.end_date,
                        i.created_at,
                        i.location_city,
                        i.image_url,
                        u.username as seller_username,
                        c.name as category_name
                    FROM items i
                    LEFT JOIN users u ON i.seller_id = u.id
                    LEFT JOIN categories c ON i.category_id = c.id
                    WHERE i.id = ?
                `;

                db.get(selectQuery, [this.lastID], (err, item) => {
                    if (err) {
                        return res.status(500).json({
                            error: "Erreur lors de la récupération de l'annonce créée"
                        });
                    }

                    res.status(201).json({
                        success: true,
                        message: "Annonce créée avec succès",
                        item: item
                    });
                });
            }
        );
    };

    // Si category_name est fourni, chercher le category_id correspondant
    if (category_name && !category_id) {
        db.get(
            "SELECT id FROM categories WHERE name = ? LIMIT 1",
            [category_name],
            (err, category) => {
                if (err) {
                    console.error("❌ Erreur lors de la recherche de la catégorie:", err);
                    // Continuer sans catégorie si erreur
                    createItemWithCategory(null);
                } else if (category) {
                    createItemWithCategory(category.id);
                } else {
                    // Catégorie non trouvée, créer l'annonce sans catégorie
                    console.warn(`⚠️ Catégorie "${category_name}" non trouvée, création de l'annonce sans catégorie`);
                    createItemWithCategory(null);
                }
            }
        );
    } else {
        // Utiliser category_id directement ou null
        createItemWithCategory(category_id || null);
    }
}

module.exports = {
    getAllItems,
    getItemById,
    createItem
};



