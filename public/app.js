// public/app.js
// Script principal pour charger et afficher les annonces

const API_BASE_URL = "/api";
let allAnnonces = []; // Stocke toutes les annonces chargées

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
            </div>
        `;
    }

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
        navigateTo("/");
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
}

// Charger les annonces au chargement de la page
document.addEventListener("DOMContentLoaded", () => {
    loadAnnonces();
    initFilters();
    initAnnonceClick();
    initBackButton();
});

// ✅ Gérer le bouton précédent/suivant du navigateur
window.addEventListener("popstate", () => {
    const path = window.location.pathname;

    // Si on revient à /
    if (path === "/") {
        document.getElementById("annonce-detail").classList.add("hidden");
        document.getElementById("annonces-container").classList.remove("hidden");

        const filterSection = document.getElementById("filter");
        filterSection.classList.remove("hidden");

    }

    // Si on revient sur /annonces/ID
    // const match = path.match(/^\/annonces\/(\d+)$/);
    // if (match) {
    //     const annonceId = match[1];
    //     showAnnonceDetail(annonceId);
    // }
});




