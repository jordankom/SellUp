// Regroupe toutes les routes API sous /api

const express = require("express");
const router = express.Router();

const healthRoutes = require("./health.routes");
const itemsRoutes = require("./items.routes");
const authRoutes = require("./auth.routes");
const offersRoutes = require("./offers.routes");
const messagesRoutes = require("./messages.routes");

router.use("/health", healthRoutes);
router.use("/items", itemsRoutes);
router.use("/auth", authRoutes);
router.use("/offers", offersRoutes);
router.use("/messages", messagesRoutes);

module.exports = router;
