// Regroupe toutes les routes API sous /api

const express = require("express");
const router = express.Router();

const healthRoutes = require("./health.routes");
const itemsRoutes = require("./items.routes");

router.use("/health", healthRoutes);
router.use("/items", itemsRoutes);

module.exports = router;
