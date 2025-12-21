// Gestion des offres/enchères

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
            offerError.textContent = escapeHtml(errorMsg);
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

