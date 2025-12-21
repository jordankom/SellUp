// Point d'entrée principal de l'application
// Charger les modules dans l'ordre

// Configuration et état global
// Note: config.js définit API_BASE_URL, allAnnonces et authState

// Initialisation de l'application
document.addEventListener("DOMContentLoaded", () => {
    loadAnnonces();
    initFilters();
    initAnnonceClick();
    initBackButton();
    initAuth();
    initHeroActions();
    initHomeCategoryFilters();
    initUserMenu();
    initOfferModal();
    initChatModal();
    initBackFromMesAnnonces();
    initMessagesPage();
});

// Gérer le bouton précédent/suivant du navigateur
window.addEventListener("popstate", () => {
    router();
});
