// Gestion du chat et des messages

// Variables pour le chat
let currentChatItemId = null;
let currentChatRecipientId = null;
let currentChatSellerId = null;
let currentChatIsSeller = false;

// Variable pour la connexion Socket.IO
let socket = null;
let socketConnected = false;

// Initialiser la connexion Socket.IO
function initSocketConnection() {

    if (typeof io === "undefined") {
        console.warn("Socket.IO non chargé → chat désactivé pour l'instant.");
        return;
    }

    if (!authState.user || !authState.accessToken) {
        return;
    }
    
    // Si déjà connecté, ne pas reconnecter
    if (socket && socketConnected) {
        return;
    }
    
    // Fermer l'ancienne connexion si elle existe
    if (socket) {
        socket.disconnect();
    }
    
    // Créer une nouvelle connexion Socket.IO
    socket = io({
        auth: {
            token: authState.accessToken
        }
    });
    
    socket.on("connect", () => {
        console.log("✅ Connecté à Socket.IO");
        socketConnected = true;
        
        // Rejoindre la room de l'item actuel si un chat est ouvert
        if (currentChatItemId) {
            socket.emit("join-item", currentChatItemId);
        }
    });
    
    socket.on("disconnect", () => {
        console.log("❌ Déconnecté de Socket.IO");
        socketConnected = false;
    });
    
    socket.on("connect_error", (error) => {
        console.error("❌ Erreur de connexion Socket.IO:", error.message);
        socketConnected = false;
    });
    
    // Écouter les nouveaux messages
    socket.on("new-message", (data) => {
        if (data.success && data.message) {
            handleNewMessage(data.message);
        }
    });
}

// Fermer la connexion Socket.IO
function closeSocketConnection() {
    if (socket) {
        socket.disconnect();
        socket = null;
        socketConnected = false;
    }
}

// Gérer l'arrivée d'un nouveau message en temps réel
function handleNewMessage(message) {
    // Vérifier que le message concerne l'item actuellement ouvert
    if (!currentChatItemId || Number(message.item_id) !== Number(currentChatItemId)) {
        return;
    }
    
    // Vérifier que l'utilisateur actuel est soit l'expéditeur soit le destinataire
    const userId = authState.user ? Number(authState.user.id) : null;
    if (!userId) return;
    
    const isSender = Number(message.sender_id) === userId;
    const isRecipient = Number(message.recipient_id) === userId;
    
    if (!isSender && !isRecipient) {
        return; // Le message ne nous concerne pas
    }
    
    const chatMessagesContainer = document.getElementById("chat-messages-container");
    if (!chatMessagesContainer) return;
    
    // Vérifier si le message existe déjà (pour éviter les doublons)
    const existingMessage = chatMessagesContainer.querySelector(`[data-message-id="${message.id}"]`);
    if (existingMessage) {
        return; // Le message existe déjà
    }
    
    // Ajouter le nouveau message à l'interface
    const isOwnMessage = isSender;
    const isSenderSeller = Number(message.sender_id) === Number(currentChatSellerId);
    const messageClass = isOwnMessage ? 'chat-message own' : 'chat-message';
    
    // Déterminer le nom à afficher avec le rôle
    let senderName;
    if (isOwnMessage) {
        senderName = `Vous (${currentChatIsSeller ? 'Vendeur' : 'Acheteur'})`;
    } else {
        const senderRole = isSenderSeller ? 'Vendeur' : 'Acheteur';
        senderName = `${escapeHtml(message.sender_username || 'Anonyme')} (${senderRole})`;
    }
    
    const date = new Date(message.created_at).toLocaleString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    const messageHTML = `
        <div class="${messageClass}" data-message-id="${message.id}">
            <div class="chat-message-header">
                <span class="chat-message-sender">${senderName}</span>
                <span class="chat-message-date">${date}</span>
            </div>
            <div class="chat-message-content">${escapeHtml(message.message)}</div>
        </div>
    `;
    
    // Ajouter le message à la fin
    chatMessagesContainer.insertAdjacentHTML('beforeend', messageHTML);
    
    // Scroll vers le bas
    setTimeout(() => {
        chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
    }, 100);
}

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
    
    // Initialiser la connexion Socket.IO si nécessaire
    initSocketConnection();
    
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
    
    // Rejoindre la room Socket.IO pour cet item
    if (socket && socketConnected) {
        socket.emit("join-item", item.id);
    }
    
    // Charger les messages existants - cela déterminera automatiquement le recipient_id
    await loadChatMessages(item.id, sellerId, isSeller);
}

// Fermer le modal de chat
function closeChatModal() {
    const chatModal = document.getElementById("chat-modal");
    if (chatModal) {
        chatModal.classList.add("hidden");
        
        // Quitter la room Socket.IO pour cet item
        if (socket && socketConnected && currentChatItemId) {
            socket.emit("leave-item", currentChatItemId);
        }
        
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
                    <div class="${messageClass}" data-message-id="${msg.id}">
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
        
        // Le message sera ajouté automatiquement via Socket.IO
        // Mais on recharge quand même pour s'assurer que tout est à jour
        // (en particulier pour le recipient_id si nécessaire)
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
                            <div class="message-meta" onclick="openChatModal()">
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

