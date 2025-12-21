// Gestion de l'authentification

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
    const registerbtn = document.getElementById("register-button");
    const userMenu = document.getElementById("user-menu");

    if (!userLabel || !loginBtn || !logoutBtn || !registerbtn || !userMenu) return;

    if (authState.user) {
        // Échapper le nom d'utilisateur pour éviter XSS
        const safeUsername = escapeHtml(authState.user.username);
        userLabel.textContent = `Connecté en tant que ${safeUsername}`;
        loginBtn.classList.add("hidden");
        logoutBtn.classList.remove("hidden");
        registerbtn.classList.add("hidden");
        userMenu.classList.remove("hidden");
    } else {
        userLabel.textContent = "Non connecté";
        loginBtn.classList.remove("hidden");
        logoutBtn.classList.add("hidden");
        registerbtn.classList.remove("hidden");
        userMenu.classList.add("hidden");
    }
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
            errorEl.textContent = escapeHtml(msg);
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
            errorEl.textContent = escapeHtml(msg);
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
        
        // Initialiser la connexion Socket.IO après connexion
        if (typeof initSocketConnection === 'function') {
            initSocketConnection();
        }
    } catch (error) {
        console.error("Erreur lors du login:", error);
        errorEl.textContent = "Erreur réseau ou serveur.";
        errorEl.classList.remove("hidden");
    }
}

function initAuth() {
    // 1. Charger l'état depuis localStorage
    loadAuthState();

    // 2. Mettre à jour l'UI
    updateAuthUI();
    
    // 3. Initialiser Socket.IO si l'utilisateur est déjà connecté
    if (authState.user && authState.accessToken) {
        if (typeof initSocketConnection === 'function') {
            initSocketConnection();
        }
    }

    const loginBtn = document.getElementById("login-button");
    const registerBtn = document.getElementById("register-button");
    const logoutBtn = document.getElementById("logout-button");
    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");
    const registerCancelBtn = document.getElementById("register-cancel");
    const publishCancelBtn = document.getElementById("publish-cancel");
    const publishForm = document.getElementById("publish-form");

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
        // Fermer la connexion Socket.IO
        if (typeof closeSocketConnection === 'function') {
            closeSocketConnection();
        }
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

function initUserMenu() {
    const userMenu = document.getElementById("user-menu");
    const userMenuToggle = document.getElementById("user-menu-toggle");
    const userMenuPanel = document.getElementById("user-menu-panel");

    if (!userMenu || !userMenuToggle || !userMenuPanel) {
        console.warn("Menu utilisateur introuvable dans le DOM");
        return;
    }

    // Ouvrir au survol du bouton
    userMenuToggle.addEventListener("mouseenter", () => {
        userMenuPanel.classList.add("show");
    });

    // Fermer quand on clique ailleurs sur la page
    document.addEventListener("click", (e) => {
        if (!userMenu.contains(e.target)) {
            userMenuPanel.classList.remove("show");
        }
    });
}

