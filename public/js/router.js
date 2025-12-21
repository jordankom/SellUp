// Gestion du routage

// Change l'URL sans recharger la page
function navigateTo(url) {
    history.pushState({}, "", url);
    router();
}

function router() {
    const path = window.location.pathname;

    const filterSection   = document.getElementById("filter");
    const listContainer   = document.getElementById("annonces-container");
    const detailSection   = document.getElementById("annonce-detail");
    const loginPanel      = document.getElementById("login-panel");
    const registerPanel   = document.getElementById("register-panel");
    const publishPanel    = document.getElementById("publish-panel");
    const homePage        = document.getElementById("home-page");
    const annoncesPage    = document.getElementById("annonces-page");
    const mesAnnoncesPage = document.getElementById("mes-annonces-page");
    const mesMessagesPage = document.getElementById("mes-messages-page");

    // On commence par cacher les blocs "fonctionnels"
    filterSection?.classList.add("hidden");
    listContainer?.classList.add("hidden");
    detailSection?.classList.add("hidden");
    loginPanel?.classList.add("hidden");
    registerPanel?.classList.add("hidden");
    publishPanel?.classList.add("hidden");
    mesAnnoncesPage?.classList.add("hidden");
    mesMessagesPage?.classList.add("hidden");

    // Par défaut : on affiche la page d'accueil, on cache les autres pages
    homePage?.classList.remove("hidden");
    annoncesPage?.classList.add("hidden");

    // 1️⃣ Route détail : /annonces/123
    const match = path.match(/^\/annonces\/(\d+)$/);
    if (match) {
        const annonceId = match[1];
        homePage?.classList.add("hidden");
        annoncesPage?.classList.remove("hidden");

        showAnnonceDetail(annonceId);
        return;
    }

    // 2️⃣ Route login : /login
    if (path === "/login") {
        openLoginPanel();
        return;
    }

    // 3️⃣ Route inscription : /register
    if (path === "/register") {
        openRegisterPanel();
        return;
    }

    // 4️⃣ Route publication : /publish
    if (path === "/publish") {
        openPublishPanel();
        return;
    }

    // 5️⃣ Route /annonces => on affiche filtres + liste
    if (path === "/annonces") {
        homePage?.classList.add("hidden");
        annoncesPage?.classList.remove("hidden");

        filterSection?.classList.remove("hidden");
        listContainer?.classList.remove("hidden");

        displayAnnonces(allAnnonces);
        return;
    }

    // 6️⃣ Route /mes-annonces => afficher les annonces de l'utilisateur
    if (path === "/mes-annonces") {
        homePage?.classList.add("hidden");
        annoncesPage?.classList.add("hidden");
        mesAnnoncesPage?.classList.remove("hidden");
        mesMessagesPage?.classList.add("hidden");
        
        loadMyAnnonces();
        return;
    }

    // 7️⃣ Route /mes-messages => afficher les messages reçus
    if (path === "/mes-messages") {
        homePage?.classList.add("hidden");
        annoncesPage?.classList.add("hidden");
        mesAnnoncesPage?.classList.add("hidden");
        mesMessagesPage?.classList.remove("hidden");
        
        loadReceivedMessages();
        return;
    }

    // 8️⃣ Route "/" => seulement la page d'accueil (homePage déjà visible)
    if (path === "/") {
        // on laisse homePage visible, annoncesPage cachée
        return;
    }

    //  Routes inconnues
    homePage?.classList.add("hidden");
    annoncesPage?.classList.remove("hidden");
    listContainer?.classList.remove("hidden");
    listContainer.innerHTML = "<p>Page introuvable</p>";
}

