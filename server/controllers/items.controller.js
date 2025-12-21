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
            i.seller_id,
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
            i.seller_id,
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
// Fonction utilitaire pour nettoyer et valider les chaînes de caractères
function sanitizeString(str, maxLength = 5000) {
    if (typeof str !== 'string') {
        return null;
    }
    // Supprimer les caractères de contrôle et limiter la longueur
    return str.trim().slice(0, maxLength);
}

// Fonction pour valider et nettoyer une URL
function sanitizeUrl(url) {
    if (!url || typeof url !== 'string') {
        return null;
    }
    
    url = url.trim();
    
    if (url === '') {
        return null;
    }
    
    // Vérifier les protocoles dangereux
    const dangerousProtocols = ['javascript:', 'data:', 'vbscript:', 'file:', 'about:'];
    const lowerUrl = url.toLowerCase();
    
    for (const protocol of dangerousProtocols) {
        if (lowerUrl.startsWith(protocol)) {
            console.warn(`⚠️ URL dangereuse bloquée: ${url}`);
            return null;
        }
    }
    
    // Vérifier que l'URL commence par http:// ou https://
    if (!lowerUrl.startsWith('http://') && !lowerUrl.startsWith('https://')) {
        console.warn(`⚠️ URL invalide (doit commencer par http:// ou https://): ${url}`);
        return null;
    }
    
    // Valider le format de l'URL
    try {
        const urlObj = new URL(url);
        if (!urlObj.hostname) {
            return null;
        }
        return url;
    } catch (e) {
        console.warn(`⚠️ Format d'URL invalide: ${url}`);
        return null;
    }
}

function createItem(req, res) {
    let { title, description, price_initial, category_id, category_name, location_city, end_date, image_url } = req.body;
    const seller_id = req.user?.id; // Récupéré du middleware d'authentification

    // Nettoyer et valider les données
    title = sanitizeString(title, 200);
    description = sanitizeString(description, 5000);
    location_city = location_city ? sanitizeString(location_city, 100) : null;
    image_url = image_url ? sanitizeUrl(image_url) : null;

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

    // Valider la longueur du titre
    if (title.length < 5) {
        return res.status(400).json({
            error: "Le titre doit contenir au moins 5 caractères"
        });
    }

    // Valider la longueur de la description
    if (description && description.length < 10) {
        return res.status(400).json({
            error: "La description doit contenir au moins 10 caractères"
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
                        i.seller_id,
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

/**
 * Récupère toutes les annonces de l'utilisateur connecté
 */
function getMyItems(req, res) {
    const seller_id = req.user?.id; // Récupéré du middleware d'authentification

    if (!seller_id) {
        return res.status(401).json({
            error: "Non authentifié"
        });
    }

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
            i.seller_id,
            u.username as seller_username,
            c.name as category_name
        FROM items i
        LEFT JOIN users u ON i.seller_id = u.id
        LEFT JOIN categories c ON i.category_id = c.id
        WHERE i.seller_id = ? AND i.is_deleted = 0
        ORDER BY i.created_at DESC
    `;

    db.all(query, [seller_id], (err, rows) => {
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

module.exports = {
    getAllItems,
    getItemById,
    createItem,
    getMyItems
};



