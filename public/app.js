
const API_BASE_URL = "/api";
let allAnnonces = []; // Stocke toutes les annonces chargées

//  État d'authentification
let authState = {
    user: null,
    accessToken: null,
    refreshToken: null,
};

// Sauvegarde l'état d'auth dans localStorage
function saveAuthState() {
    localStorage.setItem("authState", JSON.stringify(authState));
}

// Charge l'état d'auth depuis localStorage
function loadAuthState() {
    const raw = localStorage.getItem("authState");
    if (!raw) return;

    try {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.accessToken && parsed.user) {
            authState = parsed;
        }
    } catch (e) {
        console.warn("Impossible de parser authState depuis localStorage");
    }
}

// Efface l'état d'auth
function clearAuthState() {
    authState = {
        user: null,
        accessToken: null,
        refreshToken: null,
    };
    localStorage.removeItem("authState");
}
// // Vérifie si l'utilisateur est connecté, sinon redirige vers la page de login
// function requireLogin() {
//     if (!authState.user) {
//         navigateTo("/login");
//         return false;
//     }
//     return true;
// }

function runProtectedAction(action) {
    // Pas connecté  on envoie vers /login
    if (!authState.user) {
        navigateTo("/login");
        return;
    }

    // Connecté  on exécute l'action passée en paramètre
    if (typeof action === "function") {
        action();
    }
}



function updateAuthUI() {
    const userLabel = document.getElementById("auth-user-label");
    const loginBtn = document.getElementById("login-button");
    const logoutBtn = document.getElementById("logout-button");
    //const publishBtn = document.getElementById("publish-button");
    const registerbtn = document.getElementById("register-button");
    const userMenu = document.getElementById("user-menu");

    if (!userLabel || !loginBtn || !logoutBtn || !registerbtn || !userMenu) return;


    if (authState.user) {
        userLabel.textContent = `Connecté en tant que ${authState.user.username}`;
        loginBtn.classList.add("hidden");
        logoutBtn.classList.remove("hidden");
        //publishBtn.classList.remove("hidden");
        registerbtn.classList.add("hidden");
        userMenu.classList.remove("hidden");
    } else {
        userLabel.textContent = "Non connecté";
        loginBtn.classList.remove("hidden");
        logoutBtn.classList.add("hidden");
        //publishBtn.classList.add("hidden");
        registerbtn.classList.remove("hidden");
        userMenu.classList.add("hidden");
    }
}

function openLoginPanel() {
    const loginPanel = document.getElementById("login-panel");
    const loginError = document.getElementById("login-error");
    const loginForm = document.getElementById("login-form");


    if (!loginPanel) return;

    // Reset du formulaire
    loginForm?.reset();
    if (loginError) {
        loginError.textContent = "";
        loginError.classList.add("hidden");
    }

    loginPanel.classList.remove("hidden");

    // On cache le reste de la page
    const filterSection = document.getElementById("filter");
    const listContainer = document.getElementById("annonces-container");
    const detailSection = document.getElementById("annonce-detail");

    filterSection?.classList.add("hidden");
    listContainer?.classList.add("hidden");
    detailSection?.classList.add("hidden");
}

function closeLoginPanel() {
    const loginPanel = document.getElementById("login-panel");
    if (!loginPanel) return;
    loginPanel.classList.add("hidden");

    //  On ré-affiche la liste et les filtres
    const filterSection = document.getElementById("filter");
    const listContainer = document.getElementById("annonces-container");
    const detailSection = document.getElementById("annonce-detail");

    filterSection?.classList.remove("hidden");
    listContainer?.classList.remove("hidden");
    // on reste en mode liste par défaut
    detailSection?.classList.add("hidden");
}

// Ouvre le panneau d'inscription
function openRegisterPanel() {
    const registerPanel = document.getElementById("register-panel");
    const registerError = document.getElementById("register-error");
    const registerForm = document.getElementById("register-form");
    if (!registerPanel) return;
    // Reset du formulaire
    registerForm?.reset();
    if (registerError) {
        registerError.textContent = "";
        registerError.classList.add("hidden");
    }
    registerPanel.classList.remove("hidden");
    // On cache le reste de la page
    const filterSection = document.getElementById("filter");
    const listContainer = document.getElementById("annonces-container");
    const detailSection = document.getElementById("annonce-detail");
    filterSection?.classList.add("hidden");
    listContainer?.classList.add("hidden");
    detailSection?.classList.add("hidden");
}

