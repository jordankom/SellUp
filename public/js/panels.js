// Gestion des panneaux et modaux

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
    hideMainContent();
}

function closeLoginPanel() {
    const loginPanel = document.getElementById("login-panel");
    if (!loginPanel) return;
    loginPanel.classList.add("hidden");
    showMainContent();
}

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
    hideMainContent();
}

function closeRegisterPanel() {
    const registerPanel = document.getElementById("register-panel");
    if (!registerPanel) return;
    registerPanel.classList.add("hidden");
    showMainContent();
}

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
    hideMainContent();
}

function closePublishPanel() {
    const publishPanel = document.getElementById("publish-panel");
    if (!publishPanel) return;
    publishPanel.classList.add("hidden");
    showMainContent();
}

// Fonctions utilitaires pour masquer/afficher le contenu principal
function hideMainContent() {
    const filterSection = document.getElementById("filter");
    const listContainer = document.getElementById("annonces-container");
    const detailSection = document.getElementById("annonce-detail");

    filterSection?.classList.add("hidden");
    listContainer?.classList.add("hidden");
    detailSection?.classList.add("hidden");
}

function showMainContent() {
    const filterSection = document.getElementById("filter");
    const listContainer = document.getElementById("annonces-container");
    const detailSection = document.getElementById("annonce-detail");

    filterSection?.classList.remove("hidden");
    listContainer?.classList.remove("hidden");
    // on reste en mode liste par défaut
    detailSection?.classList.add("hidden");
}

// Gère la soumission du formulaire de publication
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

        // Créer l'objet de données
        const itemData = {
            title: title,
            description: description,
            price_initial,
            location_city: location_city || null,
            image_url: image_url,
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
            errorEl.textContent = escapeHtml(msg);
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

