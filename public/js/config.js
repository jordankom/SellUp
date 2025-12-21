// Configuration globale
const API_BASE_URL = "/api";

// État global de l'application
let allAnnonces = [];

// État d'authentification
let authState = {
    user: null,
    accessToken: null,
    refreshToken: null,
};