// Ferme le panneau d'inscription
function closeRegisterPanel() {
    const registerPanel = document.getElementById("register-panel");
    if (!registerPanel) return;
    registerPanel.classList.add("hidden");
    // On ré-affiche la liste et les filtres
    const filterSection = document.getElementById("filter");
    const listContainer = document.getElementById("annonces-container");
    const detailSection = document.getElementById("annonce-detail");
    filterSection?.classList.remove("hidden");
    listContainer?.classList.remove("hidden");
    detailSection?.classList.add("hidden");
}

// Ouvre le panneau de publication d'annonce
function openPublishPanel() {
    const publishPanel = document.getElementById("publish-panel");
    const publishError = document.getElementById("publish-error");
    const publishForm = document.getElementById("publish-form");
    if (!publishPanel) return;
    // Reset du formulaire
    publishForm?.reset();
    if (publishError) {
        publishError.textContent = "";
        publishError.classList.add("hidden");
    }
    publishPanel.classList.remove("hidden");
    // On cache le reste de la page
    const filterSection = document.getElementById("filter");
    const listContainer = document.getElementById("annonces-container");
    const detailSection = document.getElementById("annonce-detail");
    filterSection?.classList.add("hidden");
    listContainer?.classList.add("hidden");
    detailSection?.classList.add("hidden");
}

// Ferme le panneau de publication d'annonce
function closePublishPanel() {
    const publishPanel = document.getElementById("publish-panel");
    if (!publishPanel) return;
    publishPanel.classList.add("hidden");
    // On ré-affiche la liste et les filtres
    const filterSection = document.getElementById("filter");
    const listContainer = document.getElementById("annonces-container");
    const detailSection = document.getElementById("annonce-detail");
    filterSection?.classList.remove("hidden");
    listContainer?.classList.remove("hidden");
    detailSection?.classList.add("hidden");
}

// Gère la soumission du formulaire d'inscription
async function handleRegisterSubmit(event) {
    event.preventDefault();
    const usernameInput = document.getElementById("register-username");
    const emailInput = document.getElementById("register-email");
    const passwordInput = document.getElementById("register-password");
    const passwordConfirmInput = document.getElementById("register-password-confirm");
    const errorEl = document.getElementById("register-error");
    
    const username = usernameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();
    const passwordConfirm = passwordConfirmInput.value.trim();
    
    // Validations
    if (!username || !email || !password || !passwordConfirm) {
        errorEl.textContent = "Veuillez remplir tous les champs.";
        errorEl.classList.remove("hidden");
        return;
    }
    
    if (username.length < 3) {
        errorEl.textContent = "Le nom d'utilisateur doit contenir au moins 3 caractères.";
        errorEl.classList.remove("hidden");
        return;
    }
    
    if (password.length < 6) {
        errorEl.textContent = "Le mot de passe doit contenir au moins 6 caractères.";
        errorEl.classList.remove("hidden");
        return;
    }
    
    if (password !== passwordConfirm) {
        errorEl.textContent = "Les mots de passe ne correspondent pas.";
        errorEl.classList.remove("hidden");
        return;
    }
    
    // Validation email simple
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        errorEl.textContent = "Veuillez entrer une adresse email valide.";
        errorEl.classList.remove("hidden");
        return;
    }
    
    try {
        errorEl.classList.add("hidden");
        errorEl.textContent = "";
        
        // Envoyer les données au backend
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ email, password, username }),
        });
        
        const data = await response.json();
        
        if (!response.ok || !data.success) {
            const msg = data.message || "Erreur lors de l'inscription.";
            errorEl.textContent = msg;
            errorEl.classList.remove("hidden");
            return;
        }
        
        // Inscription réussie - afficher message de succès
        errorEl.style.color = "green";
        errorEl.textContent = "Inscription réussie ! Redirection vers la connexion...";
        errorEl.classList.remove("hidden");
        
        // Fermer le panneau après un délai
        setTimeout(() => {
            closeRegisterPanel();
            navigateTo("/login");
            errorEl.style.color = "";
        }, 2000);
        
    } catch (error) {
        console.error("Erreur lors de l'inscription:", error);
        errorEl.textContent = "Erreur réseau ou serveur.";
        errorEl.classList.remove("hidden");
    }
}

