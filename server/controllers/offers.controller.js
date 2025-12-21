// server/controllers/offers.controller.js
// Contrôleur pour gérer les offres (enchères)

const db = require("../db/database");

/**
 * Crée une nouvelle offre pour une annonce
 * Gère la concurrence avec une transaction atomique et une mise à jour conditionnelle
 */
function createOffer(req, res) {
    const {item_id, amount} = req.body;
    const buyer_id = req.user?.id; // Récupéré du middleware d'authentification

    console.log(`📝 Création d'offre - Item: ${item_id}, Montant: ${amount}, User: ${buyer_id}`);

    // Validations
    if (!item_id || !amount || !buyer_id) {
        console.error("❌ Champs manquants:", {item_id, amount, buyer_id});
        return res.status(400).json({
            success: false,
            error: "Champs requis manquants: item_id, amount"
        });
    }

    if (amount <= 0) {
        return res.status(400).json({
            success: false,
            error: "Le montant de l'offre doit être positif"
        });
    }

    // Utiliser serialize() pour garantir l'ordre d'exécution et éviter les race conditions
    db.serialize(() => {
            // Démarrer une transaction implicite (SQLite gère automatiquement)
            // Récupérer le prix actuel avec un verrou de lecture
            db.get(
                "SELECT price_current, seller_id, status, end_date FROM items WHERE id = ? AND is_deleted = 0",
                [item_id],
                (err, item) => {
                    if (err) {
                        console.error("❌ Erreur lors de la vérification de l'annonce:", err);
                        return res.status(500).json({
                            success: false,
                            error: "Erreur lors de la vérification de l'annonce",
                            details: err.message
                        });
                    }

                    if (!item) {
                        return res.status(404).json({
                            success: false,
                            error: "Annonce non trouvée"
                        });
                    }

                    // Vérifier que l'utilisateur n'est pas le vendeur
                    if (item.seller_id === buyer_id) {
                        return res.status(400).json({
                            success: false,
                            error: "Vous ne pouvez pas faire une offre sur votre propre annonce"
                        });
                    }

                    // Vérifier que l'annonce est toujours en cours
                    if (item.status !== "en_cours") {
                        return res.status(400).json({
                            success: false,
                            error: "Cette annonce n'est plus disponible pour les offres"
                        });
                    }

                    // Vérifier que l'enchère n'est pas terminée
                    // SQLite stocke les dates au format ISO string ou datetime (YYYY-MM-DD HH:MM:SS)
                    console.log(`📅 Vérification date pour item ${item_id}: end_date = ${item.end_date}`);
                    try {
                        const endDate = new Date(item.end_date);
                        const now = new Date();

                        console.log(`📅 Date de fin parsée: ${endDate.toISOString()}, Maintenant: ${now.toISOString()}`);

                        // Vérifier que la date est valide
                        if (isNaN(endDate.getTime())) {
                            console.warn(`⚠️ Date invalide pour l'item ${item_id}: ${item.end_date}`);
                            // Si la date est invalide, on continue quand même (ne pas bloquer)
                        } else {
                            // Comparer les dates (en millisecondes pour éviter les problèmes de timezone)
                            if (endDate.getTime() < now.getTime()) {
                                console.log(`⚠️ Enchère terminée pour l'item ${item_id}: ${endDate.toISOString()} < ${now.toISOString()}`);
                                return res.status(400).json({
                                    success: false,
                                    error: "L'enchère est terminée"
                                });
                            }
                            console.log(`✅ Enchère toujours active pour l'item ${item_id}`);
                        }
                    } catch (dateError) {
                        console.error(`❌ Erreur lors de la vérification de la date pour l'item ${item_id}:`, dateError);
                        console.error(`   Date reçue: ${item.end_date}, Type: ${typeof item.end_date}`);
                        // En cas d'erreur de parsing, on continue quand même pour ne pas bloquer
                    }

                    // Vérifier que l'offre est supérieure au prix actuel
                    if (amount <= item.price_current) {
                        return res.status(400).json({
                            success: false,
                            error: `L'offre doit être supérieure au prix actuel (${item.price_current}€)`
                        });
                    }

                    // Stocker le prix actuel pour la vérification atomique
                    const currentPrice = item.price_current;

                    // Créer l'offre
                    const created_at = new Date().toISOString();
                    const insertQuery = `
                    INSERT INTO offers (item_id, buyer_id, amount, status, created_at)
                    VALUES (?, ?, ?, 'pending', ?)
                `;

                    db.run(insertQuery, [item_id, buyer_id, amount, created_at], function (insertErr) {
                        if (insertErr) {
                            console.error("❌ Erreur lors de la création de l'offre:", insertErr);
                            return res.status(500).json({
                                success: false,
                                error: "Erreur lors de la création de l'offre",
                                details: insertErr.message
                            });
                        }

                        const offerId = this.lastID;

                        // Vérification finale : s'assurer que le prix actuel n'a pas changé entre-temps
                        // Si le prix actuel est maintenant supérieur ou égal à notre offre,
                        // cela signifie qu'une autre offre a été acceptée en même temps
                        db.get(
                            "SELECT price_current FROM items WHERE id = ?",
                            [item_id],
                            (checkErr, currentItem) => {
                                if (checkErr) {
                                    console.error("❌ Erreur lors de la vérification finale:", checkErr);
                                    // On continue quand même
                                } else if (currentItem && currentItem.price_current >= amount) {
                                    // Le prix actuel est maintenant supérieur ou égal à notre offre
                                    // Cela signifie qu'une autre offre a été acceptée entre-temps
                                    // On garde l'offre mais on ne met pas à jour le prix
                                    console.log(`⚠️ Offre #${offerId} créée mais le prix actuel (${currentItem.price_current}€) est déjà supérieur ou égal`);

                                    // Récupérer l'offre créée
                                    const selectQuery = `
                                    SELECT 
                                        o.id,
                                        o.item_id,
                                        o.amount,
                                        o.status,
                                        o.created_at,
                                        u.username as buyer_username
                                    FROM offers o
                                    LEFT JOIN users u ON o.buyer_id = u.id
                                    WHERE o.id = ?
                                `;

                                    db.get(selectQuery, [offerId], (selectErr, offer) => {
                                        if (selectErr) {
                                            return res.status(500).json({
                                                success: false,
                                                error: "Erreur lors de la récupération de l'offre créée"
                                            });
                                        }

                                        return res.status(201).json({
                                            success: true,
                                            message: `Offre créée, mais une autre offre plus élevée a déjà été acceptée. Prix actuel: ${currentItem.price_current}€`,
                                            offer: offer,
                                            warning: true
                                        });
                                    });
                                    return;
                                }

                                // Le prix actuel est toujours inférieur à notre offre, on peut continuer

                                // Mise à jour atomique : mettre à jour le prix SEULEMENT si le prix actuel n'a pas changé
                                // Cela garantit qu'une seule offre peut mettre à jour le prix à la fois
                                const updateQuery = `
                                UPDATE items 
                                SET price_current = ? 
                                WHERE id = ? AND price_current = ?
                            `;

                                db.run(updateQuery, [amount, item_id, currentPrice], function (updateErr) {
                                    if (updateErr) {
                                        console.error("❌ Erreur lors de la mise à jour du prix:", updateErr);
                                        // Si erreur, on annule l'offre créée pour maintenir la cohérence
                                        db.run("DELETE FROM offers WHERE id = ?", [offerId], () => {
                                            return res.status(500).json({
                                                success: false,
                                                error: "Erreur lors de la mise à jour du prix. L'offre a été annulée."
                                            });
                                        });
                                        return;
                                    }

                                    // Vérifier si la mise à jour a réellement eu lieu
                                    // Si changes === 0, cela signifie qu'une autre offre a déjà mis à jour le prix
                                    if (this.changes === 0) {
                                        // Une autre offre a été acceptée entre-temps
                                        // On garde l'offre créée mais on vérifie quelle est la meilleure offre actuelle
                                        console.log(`⚠️ Offre #${offerId} créée mais le prix a déjà été mis à jour par une autre offre`);

                                        // Trouver la meilleure offre (la plus élevée) pour cet item
                                        db.get(
                                            "SELECT MAX(amount) as max_amount FROM offers WHERE item_id = ?",
                                            [item_id],
                                            (maxErr, maxResult) => {
                                                if (maxErr) {
                                                    return res.status(500).json({
                                                        success: false,
                                                        error: "Erreur lors de la vérification des offres"
                                                    });
                                                }

                                                // Mettre à jour le prix avec la meilleure offre si nécessaire
                                                if (maxResult.max_amount && maxResult.max_amount > currentPrice) {
                                                    db.run(
                                                        "UPDATE items SET price_current = ? WHERE id = ?",
                                                        [maxResult.max_amount, item_id],
                                                        () => {
                                                            // Récupérer l'offre créée
                                                            const selectQuery = `
                                                            SELECT 
                                                                o.id,
                                                                o.item_id,
                                                                o.amount,
                                                                o.status,
                                                                o.created_at,
                                                                u.username as buyer_username
                                                            FROM offers o
                                                            LEFT JOIN users u ON o.buyer_id = u.id
                                                            WHERE o.id = ?
                                                        `;

                                                            db.get(selectQuery, [offerId], (selectErr, offer) => {
                                                                if (selectErr) {
                                                                    return res.status(500).json({
                                                                        success: false,
                                                                        error: "Erreur lors de la récupération de l'offre créée"
                                                                    });
                                                                }

                                                                // Informer l'utilisateur
                                                                const isHighest = offer.amount === maxResult.max_amount;
                                                                return res.status(201).json({
                                                                    success: true,
                                                                    message: isHighest
                                                                        ? "Offre créée avec succès (meilleure offre actuelle)"
                                                                        : `Offre créée, mais une autre offre plus élevée existe. Prix actuel: ${maxResult.max_amount}€`,
                                                                    offer: offer,
                                                                    warning: !isHighest
                                                                });
                                                            });
                                                        }
                                                    );
                                                } else {
                                                    // Récupérer l'offre créée même si pas de mise à jour
                                                    const selectQuery = `
                                                    SELECT 
                                                        o.id,
                                                        o.item_id,
                                                        o.amount,
                                                        o.status,
                                                        o.created_at,
                                                        u.username as buyer_username
                                                    FROM offers o
                                                    LEFT JOIN users u ON o.buyer_id = u.id
                                                    WHERE o.id = ?
                                                `;

                                                    db.get(selectQuery, [offerId], (selectErr, offer) => {
                                                        if (selectErr) {
                                                            return res.status(500).json({
                                                                success: false,
                                                                error: "Erreur lors de la récupération de l'offre créée"
                                                            });
                                                        }

                                                        return res.status(201).json({
                                                            success: true,
                                                            message: "Offre créée avec succès",
                                                            offer: offer
                                                        });
                                                    });
                                                }
                                            }
                                        );
                                        return;
                                    }

                                    // Mise à jour réussie - récupérer l'offre créée avec les infos de l'acheteur
                                    const selectQuery = `
                                    SELECT 
                                        o.id,
                                        o.item_id,
                                        o.amount,
                                        o.status,
                                        o.created_at,
                                        u.username as buyer_username
                                    FROM offers o
                                    LEFT JOIN users u ON o.buyer_id = u.id
                                    WHERE o.id = ?
                                `;

                                    db.get(selectQuery, [offerId], (selectErr, offer) => {
                                        if (selectErr) {
                                            return res.status(500).json({
                                                success: false,
                                                error: "Erreur lors de la récupération de l'offre créée"
                                            });
                                        }

                                        res.status(201).json({
                                            success: true,
                                            message: "Offre créée avec succès",
                                            offer: offer
                                        });
                                    });
                                });
                            });
                    });
                });
           }
    );


}

