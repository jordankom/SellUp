// Regroupe toutes les routes API sous /api

const express = require("express");
const router = express.Router();

const healthRoutes = require("./health.routes");
const itemsRoutes = require("./items.routes");
const authRoutes = require("./auth.routes");

router.use("/health", healthRoutes);
router.use("/items", itemsRoutes);

router.use("/auth", authRoutes);

module.exports = router;