async function handleLoginSubmit(event) {
    event.preventDefault();

    const emailInput = document.getElementById("login-email");
    const passwordInput = document.getElementById("login-password");
    const errorEl = document.getElementById("login-error");

    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();

    if (!email || !password) {
        errorEl.textContent = "Veuillez remplir tous les champs.";
        errorEl.classList.remove("hidden");
        return;
    }

    try {
        errorEl.classList.add("hidden");
        errorEl.textContent = "";

        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ email, password }),
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            const msg = data.message || "Erreur de connexion.";
            errorEl.textContent = msg;
            errorEl.classList.remove("hidden");
            return;
        }

        // On stocke les infos en mémoire
        authState.user = data.user;
        authState.accessToken = data.accessToken;
        authState.refreshToken = data.refreshToken;

        saveAuthState();
        updateAuthUI();
        closeLoginPanel();
    } catch (error) {
        console.error("Erreur lors du login:", error);
        errorEl.textContent = "Erreur réseau ou serveur.";
        errorEl.classList.remove("hidden");
    }
}

async function handlePublishSubmit(event) {
    event.preventDefault();
    
    if (!authState.user) {
        alert("Vous devez être connecté pour publier une annonce");
        return;
    }

    const titleInput = document.getElementById("publish-title");
    const descriptionInput = document.getElementById("publish-description");
    const priceInput = document.getElementById("publish-price");
    const categoryInput = document.getElementById("publish-category");
    const cityInput = document.getElementById("publish-city");
    const endDateInput = document.getElementById("publish-end-date");
    const errorEl = document.getElementById("publish-error");

    const title = titleInput.value.trim();
    const description = descriptionInput.value.trim();
    const price_initial = parseFloat(priceInput.value);
    const location_city = cityInput.value.trim();
    const end_date = endDateInput.value;

    // Validations
    if (!title || !description || !price_initial || !end_date) {
        errorEl.textContent = "Veuillez remplir tous les champs obligatoires.";
        errorEl.classList.remove("hidden");
        return;
    }

    if (price_initial <= 0) {
        errorEl.textContent = "Le prix doit être supérieur à 0.";
        errorEl.classList.remove("hidden");
        return;
    }

    if (title.length < 5) {
        errorEl.textContent = "Le titre doit contenir au moins 5 caractères.";
        errorEl.classList.remove("hidden");
        return;
    }

    if (description.length < 10) {
        errorEl.textContent = "La description doit contenir au moins 10 caractères.";
        errorEl.classList.remove("hidden");
        return;
    }

    try {
        errorEl.classList.add("hidden");
        errorEl.textContent = "";

        // Créer l'objet de données
        const itemData = {
            title,
            description,
            price_initial,
            location_city: location_city || null,
            end_date: new Date(end_date).toISOString()
        };

        // Catégorie optionnelle
        if (categoryInput.value.trim()) {
            itemData.category_name = categoryInput.value.trim();
        }

        // Envoyer les données au backend
        const response = await fetch(`${API_BASE_URL}/items`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${authState.accessToken}`
            },
            body: JSON.stringify(itemData)
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            const msg = data.error || data.message || "Erreur lors de la création de l'annonce.";
            errorEl.textContent = msg;
            errorEl.classList.remove("hidden");
            return;
        }

        // Annonce créée avec succès
        errorEl.style.color = "green";
        errorEl.textContent = "Annonce créée avec succès ! Redirection...";
        errorEl.classList.remove("hidden");

        // Recharger les annonces et fermer le panneau
        setTimeout(() => {
            loadAnnonces();
            closePublishPanel();
            navigateTo("/");
            errorEl.style.color = "";
        }, 1500);

    } catch (error) {
        console.error("Erreur lors de la publication:", error);
        errorEl.textContent = "Erreur réseau ou serveur.";
        errorEl.classList.remove("hidden");
    }
}

function initAuth() {
    // 1. Charger l'état depuis localStorage
    loadAuthState();

    // 2. Mettre à jour l'UI
    updateAuthUI();

    const loginBtn = document.getElementById("login-button");
    const registerBtn = document.getElementById("register-button");
    const logoutBtn = document.getElementById("logout-button");
    //const publishBtn = document.getElementById("publish-button");
    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");
    const registerCancelBtn = document.getElementById("register-cancel");
    const publishCancelBtn = document.getElementById("publish-cancel");
    const publishForm = document.getElementById("publish-form");

    const userMenu = document.getElementById("user-menu");
    const userMenuToggle = document.getElementById("user-menu-toggle");
    const userMenuPanel = document.getElementById("user-menu-panel");

    const menuPublishBtn = document.getElementById("menu-publish");
    const menuMyItemsBtn = document.getElementById("menu-my-items");
    const menuArchivesBtn = document.getElementById("menu-archives");
    const menuFavoritesBtn = document.getElementById("menu-favorites");
    const menuOffersBtn = document.getElementById("menu-offers");
    const menuDiscussionsBtn = document.getElementById("menu-discussions");
    const menuStatsBtn = document.getElementById("menu-stats");



    // Ouvrir le panneau de login
    loginBtn?.addEventListener("click", () => {
        navigateTo("/login");
    });
 // Annuler login
    const loginCancelBtn = document.getElementById("login-cancel");
    loginCancelBtn?.addEventListener("click", () => {
        closeLoginPanel();
    });
    // Ouvrir le panneau d'inscription
    registerBtn?.addEventListener("click", () => {
        navigateTo("/register");
    });

    // Annuler inscription
    registerCancelBtn?.addEventListener("click", () => {
        closeRegisterPanel();
        navigateTo("/");
    });

    // Soumission du formulaire d'inscription
    registerForm?.addEventListener("submit", handleRegisterSubmit);

    // Soumission du formulaire de connexion
    loginForm?.addEventListener("submit", handleLoginSubmit);

    // Déconnexion
    logoutBtn?.addEventListener("click", () => {
        clearAuthState();
        updateAuthUI();
        navigateTo("/");
    });

    // Bouton pour publier une annonce
    menuPublishBtn?.addEventListener("click", () => {
        if (!authState.user) {
            alert("Vous devez être connecté pour publier une annonce");
            return;
        }
        navigateTo("/publish");
    });

    // Bouton d'annulation du formulaire de publication
    publishCancelBtn?.addEventListener("click", () => {
        closePublishPanel();
        navigateTo("/");
    });

    // Soumission du formulaire de publication
    publishForm?.addEventListener("submit", handlePublishSubmit);
}
function initAnnonceActionButtons(rootElement, annonce) {
    if (!rootElement) return;

    const btnBuy     = rootElement.querySelector(".btn-buy");
    const btnOffer   = rootElement.querySelector(".btn-offer");
    const btnMessage = rootElement.querySelector(".btn-message");

    // Acheter maintenant
    btnBuy?.addEventListener("click", () => {
        runProtectedAction(() => {
            //  ici, plus tard : logique d'achat
            alert(`Achat de l'annonce #${annonce.id} (à implémenter)`);
        });
    });

    // Faire une offre
    btnOffer?.addEventListener("click", () => {
        runProtectedAction(() => {
            //  ici, plus tard : ouvrir formulaire d'offre
            alert(`Faire une offre sur l'annonce #${annonce.id} (à implémenter)`);
        });
    });

    // Contacter le vendeur
    btnMessage?.addEventListener("click", () => {
        runProtectedAction(() => {
            //  ici, plus tard : ouvrir la messagerie
            alert(`Contacter le vendeur de l'annonce #${annonce.id} (à implémenter)`);
        });
    });
}


