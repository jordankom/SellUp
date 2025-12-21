// server/controllers/messages.controller.js
// Contrôleur pour gérer les messages entre utilisateurs

const db = require("../db/database");

// Fonction helper pour obtenir l'instance io depuis la requête
function getIO(req) {
    return req.app.get("io");
}

/**
 * Crée un nouveau message
 */
function createMessage(req, res) {
    const { item_id, recipient_id, message } = req.body;
    const sender_id = req.user?.id;

    if (!sender_id) {
        return res.status(401).json({
            success: false,
            error: "Non authentifié"
        });
    }

    // Validations
    if (!item_id || !recipient_id || !message) {
        return res.status(400).json({
            success: false,
            error: "Champs requis manquants: item_id, recipient_id, message"
        });
    }

    // Nettoyer le message
    const sanitizedMessage = typeof message === 'string' ? message.trim().slice(0, 5000) : null;
    
    if (!sanitizedMessage || sanitizedMessage.length === 0) {
        return res.status(400).json({
            success: false,
            error: "Le message ne peut pas être vide"
        });
    }

    // Convertir les IDs en nombres pour la comparaison
    const itemIdNum = Number(item_id);
    const recipientIdNum = Number(recipient_id);
    const senderIdNum = Number(sender_id);
    
    // Vérifier que l'item existe et récupérer le seller_id
    db.get(
        "SELECT seller_id FROM items WHERE id = ? AND is_deleted = 0",
        [itemIdNum],
        (err, item) => {
            if (err) {
                console.error("❌ Erreur lors de la vérification de l'item:", err);
                return res.status(500).json({
                    success: false,
                    error: "Erreur lors de la vérification de l'enchère"
                });
            }

            if (!item) {
                return res.status(404).json({
                    success: false,
                    error: "Enchère non trouvée"
                });
            }

            const sellerIdNum = Number(item.seller_id);

            // Vérifier qu'on ne s'envoie pas un message à soi-même
            if (senderIdNum === recipientIdNum) {
                return res.status(400).json({
                    success: false,
                    error: "Vous ne pouvez pas vous envoyer un message à vous-même"
                });
            }

            // Si l'expéditeur est le vendeur, il peut répondre à n'importe quel utilisateur qui a déjà envoyé un message
            // Si l'expéditeur n'est pas le vendeur, il ne peut envoyer qu'au vendeur
            if (senderIdNum !== sellerIdNum && recipientIdNum !== sellerIdNum) {
                return res.status(400).json({
                    success: false,
                    error: "Vous ne pouvez envoyer des messages qu'au vendeur de cette enchère"
                });
            }

            // Fonction pour insérer le message (utilisée dans les deux cas)
            const insertMessage = () => {
                const created_at = new Date().toISOString();
                const query = `
                    INSERT INTO messages (item_id, sender_id, recipient_id, message, created_at)
                    VALUES (?, ?, ?, ?, ?)
                `;

                db.run(
                    query,
                    [itemIdNum, senderIdNum, recipientIdNum, sanitizedMessage, created_at],
                    function(err) {
                        if (err) {
                            console.error("❌ Erreur lors de la création du message:", err);
                            return res.status(500).json({
                                success: false,
                                error: "Erreur lors de la création du message",
                                details: err.message
                            });
                        }

                        // Récupérer le message créé avec les informations des utilisateurs
                        const selectQuery = `
                            SELECT 
                                m.id,
                                m.item_id,
                                m.sender_id,
                                m.recipient_id,
                                m.message,
                                m.created_at,
                                m.is_read,
                                sender.username as sender_username,
                                recipient.username as recipient_username
                            FROM messages m
                            LEFT JOIN users sender ON m.sender_id = sender.id
                            LEFT JOIN users recipient ON m.recipient_id = recipient.id
                            WHERE m.id = ?
                        `;

                        db.get(selectQuery, [this.lastID], (err, message) => {
                            if (err) {
                                console.error("❌ Erreur lors de la récupération du message:", err);
                                return res.status(500).json({
                                    success: false,
                                    error: "Message créé mais erreur lors de la récupération"
                                });
                            }

                            // Émettre l'événement WebSocket pour notifier les clients
                            const io = getIO(req);
                            if (io) {
                                // Notifier tous les clients dans la room de l'item
                                io.to(`item-${itemIdNum}`).emit("new-message", {
                                    success: true,
                                    message: message
                                });
                            }

                            res.status(201).json({
                                success: true,
                                message: "Message envoyé avec succès",
                                data: message
                            });
                        });
                    }
                );
            };

            // Si le vendeur envoie un message, vérifier que le destinataire a déjà participé à la conversation
            if (senderIdNum === sellerIdNum) {
                db.get(
                    "SELECT COUNT(*) as count FROM messages WHERE item_id = ? AND (sender_id = ? OR recipient_id = ?)",
                    [itemIdNum, recipientIdNum, recipientIdNum],
                    (err, result) => {
                        if (err) {
                            console.error("❌ Erreur lors de la vérification de la conversation:", err);
                            return res.status(500).json({
                                success: false,
                                error: "Erreur lors de la vérification de la conversation"
                            });
                        }
                        
                        // Si aucune conversation n'existe, le vendeur ne peut pas initier une conversation
                        // (seul l'acheteur peut initier)
                        if (result.count === 0) {
                            return res.status(400).json({
                                success: false,
                                error: "Vous ne pouvez répondre qu'à un utilisateur qui a déjà envoyé un message concernant cette enchère"
                            });
                        }
                        
                        // Insérer le message
                        insertMessage();
                    }
                );
                return;
            }

            // Si l'acheteur envoie un message au vendeur, insérer directement
            insertMessage();
        }
    );
}

