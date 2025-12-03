// Regroupe toutes les routes API sous /api

const express = require("express");
const router = express.Router();

const healthRoutes = require("./health.routes");

router.use("/health", healthRoutes);

module.exports = router;