function initUserMenu() {
    const userMenu = document.getElementById("user-menu");
    const userMenuToggle = document.getElementById("user-menu-toggle");
    const userMenuPanel = document.getElementById("user-menu-panel");

    if (!userMenu || !userMenuToggle || !userMenuPanel) {
        console.warn("Menu utilisateur introuvable dans le DOM");
        return;
    }
    //
    // //  Ouvrir / fermer au clic
    // userMenuToggle.addEventListener("click", (e) => {
    //     e.stopPropagation(); // évite la fermeture immédiate
    //     userMenuPanel.classList.toggle("show");
    // });

    //  Ouvrir au survol du bouton
    userMenuToggle.addEventListener("mouseenter", () => {
        userMenuPanel.classList.add("show");
    });

    // //  Fermer quand la souris sort du bloc entier (bouton + panel)
    // userMenu.addEventListener("mouseleave", () => {
    //     userMenuPanel.classList.remove("show");
    // });

    //  Fermer quand on clique ailleurs sur la page
    document.addEventListener("click", (e) => {
        if (!userMenu.contains(e.target)) {
            userMenuPanel.classList.remove("show");
        }
    });
}


// Initialise les clics sur les catégories de la page d'accueil
function initHomeCategoryFilters() {
    // Sélectionne tous les éléments qui ont un data-category
    const chips = document.querySelectorAll("[data-category]");

    if (!chips.length) {
        console.warn("Aucune catégorie avec data-category trouvée sur la page d'accueil");
        return;
    }

    chips.forEach(chip => {
        chip.addEventListener("click", () => {
            const categoryName = chip.dataset.category;
            if (!categoryName) return;

            // On va sur la page /annonces
            navigateTo("/annonces");

            //  On remplit le champ de filtre catégorie
            const categoryInput = document.getElementById("category-filter");
            if (categoryInput) {
                categoryInput.value = categoryName;
            }

            //  On applique les filtres (utilise ta fonction existante)
            filterAnnonces();
        });
    });
}


