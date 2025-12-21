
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
        // Échapper le nom d'utilisateur pour éviter XSS
        const safeUsername = escapeHtml(authState.user.username);
        userLabel.textContent = `Connecté en tant que ${safeUsername}`;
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

// Ouvre le panneau de création d'enchère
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

// Ferme le panneau de création d'enchère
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
            const msg = data.message || data.error || "Erreur lors de l'inscription.";
            errorEl.textContent = escapeHtml(msg); // Échapper les messages du serveur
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
            const msg = data.message || data.error || "Erreur de connexion.";
            errorEl.textContent = escapeHtml(msg); // Échapper les messages du serveur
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
        alert("Vous devez être connecté pour créer une enchère");
        return;
    }

    const titleInput = document.getElementById("publish-title");
    const descriptionInput = document.getElementById("publish-description");
    const priceInput = document.getElementById("publish-price");
    const categoryInput = document.getElementById("publish-category");
    const cityInput = document.getElementById("publish-city");
    const imageUrlInput = document.getElementById("publish-image-url");
    const endDateInput = document.getElementById("publish-end-date");
    const errorEl = document.getElementById("publish-error");

    const title = titleInput.value.trim();
    const description = descriptionInput.value.trim();
    const price_initial = parseFloat(priceInput.value);
    const location_city = cityInput.value.trim();
    const image_url_raw = imageUrlInput.value.trim();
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

    // Valider l'URL de l'image si fournie
    let image_url = null;
    if (image_url_raw) {
        const urlValidation = validateUrl(image_url_raw);
        if (!urlValidation.valid) {
            errorEl.textContent = `Erreur URL image: ${urlValidation.error}`;
            errorEl.classList.remove("hidden");
            return;
        }
        image_url = urlValidation.url;
    }

    try {
        errorEl.classList.add("hidden");
        errorEl.textContent = "";

        // Créer l'objet de données (les données sont déjà validées)
        const itemData = {
            title: title, // Le serveur nettoiera
            description: description, // Le serveur nettoiera
            price_initial,
            location_city: location_city || null,
            image_url: image_url, // Déjà validé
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
            const msg = data.error || data.message || "Erreur lors de la création de l'enchère.";
            errorEl.textContent = escapeHtml(msg); // Échapper les messages du serveur
            errorEl.classList.remove("hidden");
            return;
        }

        // Enchère créée avec succès
        errorEl.style.color = "green";
        errorEl.textContent = "Enchère créée avec succès ! Redirection...";
        errorEl.classList.remove("hidden");

        // Recharger les enchères et fermer le panneau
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
    const menuMyDiscussionsBtn = document.getElementById("menu-my-discussions");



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

    // Bouton pour créer une enchère
    menuPublishBtn?.addEventListener("click", () => {
        if (!authState.user) {
            alert("Vous devez être connecté pour créer une enchère");
            return;
        }
        navigateTo("/publish");
    });

    // Bouton pour voir mes enchères
    menuMyItemsBtn?.addEventListener("click", () => {
        if (!authState.user) {
            alert("Vous devez être connecté pour voir vos enchères");
            return;
        }
        navigateTo("/mes-annonces");
    });

    // Bouton pour voir mes discussions
    menuMyDiscussionsBtn?.addEventListener("click", () => {
        if (!authState.user) {
            alert("Vous devez être connecté pour voir vos discussions");
            return;
        }
        navigateTo("/mes-messages");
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

    const btnOffer   = rootElement.querySelector(".btn-offer");
    const btnMessage = rootElement.querySelector(".btn-message");

    // Faire une enchère
    btnOffer?.addEventListener("click", () => {
        runProtectedAction(() => {
            openOfferModal(annonce);
        });
    });

    // Contacter le vendeur
    btnMessage?.addEventListener("click", () => {
        runProtectedAction(() => {
            openChatModal(annonce);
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


// Fonction pour calculer le nombre de jours restants
function getDaysRemaining(endDateString) {
    const endDate = new Date(endDateString);
    const now = new Date();
    const diffTime = endDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
        return { days: 0, expired: true };
    }
    if (diffDays === 0) {
        const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
        if (diffHours <= 0) {
            return { days: 0, expired: true };
        }
        return { days: 0, hours: diffHours, today: true };
    }
    return { days: diffDays, expired: false };
}

// Fonction pour formater la date avec le nombre de jours restants
function formatDateWithRemaining(dateString) {
    const date = new Date(dateString);
    const remaining = getDaysRemaining(dateString);
    
    const formattedDate = date.toLocaleDateString("fr-FR", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
    
    let remainingText = "";
    if (remaining.expired) {
        remainingText = '<span class="date-remaining expired">⚠️ Enchère terminée</span>';
    } else if (remaining.today) {
        remainingText = `<span class="date-remaining urgent">⏰ Il reste ${remaining.hours} heure${remaining.hours > 1 ? 's' : ''}</span>`;
    } else if (remaining.days === 1) {
        remainingText = '<span class="date-remaining urgent">⏰ Il reste 1 jour</span>';
    } else if (remaining.days <= 3) {
        remainingText = `<span class="date-remaining warning">⏳ Il reste ${remaining.days} jours</span>`;
    } else {
        remainingText = `<span class="date-remaining normal">📅 Il reste ${remaining.days} jours</span>`;
    }
    
    return {
        date: formattedDate,
        remaining: remainingText,
        remainingData: remaining
    };
}

// Fonction pour formater la date (conservée pour compatibilité)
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

// Fonction pour créer une carte d'enchère
function createAnnonceCard(item, isMyItems = false) {
    const statusBadge = getStatusBadge(item.status);

    const card = document.createElement("div");
    card.className = "annonce-card";
    card.dataset.id = item.id;

    const sanitizedImageUrl = item.image_url ? sanitizeUrl(item.image_url) : '';
    card.innerHTML = `
        ${sanitizedImageUrl ? `
            <div class="annonce-image-container">
                <img src="${sanitizedImageUrl}" alt="${escapeHtml(item.title)}" class="annonce-image" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'400\\' height=\\'300\\'%3E%3Crect fill=\\'%23e5e7eb\\' width=\\'400\\' height=\\'300\\'/%3E%3Ctext fill=\\'%239ca3af\\' font-family=\\'sans-serif\\' font-size=\\'20\\' x=\\'50%25\\' y=\\'50%25\\' text-anchor=\\'middle\\' dominant-baseline=\\'middle\\'%3EAucune image%3C/text%3E%3C/svg%3E';" />
            </div>
        ` : ''}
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
                ${!isMyItems && item.seller_username ? `<span class="info-item">👤 ${escapeHtml(item.seller_username)}</span>` : ""}
            </div>
            
            <div class="date-section">
                <span class="date-label">Fin de l'enchère:</span>
                ${(() => {
                    const dateInfo = formatDateWithRemaining(item.end_date);
                    return `
                        <div class="date-value-container">
                            <span class="date-value">${dateInfo.date}</span>
                            ${dateInfo.remaining}
                        </div>
                    `;
                })()}
            </div>
            ${!isMyItems ? `
                <div class="annonce-actions">
                    <button id="btn-offer" class="btn-offer">Faire une enchère</button>
                    <button id="btn-message" class="btn-message">💬</button>
                </div>
            ` : `
                <div id="offers-list-container-${item.id}" class="offers-list-container-my-items"></div>
            `}
        </div>
    `;

    return card;
}

// Fonction pour échapper le HTML (sécurité XSS)
function escapeHtml(text) {
    if (text == null || text === undefined) {
        return '';
    }
    const div = document.createElement("div");
    div.textContent = String(text);
    return div.innerHTML;
}

// Fonction pour valider et nettoyer une URL (protection XSS)
function sanitizeUrl(url) {
    if (!url || typeof url !== 'string') {
        return '';
    }
    
    // Supprimer les espaces et caractères de contrôle
    url = url.trim();
    
    // Vérifier que l'URL ne commence pas par des protocoles dangereux
    const dangerousProtocols = ['javascript:', 'data:', 'vbscript:', 'file:', 'about:'];
    const lowerUrl = url.toLowerCase();
    
    for (const protocol of dangerousProtocols) {
        if (lowerUrl.startsWith(protocol)) {
            console.warn(`⚠️ URL dangereuse bloquée: ${url}`);
            return '';
        }
    }
    
    // Vérifier que l'URL commence par http:// ou https://
    if (!lowerUrl.startsWith('http://') && !lowerUrl.startsWith('https://')) {
        // Si ce n'est pas une URL complète, retourner vide pour sécurité
        return '';
    }
    
    // Échapper les caractères spéciaux dans l'URL pour l'attribut HTML
    return escapeHtml(url);
}

// Fonction pour valider une URL avant l'envoi au serveur
function validateUrl(url) {
    if (!url || typeof url !== 'string') {
        return { valid: false, error: 'URL vide' };
    }
    
    url = url.trim();
    
    if (url === '') {
        return { valid: true, url: null }; // URL optionnelle
    }
    
    // Vérifier les protocoles dangereux
    const dangerousProtocols = ['javascript:', 'data:', 'vbscript:', 'file:', 'about:'];
    const lowerUrl = url.toLowerCase();
    
    for (const protocol of dangerousProtocols) {
        if (lowerUrl.startsWith(protocol)) {
            return { valid: false, error: `Protocole non autorisé: ${protocol}` };
        }
    }
    
    // Vérifier que l'URL commence par http:// ou https://
    if (!lowerUrl.startsWith('http://') && !lowerUrl.startsWith('https://')) {
        return { valid: false, error: 'L\'URL doit commencer par http:// ou https://' };
    }
    
    // Valider le format de l'URL avec une regex simple
    try {
        const urlObj = new URL(url);
        // Vérifier que le hostname n'est pas vide
        if (!urlObj.hostname) {
            return { valid: false, error: 'URL invalide' };
        }
        return { valid: true, url: url };
    } catch (e) {
        return { valid: false, error: 'Format d\'URL invalide' };
    }
}

// Fonction pour charger les enchères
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
            containerEl.innerHTML = '<p class="no-annonces">Aucune enchère disponible pour le moment.</p>';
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
function displayAnnonces(annonces, containerEl = null, isMyItems = false) {
    if (!containerEl) {
        containerEl = document.getElementById("annonces-container");
    }
    containerEl.innerHTML = "";

    if (annonces.length === 0) {
        containerEl.innerHTML = '<p class="no-annonces">Aucune enchère ne correspond à vos critères de recherche.</p>';
    } else {
        annonces.forEach(async (item) => {
            const card = createAnnonceCard(item, isMyItems);
            containerEl.appendChild(card);
            
            if (isMyItems) {
                // Sur la page "Mes annonces", charger les enchères reçues
                await loadOffersForMyItem(item.id);
            } else {
                // Initialiser les boutons d'action pour chaque carte
                initAnnonceActionButtons(card, item);
            }
        });
    }

    // Mettre à jour le compteur seulement si on est sur la page principale
    if (!containerEl || containerEl.id === "annonces-container") {
        updateFilterCount(annonces.length);
    }
}

// Afficher les détails d'une enchère
function showAnnonceDetail(annonceId) {
    const detailSection = document.getElementById("annonce-detail");
    const detailContent = document.getElementById("annonce-detail-content");
    const listContainer = document.getElementById("annonces-container");
    const filterSection = document.getElementById("filter");

    const item = allAnnonces.find(a => String(a.id) === String(annonceId));

    if (!item) {
        detailContent.innerHTML = "<p>Enchère introuvable.</p>";
    } else {
        const statusBadge = getStatusBadge(item.status);

        const sanitizedImageUrl = item.image_url ? sanitizeUrl(item.image_url) : '';
        detailContent.innerHTML = `
            ${sanitizedImageUrl ? `
                <div class="annonce-detail-image-container">
                    <img src="${sanitizedImageUrl}" alt="${escapeHtml(item.title)}" class="annonce-detail-image" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'800\\' height=\\'600\\'%3E%3Crect fill=\\'%23e5e7eb\\' width=\\'800\\' height=\\'600\\'/%3E%3Ctext fill=\\'%239ca3af\\' font-family=\\'sans-serif\\' font-size=\\'24\\' x=\\'50%25\\' y=\\'50%25\\' text-anchor=\\'middle\\' dominant-baseline=\\'middle\\'%3EAucune image%3C/text%3E%3C/svg%3E';" />
                </div>
            ` : ''}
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
                    ${(() => {
                        const dateInfo = formatDateWithRemaining(item.end_date);
                        return `
                            <div class="date-value-container">
                                <span class="date-value">${dateInfo.date}</span>
                                ${dateInfo.remaining}
                            </div>
                        `;
                    })()}
                </div>
                
                <div class="annonce-detail-actions">
                    <div class="annonce-actions">
                        <button id="btn-offer" class="btn-offer">Faire une enchère</button>
                        <button id="btn-message" class="btn-message">💬</button>
                    </div>
                </div>
                
                <div id="offers-list-container" class="offers-list-container"></div>
            </div>
        `;
    }
    initAnnonceActionButtons(detailContent, item);
    
    // Charger les enchères existantes
    loadOffersForItem(annonceId);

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

        // On ré-affiche la liste des enchères
        listContainer.classList.remove("hidden");
        filterSection.classList.remove("hidden");
    });
}




// Fonction pour mettre à jour le compteur de résultats
function updateFilterCount(count) {
    const filterCountEl = document.getElementById("filter-count");
    const totalCount = allAnnonces.length;

    if (count === totalCount) {
        filterCountEl.textContent = `Affichage de ${count} enchère${count > 1 ? 's' : ''}`;
    } else {
        filterCountEl.textContent = `Affichage de ${count} enchère${count > 1 ? 's' : ''} sur ${totalCount}`;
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

//  Initialise le clic sur les cartes d'enchères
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
        console.log("Enchère cliquée, id =", annonceId);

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
    //  Bouton "Découvrir les enchères"
    const heroDiscoverBtn = document.getElementById("hero-discover");
    heroDiscoverBtn?.addEventListener("click", () => {
        navigateTo("/annonces");
    });

    //  Bouton "Créer une enchère"
    const heroSellBtn = document.getElementById("hero-sell");
    heroSellBtn?.addEventListener("click", () => {
        // Vérifier si l'utilisateur est connecté
        if (!authState.user) {
            // Si non connecté, rediriger vers la page de connexion
            navigateTo("/login");
        } else {
            // Si connecté, ouvrir le formulaire de création d'enchère
            navigateTo("/publish");
        }
    });

    //  Bouton "Enchérissez maintenant" dans la bande promo
    const homePromoBtn = document.getElementById("home-promo-btn");
    homePromoBtn?.addEventListener("click", () => {
        navigateTo("/annonces");
    });
}

// Variable pour suivre l'état de traitement d'une enchère (gestion de concurrence)
let isSubmittingOffer = false;
let currentOfferItemId = null;

// Ouvrir le modal d'enchère
function openOfferModal(item) {
    const offerModal = document.getElementById("offer-modal");
    const offerForm = document.getElementById("offer-form");
    const offerAmount = document.getElementById("offer-amount");
    const offerMinPrice = document.getElementById("offer-min-price");
    const offerError = document.getElementById("offer-error");
    
    if (!offerModal || !offerForm) return;
    
    currentOfferItemId = item.id;
    
    // Réinitialiser le formulaire
    offerForm.reset();
    offerError.textContent = "";
    offerError.classList.add("hidden");
    
    // Afficher le prix minimum
    const minPrice = item.price_current || item.price_initial;
    offerMinPrice.textContent = `Prix minimum : ${formatPrice(minPrice)}`;
    offerAmount.min = minPrice + 0.01;
    offerAmount.value = "";
    
    // Afficher le modal
    offerModal.classList.remove("hidden");
}

// Fermer le modal d'enchère
function closeOfferModal() {
    const offerModal = document.getElementById("offer-modal");
    const offerForm = document.getElementById("offer-form");
    const submitButton = offerForm?.querySelector('button[type="submit"]');
    
    if (offerModal) {
        offerModal.classList.add("hidden");
        currentOfferItemId = null;
        isSubmittingOffer = false;
        
        // Réactiver le bouton si nécessaire
        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = "Soumettre l'offre";
        }
    }
}

// Gérer la soumission d'une enchère
async function handleOfferSubmit(event) {
    event.preventDefault();
    
    // Vérifier qu'une enchère n'est pas déjà en cours de traitement
    if (isSubmittingOffer) {
        return;
    }
    
    if (!authState.user || !authState.accessToken) {
        alert("Vous devez être connecté pour faire une enchère");
        return;
    }
    
    const offerAmount = document.getElementById("offer-amount");
    const offerError = document.getElementById("offer-error");
    const submitButton = event.target.querySelector('button[type="submit"]');
    
    const amount = parseFloat(offerAmount.value);
    
    if (!amount || amount <= 0) {
        offerError.textContent = "Veuillez entrer un montant valide";
        offerError.classList.remove("hidden");
        return;
    }
    
    // Trouver l'item actuel pour vérifier le prix minimum
    const item = allAnnonces.find(a => String(a.id) === String(currentOfferItemId));
    if (!item) {
        offerError.textContent = "Enchère introuvable";
        offerError.classList.remove("hidden");
        return;
    }
    
    const minPrice = item.price_current || item.price_initial;
    if (amount <= minPrice) {
        offerError.textContent = `L'enchère doit être supérieure au prix actuel (${formatPrice(minPrice)})`;
        offerError.classList.remove("hidden");
        return;
    }
    
    // Désactiver le bouton et marquer comme en traitement (gestion de concurrence)
    isSubmittingOffer = true;
    submitButton.disabled = true;
    submitButton.textContent = "Traitement...";
    offerError.classList.add("hidden");
    
    try {
        const response = await fetch(`${API_BASE_URL}/offers`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${authState.accessToken}`
            },
            body: JSON.stringify({
                item_id: currentOfferItemId,
                amount: amount
            })
        });
        
        const data = await response.json();
        
        if (!response.ok || !data.success) {
            const errorMsg = data.error || data.message || "Erreur lors de la création de l'enchère";
            offerError.textContent = escapeHtml(errorMsg); // Échapper les messages du serveur
            offerError.classList.remove("hidden");
            isSubmittingOffer = false;
            submitButton.disabled = false;
            submitButton.textContent = "Soumettre l'offre";
            return;
        }
        
        // Enchère créée avec succès
        offerError.style.color = "green";
        offerError.textContent = data.warning ? data.message : "Enchère créée avec succès !";
        offerError.classList.remove("hidden");
        
        // Recharger les annonces pour mettre à jour le prix actuel
        await loadAnnonces();
        
        // Recharger les enchères pour cet item
        await loadOffersForItem(currentOfferItemId);
        
        // Mettre à jour l'affichage du prix dans la page détail
        const item = allAnnonces.find(a => String(a.id) === String(currentOfferItemId));
        if (item) {
            const priceCurrentEl = document.querySelector(".price-current");
            if (priceCurrentEl) {
                priceCurrentEl.textContent = formatPrice(item.price_current);
            }
        }
        
        // Fermer le modal après un délai
        setTimeout(() => {
            closeOfferModal();
            offerError.style.color = "";
        }, 2000);
        
    } catch (error) {
        console.error("Erreur lors de la création de l'enchère:", error);
        offerError.textContent = "Erreur réseau ou serveur";
        offerError.classList.remove("hidden");
        isSubmittingOffer = false;
        submitButton.disabled = false;
        submitButton.textContent = "Soumettre l'offre";
    }
}

// Charger les enchères pour un item (page de détail)
async function loadOffersForItem(itemId) {
    const offersContainer = document.getElementById("offers-list-container");
    if (!offersContainer) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/offers/item/${itemId}`);
        
        if (!response.ok) {
            console.error("Erreur lors du chargement des enchères");
            return;
        }
        
        const data = await response.json();
        
        if (data.success && data.offers && data.offers.length > 0) {
            offersContainer.innerHTML = `
                <div class="offers-list">
                    <h3>Enchères (${data.count})</h3>
                    <div class="offers-container">
                        ${data.offers.map(offer => `
                            <div class="offer-item">
                                <div class="offer-header">
                                    <span class="offer-amount">${formatPrice(offer.amount)}</span>
                                    <span class="offer-status ${offer.status}">${offer.status === 'pending' ? 'En attente' : offer.status === 'accepted' ? 'Acceptée' : 'Rejetée'}</span>
                                </div>
                                <div class="offer-info">
                                    <span class="offer-buyer">👤 ${escapeHtml(offer.buyer_username || 'Anonyme')}</span>
                                    <span class="offer-date">${formatDate(offer.created_at)}</span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        } else {
            offersContainer.innerHTML = `
                <div class="offers-list">
                    <h3>Enchères</h3>
                    <p class="no-offers">Aucune enchère pour le moment</p>
                </div>
            `;
        }
    } catch (error) {
        console.error("Erreur lors du chargement des enchères:", error);
        offersContainer.innerHTML = `
            <div class="offers-list">
                <h3>Enchères</h3>
                <p class="no-offers">Erreur lors du chargement des enchères</p>
            </div>
        `;
    }
}

// Charger les enchères pour un item sur la page "Mes annonces"
async function loadOffersForMyItem(itemId) {
    const offersContainer = document.getElementById(`offers-list-container-${itemId}`);
    if (!offersContainer) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/offers/item/${itemId}`);
        
        if (!response.ok) {
            console.error("Erreur lors du chargement des enchères");
            offersContainer.innerHTML = '<p class="no-offers">Erreur lors du chargement</p>';
            return;
        }
        
        const data = await response.json();
        
        if (data.success && data.offers && data.offers.length > 0) {
            offersContainer.innerHTML = `
                <div class="offers-list-my-items">
                    <h4>Enchères reçues (${data.count})</h4>
                    <div class="offers-container">
                        ${data.offers.map(offer => `
                            <div class="offer-item">
                                <div class="offer-header">
                                    <span class="offer-amount">${formatPrice(offer.amount)}</span>
                                    <span class="offer-status ${offer.status}">${offer.status === 'pending' ? 'En attente' : offer.status === 'accepted' ? 'Acceptée' : 'Rejetée'}</span>
                                </div>
                                <div class="offer-info">
                                    <span class="offer-buyer">👤 ${escapeHtml(offer.buyer_username || 'Anonyme')}</span>
                                    <span class="offer-date">${formatDate(offer.created_at)}</span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        } else {
            offersContainer.innerHTML = `
                <div class="offers-list-my-items">
                    <h4>Enchères reçues</h4>
                    <p class="no-offers">Aucune enchère pour le moment</p>
                </div>
            `;
        }
    } catch (error) {
        console.error("Erreur lors du chargement des enchères:", error);
        offersContainer.innerHTML = `
            <div class="offers-list-my-items">
                <h4>Enchères reçues</h4>
                <p class="no-offers">Erreur lors du chargement</p>
            </div>
        `;
    }
}

// Initialiser les événements du modal d'enchère
function initOfferModal() {
    const offerForm = document.getElementById("offer-form");
    const offerCancel = document.getElementById("offer-cancel");
    
    offerForm?.addEventListener("submit", handleOfferSubmit);
    offerCancel?.addEventListener("click", closeOfferModal);
    
    // Fermer le modal en cliquant en dehors
    const offerModal = document.getElementById("offer-modal");
    offerModal?.addEventListener("click", (e) => {
        if (e.target === offerModal) {
            closeOfferModal();
        }
    });
}

// Variables pour le chat
let currentChatItemId = null;
let currentChatRecipientId = null;
let currentChatSellerId = null;
let currentChatIsSeller = false;

// Ouvrir le modal de chat
async function openChatModal(item) {
    const chatModal = document.getElementById("chat-modal");
    const chatItemInfo = document.getElementById("chat-item-info");
    const chatMessagesContainer = document.getElementById("chat-messages-container");
    const chatForm = document.getElementById("chat-form");
    const chatError = document.getElementById("chat-error");
    
    if (!chatModal || !chatForm) return;
    
    if (!authState.user || !authState.accessToken) {
        alert("Vous devez être connecté pour utiliser le chat");
        return;
    }
    
    currentChatItemId = item.id;
    
    // Réinitialiser le formulaire
    chatForm.reset();
    chatError.textContent = "";
    chatError.classList.add("hidden");
    
    // Charger le seller_id si nécessaire
    let sellerId = item.seller_id;
    let sellerUsername = item.seller_username;
    
    if (!sellerId) {
        try {
            const response = await fetch(`${API_BASE_URL}/messages/item/${item.id}/seller`);
            const data = await response.json();
            
            if (data.success && data.seller) {
                sellerId = data.seller.id;
                sellerUsername = data.seller.username;
            } else {
                console.error("Erreur: seller non trouvé", data);
                chatError.textContent = "Erreur: impossible de récupérer les informations du vendeur";
                chatError.classList.remove("hidden");
            }
        } catch (error) {
            console.error("Erreur lors de la récupération du vendeur:", error);
            chatError.textContent = "Erreur lors de la récupération des informations du vendeur";
            chatError.classList.remove("hidden");
        }
    }
    
    // Vérifier si l'utilisateur actuel est le vendeur
    const isSeller = String(authState.user.id) === String(sellerId);
    
    // Afficher les informations de l'enchère
    chatItemInfo.innerHTML = `
        <div class="chat-item-title">${escapeHtml(item.title)}</div>
        <div class="chat-item-seller">
            👤 Vendeur: ${escapeHtml(sellerUsername || 'Inconnu')}
            ${isSeller ? ' (Vous)' : ''}
        </div>
        ${!isSeller ? `<div class="chat-item-buyer">🛒 Vous êtes l'acheteur</div>` : ''}
    `;
    
    // Afficher le modal
    chatModal.classList.remove("hidden");
    
    // Stocker les informations pour le chat
    currentChatSellerId = sellerId;
    currentChatIsSeller = isSeller;
    
    // Charger les messages existants - cela déterminera automatiquement le recipient_id
    await loadChatMessages(item.id, sellerId, isSeller);
}

// Fermer le modal de chat
function closeChatModal() {
    const chatModal = document.getElementById("chat-modal");
    if (chatModal) {
        chatModal.classList.add("hidden");
        currentChatItemId = null;
        currentChatRecipientId = null;
        currentChatSellerId = null;
        currentChatIsSeller = false;
    }
}

// Charger les messages pour un item
async function loadChatMessages(itemId, sellerId, isSeller) {
    const chatMessagesContainer = document.getElementById("chat-messages-container");
    if (!chatMessagesContainer) return;
    
    if (!authState.user || !authState.accessToken) {
        chatMessagesContainer.innerHTML = '<p class="chat-error">Vous devez être connecté pour voir les messages</p>';
        return;
    }
    
    try {
        chatMessagesContainer.innerHTML = '<div class="chat-loading">Chargement des messages...</div>';
        
        const response = await fetch(`${API_BASE_URL}/messages/item/${itemId}`, {
            headers: {
                "Authorization": `Bearer ${authState.accessToken}`
            }
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            const errorMsg = data.error || data.message || `Erreur HTTP: ${response.status}`;
            throw new Error(errorMsg);
        }
        
        // Déterminer le recipient_id en fonction du rôle et des messages existants
        const chatForm = document.getElementById("chat-form");
        const messageInput = document.getElementById("chat-message-input");
        
        if (isSeller) {
            // Si c'est le vendeur, trouver le dernier acheteur qui a envoyé un message
            if (data.success && data.messages && data.messages.length > 0) {
                // Trouver le dernier message où l'expéditeur n'est pas le vendeur (pour répondre au dernier message)
                const buyerMessages = data.messages.filter(msg => String(msg.sender_id) !== String(sellerId));
                if (buyerMessages.length > 0) {
                    // Prendre le dernier message de l'acheteur
                    const lastBuyerMessage = buyerMessages[buyerMessages.length - 1];
                    currentChatRecipientId = lastBuyerMessage.sender_id;
                    // Activer le formulaire
                    if (chatForm) chatForm.style.display = '';
                    if (messageInput) messageInput.disabled = false;
                }
            } else {
                // Aucun message, le vendeur ne peut pas initier la conversation
                currentChatRecipientId = null;
                // Désactiver le formulaire
                if (chatForm) chatForm.style.display = 'none';
            }
        } else {
            // Si c'est un acheteur, le destinataire est toujours le vendeur
            currentChatRecipientId = sellerId;
            // Activer le formulaire
            if (chatForm) chatForm.style.display = '';
            if (messageInput) messageInput.disabled = false;
        }
        
        if (data.success && data.messages && data.messages.length > 0) {
            chatMessagesContainer.innerHTML = data.messages.map(msg => {
                // Comparaison stricte avec conversion pour éviter les problèmes de type
                const isOwnMessage = String(msg.sender_id) === String(authState.user.id);
                const isSenderSeller = String(msg.sender_id) === String(sellerId);
                const messageClass = isOwnMessage ? 'chat-message own' : 'chat-message';
                
                // Déterminer le nom à afficher avec le rôle
                let senderName;
                if (isOwnMessage) {
                    senderName = `Vous (${isSeller ? 'Vendeur' : 'Acheteur'})`;
                } else {
                    const senderRole = isSenderSeller ? 'Vendeur' : 'Acheteur';
                    senderName = `${escapeHtml(msg.sender_username || 'Anonyme')} (${senderRole})`;
                }
                
                const date = new Date(msg.created_at).toLocaleString('fr-FR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                });
                
                return `
                    <div class="${messageClass}">
                        <div class="chat-message-header">
                            <span class="chat-message-sender">${senderName}</span>
                            <span class="chat-message-date">${date}</span>
                        </div>
                        <div class="chat-message-content">${escapeHtml(msg.message)}</div>
                    </div>
                `;
            }).join('');
            
            // Scroll vers le bas
            setTimeout(() => {
                chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
            }, 100);
        } else {
            if (isSeller) {
                chatMessagesContainer.innerHTML = '<p class="chat-no-messages">Aucun message pour le moment. Attendez qu\'un acheteur vous contacte.</p>';
                // Désactiver le formulaire pour le vendeur s'il n'y a pas de messages
                const chatForm = document.getElementById("chat-form");
                if (chatForm) chatForm.style.display = 'none';
                currentChatRecipientId = null;
            } else {
                chatMessagesContainer.innerHTML = '<p class="chat-no-messages">Aucun message pour le moment. Commencez la conversation !</p>';
            }
        }
    } catch (error) {
        console.error("Erreur lors du chargement des messages:", error);
        const errorMsg = error.message || "Erreur lors du chargement des messages";
        chatMessagesContainer.innerHTML = `<p class="chat-error">${escapeHtml(errorMsg)}</p>`;
    }
}

// Gérer l'envoi d'un message
async function handleChatSubmit(event) {
    event.preventDefault();
    
    if (!authState.user || !authState.accessToken) {
        alert("Vous devez être connecté pour envoyer un message");
        return;
    }
    
    if (!currentChatItemId || !currentChatRecipientId) {
        alert("Erreur: informations de chat manquantes");
        return;
    }
    
    const messageInput = document.getElementById("chat-message-input");
    const chatError = document.getElementById("chat-error");
    const submitButton = event.target.querySelector('button[type="submit"]');
    
    const message = messageInput.value.trim();
    
    if (!message) {
        chatError.textContent = "Veuillez entrer un message";
        chatError.classList.remove("hidden");
        return;
    }
    
    // Désactiver le bouton pendant l'envoi
    submitButton.disabled = true;
    submitButton.textContent = "Envoi...";
    chatError.classList.add("hidden");
    
    try {
        const response = await fetch(`${API_BASE_URL}/messages`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${authState.accessToken}`
            },
            body: JSON.stringify({
                item_id: currentChatItemId,
                recipient_id: currentChatRecipientId,
                message: message
            })
        });
        
        const data = await response.json();
        
        if (!response.ok || !data.success) {
            const errorMsg = data.error || data.message || "Erreur lors de l'envoi du message";
            chatError.textContent = escapeHtml(errorMsg);
            chatError.classList.remove("hidden");
            submitButton.disabled = false;
            submitButton.textContent = "Envoyer";
            return;
        }
        
        // Message envoyé avec succès
        messageInput.value = "";
        chatError.classList.add("hidden");
        
        // Recharger les messages (recalculera le recipient_id si nécessaire)
        await loadChatMessages(currentChatItemId, currentChatSellerId, currentChatIsSeller);
        
        // Réactiver le bouton
        submitButton.disabled = false;
        submitButton.textContent = "Envoyer";
        
    } catch (error) {
        console.error("Erreur lors de l'envoi du message:", error);
        const errorMsg = error.message || "Erreur réseau ou serveur";
        chatError.textContent = escapeHtml(errorMsg);
        chatError.classList.remove("hidden");
        submitButton.disabled = false;
        submitButton.textContent = "Envoyer";
    }
}

// Initialiser les événements du modal de chat
function initChatModal() {
    const chatForm = document.getElementById("chat-form");
    const chatClose = document.getElementById("chat-close");
    
    chatForm?.addEventListener("submit", handleChatSubmit);
    chatClose?.addEventListener("click", closeChatModal);
    
    // Fermer le modal en cliquant en dehors
    const chatModal = document.getElementById("chat-modal");
    chatModal?.addEventListener("click", (e) => {
        if (e.target === chatModal) {
            closeChatModal();
        }
    });
}

// Charger les annonces de l'utilisateur
async function loadMyAnnonces() {
    const loadingEl = document.getElementById("mes-annonces-loading");
    const errorEl = document.getElementById("mes-annonces-error");
    const containerEl = document.getElementById("mes-annonces-container");

    if (!authState.user || !authState.accessToken) {
        errorEl.textContent = "Vous devez être connecté pour voir vos annonces";
        errorEl.style.display = "block";
        loadingEl.style.display = "none";
        return;
    }

    try {
        loadingEl.style.display = "block";
        errorEl.style.display = "none";
        containerEl.innerHTML = "";

        const response = await fetch(`${API_BASE_URL}/items/my`, {
            headers: {
                "Authorization": `Bearer ${authState.accessToken}`
            }
        });

        if (!response.ok) {
            throw new Error(`Erreur HTTP: ${response.status}`);
        }

        const data = await response.json();

        loadingEl.style.display = "none";

        if (data.success && data.items && data.items.length > 0) {
            displayAnnonces(data.items, containerEl, true); // true = isMyItems
        } else {
            containerEl.innerHTML = '<p class="no-annonces">Vous n\'avez pas encore créé d\'enchère.</p>';
        }
    } catch (error) {
        console.error("Erreur lors du chargement de vos annonces:", error);
        loadingEl.style.display = "none";
        errorEl.textContent = `Erreur: ${error.message}`;
        errorEl.style.display = "block";
    }
}

// Initialiser le bouton retour de la page mes annonces
function initBackFromMesAnnonces() {
    const backBtn = document.getElementById("back-from-mes-annonces");
    if (backBtn) {
        backBtn.addEventListener("click", () => {
            navigateTo("/");
        });
    }
}

// Charger toutes les discussions (acheteur + vendeur)
async function loadReceivedMessages() {
    const loadingEl = document.getElementById("mes-messages-loading");
    const errorEl = document.getElementById("mes-messages-error");
    const containerEl = document.getElementById("mes-messages-container");

    if (!authState.user || !authState.accessToken) {
        if (errorEl) {
            errorEl.textContent = "Vous devez être connecté pour voir vos discussions";
            errorEl.style.display = "block";
        }
        if (loadingEl) loadingEl.style.display = "none";
        return;
    }

    try {
        if (loadingEl) loadingEl.style.display = "block";
        if (errorEl) errorEl.style.display = "none";
        if (containerEl) containerEl.innerHTML = "";

        const response = await fetch(`${API_BASE_URL}/messages/all`, {
            headers: {
                "Authorization": `Bearer ${authState.accessToken}`
            }
        });

        if (!response.ok) {
            throw new Error(`Erreur HTTP: ${response.status}`);
        }

        const data = await response.json();

        if (loadingEl) loadingEl.style.display = "none";

        if (data.success && data.conversations && data.conversations.length > 0) {
            displayReceivedMessages(data.conversations, containerEl);
        } else {
            if (containerEl) {
                containerEl.innerHTML = '<p class="no-annonces">Vous n\'avez pas encore de discussions.</p>';
            }
        }
    } catch (error) {
        console.error("Erreur lors du chargement des discussions:", error);
        if (loadingEl) loadingEl.style.display = "none";
        if (errorEl) {
            errorEl.textContent = `Erreur: ${error.message}`;
            errorEl.style.display = "block";
        }
    }
}

// Afficher toutes les discussions (acheteur + vendeur)
function displayReceivedMessages(conversations, containerEl) {
    if (!containerEl) return;
    
    containerEl.innerHTML = conversations.map(conv => {
        const sanitizedImageUrl = conv.item_image_url ? sanitizeUrl(conv.item_image_url) : '';
        const lastMessage = conv.messages && conv.messages.length > 0 
            ? conv.messages[conv.messages.length - 1] 
            : null;
        const lastMessageDate = lastMessage 
            ? new Date(conv.last_message_date).toLocaleString('fr-FR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            })
            : '';
        const roleLabel = conv.is_seller ? 'Vendeur' : 'Acheteur';
        
        return `
            <div class="message-conversation-card" data-item-id="${conv.item_id}">
                ${sanitizedImageUrl ? `
                    <img src="${sanitizedImageUrl}" alt="${escapeHtml(conv.item_title)}" class="message-item-image" 
                         onerror="this.src='data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'80\\' height=\\'80\\'%3E%3Crect fill=\\'%23e5e7eb\\' width=\\'80\\' height=\\'80\\'/%3E%3Ctext fill=\\'%239ca3af\\' font-family=\\'sans-serif\\' font-size=\\'12\\' x=\\'50%25\\' y=\\'50%25\\' text-anchor=\\'middle\\' dominant-baseline=\\'middle\\'%3EAucune image%3C/text%3E%3C/svg%3E';" />
                ` : `
                    <div class="message-item-image" style="display: flex; align-items: center; justify-content: center; background: #f3f4f6; color: #9ca3af; font-size: 0.8rem;">Aucune image</div>
                `}
                <div class="message-conversation-content">
                    <div class="message-conversation-header">
                        <div>
                            <div class="message-item-title">${escapeHtml(conv.item_title)}</div>
                            <div class="message-meta">
                                <span>${conv.is_seller ? '👤' : '🛒'} ${roleLabel}</span>
                                <span>💬 ${escapeHtml(conv.other_user_username || 'Anonyme')}</span>
                            </div>
                        </div>
                        ${lastMessageDate ? `<span class="message-date">${lastMessageDate}</span>` : ''}
                    </div>
                    ${lastMessage ? `
                        <div class="message-preview">
                            <strong>${escapeHtml(String(lastMessage.sender_id) === String(authState.user.id) ? 'Vous' : (lastMessage.sender_username || 'Anonyme'))}:</strong> ${escapeHtml(lastMessage.message)}
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');

    // Ajouter les event listeners pour ouvrir le chat
    containerEl.querySelectorAll('.message-conversation-card').forEach(card => {
        card.addEventListener('click', () => {
            const itemId = card.dataset.itemId;
            // Trouver l'item dans les annonces ou le charger
            const item = allAnnonces.find(a => a.id === parseInt(itemId));
            if (item) {
                openChatModal(item);
            } else {
                // Charger l'item depuis l'API si pas trouvé
                fetch(`${API_BASE_URL}/items/${itemId}`)
                    .then(res => res.json())
                    .then(data => {
                        if (data.success && data.item) {
                            openChatModal(data.item);
                        }
                    })
                    .catch(err => {
                        console.error("Erreur lors du chargement de l'item:", err);
                        alert("Erreur lors du chargement de l'enchère");
                    });
            }
        });
    });
}

// Initialiser les événements de la page des messages
function initMessagesPage() {
    const viewMessagesBtn = document.getElementById("view-messages-btn");
    const backFromMessagesBtn = document.getElementById("back-from-mes-messages");
    
    if (viewMessagesBtn) {
        viewMessagesBtn.addEventListener("click", () => {
            navigateTo("/mes-messages");
        });
    }
    
    if (backFromMessagesBtn) {
        backFromMessagesBtn.addEventListener("click", () => {
            navigateTo("/mes-annonces");
        });
    }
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
    initOfferModal();
    initChatModal();
    initBackFromMesAnnonces();
    initMessagesPage();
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