/**
 * Récupère les messages pour un item spécifique
 */
function getMessagesForItem(req, res) {
    const { item_id } = req.params;
    const user_id = req.user?.id;

    if (!user_id) {
        return res.status(401).json({
            success: false,
            error: "Non authentifié"
        });
    }

    // Vérifier que l'utilisateur est soit le vendeur soit un acheteur ayant envoyé un message
    // Convertir user_id en nombre pour la comparaison
    const userIdNum = Number(user_id);
    const itemIdNum = Number(item_id);
    
    const query = `
        SELECT 
            m.id,
            m.item_id,
            m.sender_id,
            m.recipient_id,
            m.message,
            m.created_at,
            m.is_read,
            sender.username as sender_username,
            recipient.username as recipient_username
        FROM messages m
        LEFT JOIN users sender ON m.sender_id = sender.id
        LEFT JOIN users recipient ON m.recipient_id = recipient.id
        LEFT JOIN items i ON m.item_id = i.id
        WHERE m.item_id = ? 
        AND (m.sender_id = ? OR m.recipient_id = ?)
        ORDER BY m.created_at ASC
    `;

    db.all(query, [itemIdNum, userIdNum, userIdNum], (err, rows) => {
        if (err) {
            console.error("❌ Erreur lors de la récupération des messages:", err);
            return res.status(500).json({
                success: false,
                error: "Erreur lors de la récupération des messages",
                details: err.message
            });
        }

        res.json({
            success: true,
            count: rows.length,
            messages: rows
        });
    });
}

/**
 * Récupère le seller_id d'un item
 */
function getItemSeller(req, res) {
    const { item_id } = req.params;

    const query = `
        SELECT 
            i.id,
            i.seller_id,
            u.username as seller_username,
            u.id as seller_user_id
        FROM items i
        LEFT JOIN users u ON i.seller_id = u.id
        WHERE i.id = ? AND i.is_deleted = 0
    `;

    const itemIdNum = Number(item_id);
    
    db.get(query, [itemIdNum], (err, row) => {
        if (err) {
            console.error("❌ Erreur lors de la récupération du vendeur:", err);
            return res.status(500).json({
                success: false,
                error: "Erreur lors de la récupération du vendeur",
                details: err.message
            });
        }

        if (!row) {
            return res.status(404).json({
                success: false,
                error: "Enchère non trouvée"
            });
        }

        res.json({
            success: true,
            seller: {
                id: row.seller_id,
                username: row.seller_username
            }
        });
    });
}