// Fonction pour formater la date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString("fr-FR", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

// Fonction pour formater le prix
function formatPrice(price) {
    return new Intl.NumberFormat("fr-FR", {
        style: "currency",
        currency: "EUR"
    }).format(price);
}

// Fonction pour obtenir le badge de statut
function getStatusBadge(status) {
    const statusMap = {
        en_cours: { text: "En cours", class: "status-en-cours" },
        vendu: { text: "Vendu", class: "status-vendu" },
        archive: { text: "Archivé", class: "status-archive" }
    };
    return statusMap[status] || { text: status, class: "status-default" };
}

// Fonction pour créer une carte d'annonce
function createAnnonceCard(item) {
    const statusBadge = getStatusBadge(item.status);

    const card = document.createElement("div");
    card.className = "annonce-card";
    card.dataset.id = item.id;

    card.innerHTML = `
        <div class="annonce-header">
            <h2 class="annonce-title">${escapeHtml(item.title)}</h2>
            <span class="status-badge ${statusBadge.class}">${statusBadge.text}</span>
        </div>
        
        ${item.description ? `<p class="annonce-description">${escapeHtml(item.description)}</p>` : ""}
        
        <div class="annonce-details">
            <div class="price-section">
                <span class="price-label">Prix actuel:</span>
                <span class="price-current">${formatPrice(item.price_current)}</span>
                ${item.price_initial !== item.price_current ? 
                    `<span class="price-initial">Prix initial: ${formatPrice(item.price_initial)}</span>` : 
                    ""}
            </div>
            
            <div class="info-section">
                ${item.category_name ? `<span class="info-item">📂 ${escapeHtml(item.category_name)}</span>` : ""}
                ${item.location_city ? `<span class="info-item">📍 ${escapeHtml(item.location_city)}</span>` : ""}
                ${item.seller_username ? `<span class="info-item">👤 ${escapeHtml(item.seller_username)}</span>` : ""}
            </div>
            
            <div class="date-section">
                <span class="date-label">Fin de l'enchère:</span>
                <span class="date-value">${formatDate(item.end_date)}</span>
            </div>
             <div class="annonce-actions">
                <button id="btn-buy" class="btn-buy">Acheter maintenant</button>
                <button id="btn-offer" class="btn-offer">Faire une offre</button>
                <button id="btn-message" class="btn-message">💬</button>
            </div>
        </div>
    `;

    return card;
}

// Fonction pour échapper le HTML (sécurité)
function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// Fonction pour charger les annonces
async function loadAnnonces() {
    const loadingEl = document.getElementById("loading");
    const errorEl = document.getElementById("error");
    const containerEl = document.getElementById("annonces-container");

    try {
        loadingEl.style.display = "block";
        errorEl.style.display = "none";
        containerEl.innerHTML = "";

        const response = await fetch(`${API_BASE_URL}/items`);

        if (!response.ok) {
            throw new Error(`Erreur HTTP: ${response.status}`);
        }

        const data = await response.json();

        loadingEl.style.display = "none";

        if (data.success && data.items && data.items.length > 0) {
            allAnnonces = data.items; // Stocker toutes les annonces
            displayAnnonces(allAnnonces);
        } else {
            allAnnonces = [];
            containerEl.innerHTML = '<p class="no-annonces">Aucune annonce disponible pour le moment.</p>';
            updateFilterCount(0);
        }
    } catch (error) {
        console.error("Erreur lors du chargement des annonces:", error);
        loadingEl.style.display = "none";
        errorEl.textContent = `Erreur: ${error.message}`;
        errorEl.style.display = "block";
    }
}

