// Gestion des annonces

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

        navigateTo(`/annonces/${annonceId}`);
        showAnnonceDetail(annonceId);
    });
}

// Initialise le bouton "Retour aux annonces"
function initBackButton() {
    const backBtn = document.getElementById("back-to-list");
    const detailSection = document.getElementById("annonce-detail");
    const listContainer = document.getElementById("annonces-container");
    const filterSection = document.getElementById("filter");

    if (!backBtn || !detailSection || !listContainer) {
        console.warn("Bouton retour ou sections introuvables");
        return;
    }

    backBtn.addEventListener("click", () => {
        navigateTo("/annonces");
        detailSection.classList.add("hidden");
        listContainer.classList.remove("hidden");
        filterSection.classList.remove("hidden");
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

            //  On applique les filtres
            filterAnnonces();
        });
    });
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