/**
 * Récupère tous les messages reçus par un vendeur pour ses items
 */
function getReceivedMessages(req, res) {
    const user_id = req.user?.id;

    if (!user_id) {
        return res.status(401).json({
            success: false,
            error: "Non authentifié"
        });
    }

    const userIdNum = Number(user_id);

    // Récupérer tous les messages où l'utilisateur est le destinataire (vendeur)
    // Groupés par item avec les informations de l'item et de l'expéditeur
    const query = `
        SELECT 
            m.id,
            m.item_id,
            m.sender_id,
            m.recipient_id,
            m.message,
            m.created_at,
            m.is_read,
            sender.username as sender_username,
            i.title as item_title,
            i.image_url as item_image_url,
            i.seller_id as item_seller_id
        FROM messages m
        LEFT JOIN users sender ON m.sender_id = sender.id
        LEFT JOIN items i ON m.item_id = i.id
        WHERE m.recipient_id = ? 
        AND i.seller_id = ?
        ORDER BY m.created_at DESC
    `;

    db.all(query, [userIdNum, userIdNum], (err, rows) => {
        if (err) {
            console.error("❌ Erreur lors de la récupération des messages reçus:", err);
            return res.status(500).json({
                success: false,
                error: "Erreur lors de la récupération des messages reçus",
                details: err.message
            });
        }

        // Grouper les messages par item
        const messagesByItem = {};
        rows.forEach(msg => {
            if (!messagesByItem[msg.item_id]) {
                messagesByItem[msg.item_id] = {
                    item_id: msg.item_id,
                    item_title: msg.item_title,
                    item_image_url: msg.item_image_url,
                    messages: [],
                    unread_count: 0,
                    last_message_date: msg.created_at,
                    senders: new Set()
                };
            }
            messagesByItem[msg.item_id].messages.push({
                id: msg.id,
                sender_id: msg.sender_id,
                sender_username: msg.sender_username,
                message: msg.message,
                created_at: msg.created_at,
                is_read: msg.is_read
            });
            messagesByItem[msg.item_id].senders.add(msg.sender_id);
            // Compter les messages non lus
            if (!msg.is_read) {
                messagesByItem[msg.item_id].unread_count++;
            }
            // Garder la date du message le plus récent
            if (new Date(msg.created_at) > new Date(messagesByItem[msg.item_id].last_message_date)) {
                messagesByItem[msg.item_id].last_message_date = msg.created_at;
            }
        });

        // Convertir en tableau et convertir Set en nombre
        const result = Object.values(messagesByItem).map(item => ({
            item_id: item.item_id,
            item_title: item.item_title,
            item_image_url: item.item_image_url,
            messages: item.messages,
            unread_count: item.unread_count,
            last_message_date: item.last_message_date,
            senders_count: item.senders.size
        }));

        // Trier par date du dernier message (plus récent en premier)
        result.sort((a, b) => new Date(b.last_message_date) - new Date(a.last_message_date));

        res.json({
            success: true,
            count: result.length,
            conversations: result
        });
    });
}

/**
 * Récupère toutes les discussions d'un utilisateur (en tant qu'acheteur ou vendeur)
 */