// Fonction pour afficher les annonces
function displayAnnonces(annonces) {
    const containerEl = document.getElementById("annonces-container");
    containerEl.innerHTML = "";

    if (annonces.length === 0) {
        containerEl.innerHTML = '<p class="no-annonces">Aucune annonce ne correspond à vos critères de recherche.</p>';
    } else {
        annonces.forEach(item => {
            const card = createAnnonceCard(item);
            containerEl.appendChild(card);
        });
    }

    updateFilterCount(annonces.length);
}

//afficher les détails d'une annonce
function showAnnonceDetail(annonceId) {
    const detailSection = document.getElementById("annonce-detail");
    const detailContent = document.getElementById("annonce-detail-content");
    const listContainer = document.getElementById("annonces-container");
    const filterSection = document.getElementById("filter");

    const item = allAnnonces.find(a => String(a.id) === String(annonceId));

    if (!item) {
        detailContent.innerHTML = "<p>Annonce introuvable.</p>";
    } else {
        const statusBadge = getStatusBadge(item.status);

        detailContent.innerHTML = `
            <div class="annonce-detail-header">
                <h2 class="annonce-detail-title">${escapeHtml(item.title)}</h2>
                <span class="status-badge ${statusBadge.class}">${statusBadge.text}</span>
            </div>

            ${item.description ? `<p class="annonce-description">${escapeHtml(item.description)}</p>` : ""}

            <div class="annonce-details">
                <div class="price-section">
                    <span class="price-label">Prix actuel :</span>
                    <span class="price-current">${formatPrice(item.price_current)}</span>
                    ${item.price_initial !== item.price_current ?
            `<span class="price-initial">Prix initial : ${formatPrice(item.price_initial)}</span>` :
            ""}
                </div>

                <div class="info-section">
                    ${item.category_name ? `<span class="info-item">📂 ${escapeHtml(item.category_name)}</span>` : ""}
                    ${item.location_city ? `<span class="info-item">📍 ${escapeHtml(item.location_city)}</span>` : ""}
                    ${item.seller_username ? `<span class="info-item">👤 ${escapeHtml(item.seller_username)}</span>` : ""}
                </div>

                <div class="date-section">
                    <span class="date-label">Fin de l'enchère :</span>
                    <span class="date-value">${formatDate(item.end_date)}</span>
                </div>
                
                <div class="annonce-detail-actions">
                
                    <div class="annonce-actions">
                        <button id="btn-buy" class="btn-buy">Acheter maintenant</button>
                        <button id="btn-offer" class="btn-offer">Faire une offre</button>
                        <button id="btn-message" class="btn-message">💬</button>
                    </div>
                </div>
            </div>
        `;
    }
    initAnnonceActionButtons(detailContent, item);


    // On cache la liste, on affiche la page détail
    listContainer.classList.add("hidden");
    detailSection.classList.remove("hidden");
    filterSection.classList.add("hidden");
}
//  Initialise le bouton "Retour aux annonces"
function initBackButton() {
    const backBtn = document.getElementById("back-to-list");
    const detailSection = document.getElementById("annonce-detail");
    const listContainer = document.getElementById("annonces-container");

    if (!backBtn || !detailSection || !listContainer) {
        console.warn("Bouton retour ou sections introuvables");
        return;
    }

    backBtn.addEventListener("click", () => {
        // On masque la page détail
        navigateTo("/annonces");
        detailSection.classList.add("hidden");

        // On ré-affiche la liste des annonces
        listContainer.classList.remove("hidden");
        filterSection.classList.remove("hidden");
    });
}