/**
 * Récupère toutes les offres pour une annonce
 */
function getOffersByItem(req, res) {
    const { item_id } = req.params;

    const query = `
        SELECT 
            o.id,
            o.item_id,
            o.amount,
            o.status,
            o.created_at,
            u.username as buyer_username
        FROM offers o
        LEFT JOIN users u ON o.buyer_id = u.id
        WHERE o.item_id = ?
        ORDER BY o.amount DESC, o.created_at DESC
    `;

    db.all(query, [item_id], (err, rows) => {
        if (err) {
            console.error("❌ Erreur lors de la récupération des offres:", err);
            return res.status(500).json({
                success: false,
                error: "Erreur lors de la récupération des offres",
                details: err.message
            });
        }

        res.json({
            success: true,
            count: rows.length,
            offers: rows
        });
    });
}

/**
 * Récupère toutes les offres d'un utilisateur
 */
function getOffersByUser(req, res) {
    const buyer_id = req.user?.id;

    if (!buyer_id) {
        return res.status(401).json({
            success: false,
            error: "Non authentifié"
        });
    }

    const query = `
        SELECT 
            o.id,
            o.item_id,
            o.amount,
            o.status,
            o.created_at,
            i.title as item_title,
            i.price_current as item_current_price
        FROM offers o
        LEFT JOIN items i ON o.item_id = i.id
        WHERE o.buyer_id = ?
        ORDER BY o.created_at DESC
    `;

    db.all(query, [buyer_id], (err, rows) => {
        if (err) {
            console.error("❌ Erreur lors de la récupération des offres:", err);
            return res.status(500).json({
                success: false,
                error: "Erreur lors de la récupération des offres",
                details: err.message
            });
        }

        res.json({
            success: true,
            count: rows.length,
            offers: rows
        });
    });
}

module.exports = {
    createOffer,
    getOffersByItem,
    getOffersByUser
};