function getAllDiscussions(req, res) {
    const user_id = req.user?.id;

    if (!user_id) {
        return res.status(401).json({
            success: false,
            error: "Non authentifié"
        });
    }

    const userIdNum = Number(user_id);

    // Récupérer tous les messages où l'utilisateur est soit expéditeur soit destinataire
    const query = `
        SELECT 
            m.id,
            m.item_id,
            m.sender_id,
            m.recipient_id,
            m.message,
            m.created_at,
            m.is_read,
            sender.username as sender_username,
            recipient.username as recipient_username,
            i.title as item_title,
            i.image_url as item_image_url,
            i.seller_id as item_seller_id
        FROM messages m
        LEFT JOIN users sender ON m.sender_id = sender.id
        LEFT JOIN users recipient ON m.recipient_id = recipient.id
        LEFT JOIN items i ON m.item_id = i.id
        WHERE (m.sender_id = ? OR m.recipient_id = ?)
        AND i.is_deleted = 0
        ORDER BY m.created_at DESC
    `;

    db.all(query, [userIdNum, userIdNum], (err, rows) => {
        if (err) {
            console.error("❌ Erreur lors de la récupération des discussions:", err);
            return res.status(500).json({
                success: false,
                error: "Erreur lors de la récupération des discussions",
                details: err.message
            });
        }

        // Grouper les messages par item
        const messagesByItem = {};
        rows.forEach(msg => {
            if (!messagesByItem[msg.item_id]) {
                messagesByItem[msg.item_id] = {
                    item_id: msg.item_id,
                    item_title: msg.item_title,
                    item_image_url: msg.item_image_url,
                    item_seller_id: msg.item_seller_id,
                    messages: [],
                    unread_count: 0,
                    last_message_date: msg.created_at,
                    senders: new Set(),
                    is_seller: Number(msg.item_seller_id) === userIdNum
                };
            }
            messagesByItem[msg.item_id].messages.push({
                id: msg.id,
                sender_id: msg.sender_id,
                sender_username: msg.sender_username,
                recipient_id: msg.recipient_id,
                recipient_username: msg.recipient_username,
                message: msg.message,
                created_at: msg.created_at,
                is_read: msg.is_read
            });
            messagesByItem[msg.item_id].senders.add(msg.sender_id);
            // Compter les messages non lus reçus par l'utilisateur
            if (!msg.is_read && Number(msg.recipient_id) === userIdNum) {
                messagesByItem[msg.item_id].unread_count++;
            }
            // Garder la date du message le plus récent
            if (new Date(msg.created_at) > new Date(messagesByItem[msg.item_id].last_message_date)) {
                messagesByItem[msg.item_id].last_message_date = msg.created_at;
            }
        });

        // Convertir en tableau et déterminer l'autre utilisateur (l'interlocuteur)
        const result = Object.values(messagesByItem).map(item => {
            // Trouver l'autre utilisateur (pas l'utilisateur actuel)
            const otherUserIds = new Set();
            item.messages.forEach(msg => {
                if (Number(msg.sender_id) !== userIdNum) {
                    otherUserIds.add(msg.sender_id);
                }
                if (Number(msg.recipient_id) !== userIdNum) {
                    otherUserIds.add(msg.recipient_id);
                }
            });
            
            // Trouver le dernier message pour obtenir le nom de l'interlocuteur
            const lastMessage = item.messages[item.messages.length - 1];
            let otherUserUsername = '';
            if (Number(lastMessage.sender_id) === userIdNum) {
                otherUserUsername = lastMessage.recipient_username || 'Anonyme';
            } else {
                otherUserUsername = lastMessage.sender_username || 'Anonyme';
            }

            return {
                item_id: item.item_id,
                item_title: item.item_title,
                item_image_url: item.item_image_url,
                messages: item.messages,
                unread_count: item.unread_count,
                last_message_date: item.last_message_date,
                senders_count: item.senders.size,
                is_seller: item.is_seller,
                other_user_username: otherUserUsername
            };
        });

        // Trier par date du dernier message (plus récent en premier)
        result.sort((a, b) => new Date(b.last_message_date) - new Date(a.last_message_date));

        res.json({
            success: true,
            count: result.length,
            conversations: result
        });
    });
}

module.exports = {
    createMessage,
    getMessagesForItem,
    getItemSeller,
    getReceivedMessages,
    getAllDiscussions
};

