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

module.exports = {
    getAllItems,
    getItemById
};

