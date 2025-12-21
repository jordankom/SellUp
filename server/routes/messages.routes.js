// server/routes/messages.routes.js
// Routes pour gérer les messages

const express = require("express");
const router = express.Router();
const messagesController = require("../controllers/messages.controller");
const authMiddleware = require("../middlewares/auth.middleware");

// Toutes les routes nécessitent une authentification
router.post("/", authMiddleware, messagesController.createMessage);
router.get("/item/:item_id", authMiddleware, messagesController.getMessagesForItem);
router.get("/item/:item_id/seller", messagesController.getItemSeller);
router.get("/received", authMiddleware, messagesController.getReceivedMessages);
router.get("/all", authMiddleware, messagesController.getAllDiscussions);

module.exports = router;

