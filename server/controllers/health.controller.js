// Contrôleur de test pour voir si l'API répond

function getHealthStatus(req, res) {
    res.json({
        status: "ok",
        message: "API en ligne",
        timestamp: new Date().toISOString()
    });
}

module.exports = { getHealthStatus };