// Fonction pour mettre à jour le compteur de résultats
function updateFilterCount(count) {
    const filterCountEl = document.getElementById("filter-count");
    const totalCount = allAnnonces.length;

    if (count === totalCount) {
        filterCountEl.textContent = `Affichage de ${count} annonce${count > 1 ? 's' : ''}`;
    } else {
        filterCountEl.textContent = `Affichage de ${count} annonce${count > 1 ? 's' : ''} sur ${totalCount}`;
    }
}

// Fonction pour filtrer les annonces
function filterAnnonces() {
    const searchText = document.getElementById("search-input").value.toLowerCase().trim();
    const statusFilter = document.getElementById("status-filter").value;
    const priceMax = document.getElementById("price-max").value;
    const categoryFilter = document.getElementById("category-filter").value.toLowerCase().trim();
    const cityFilter = document.getElementById("city-filter").value.toLowerCase().trim();

    const filtered = allAnnonces.filter(item => {
        // Filtre par recherche (titre ou description)
        if (searchText) {
            const titleMatch = item.title?.toLowerCase().includes(searchText);
            const descMatch = item.description?.toLowerCase().includes(searchText);
            if (!titleMatch && !descMatch) return false;
        }

        // Filtre par statut
        if (statusFilter && item.status !== statusFilter) {
            return false;
        }

        // Filtre par prix maximum
        if (priceMax && item.price_current > parseFloat(priceMax)) {
            return false;
        }

        // Filtre par catégorie
        if (categoryFilter && !item.category_name?.toLowerCase().includes(categoryFilter)) {
            return false;
        }

        // Filtre par ville
        if (cityFilter && !item.location_city?.toLowerCase().includes(cityFilter)) {
            return false;
        }

        return true;
    });

    displayAnnonces(filtered);
}

// Fonction pour réinitialiser les filtres
function resetFilters() {
    document.getElementById("search-input").value = "";
    document.getElementById("status-filter").value = "";
    document.getElementById("price-max").value = "";
    document.getElementById("category-filter").value = "";
    document.getElementById("city-filter").value = "";
    displayAnnonces(allAnnonces);
}

// Initialisation des événements de filtrage
function initFilters() {
    document.getElementById("search-input").addEventListener("input", filterAnnonces);
    document.getElementById("status-filter").addEventListener("change", filterAnnonces);
    document.getElementById("price-max").addEventListener("input", filterAnnonces);
    document.getElementById("category-filter").addEventListener("input", filterAnnonces);
    document.getElementById("city-filter").addEventListener("input", filterAnnonces);
    document.getElementById("reset-filters").addEventListener("click", resetFilters);
}

//  Initialise le clic sur les cartes d'annonces
function initAnnonceClick() {
    const containerEl = document.getElementById("annonces-container");

    if (!containerEl) {
        console.warn("annonces-container introuvable");
        return;
    }

    containerEl.addEventListener("click", (event) => {
        const card = event.target.closest(".annonce-card");
        if (!card) return;

        const annonceId = card.dataset.id;
        console.log("Annonce cliquée, id =", annonceId);

        // Plus tard ici :
        // - changer l'URL
        navigateTo(`/annonces/${annonceId}`);
        showAnnonceDetail(annonceId);
    });
}


// Change l'URL sans recharger la page
function navigateTo(url) {
    history.pushState({}, "", url);
    router();
}

function initHeroActions() {
    //  Bouton "Découvrir les annonces"
    const heroDiscoverBtn = document.getElementById("hero-discover");
    heroDiscoverBtn?.addEventListener("click", () => {
        navigateTo("/annonces");


    });
}

// Charger les annonces au chargement de la page
document.addEventListener("DOMContentLoaded", () => {
    loadAnnonces();
    initFilters();
    initAnnonceClick();
    initBackButton();
    initAuth();
    initHeroActions();
    initHomeCategoryFilters();
    initUserMenu();
});


//  Gérer le bouton précédent/suivant du navigateur
window.addEventListener("popstate", () => {
    router();
});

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

    // On commence par cacher les blocs "fonctionnels"
    filterSection?.classList.add("hidden");
    listContainer?.classList.add("hidden");
    detailSection?.classList.add("hidden");
    loginPanel?.classList.add("hidden");
    registerPanel?.classList.add("hidden");
    publishPanel?.classList.add("hidden");

    // Par défaut : on affiche la page d'accueil, on cache la page annonces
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

    // 6️⃣ Route "/" => seulement la page d'accueil (homePage déjà visible)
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






