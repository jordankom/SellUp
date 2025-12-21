// Utilitaires généraux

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

// Fonction pour formater le prix
function formatPrice(price) {
    return new Intl.NumberFormat("fr-FR", {
        style: "currency",
        currency: "EUR"
    }).format(price);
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

// Fonction pour obtenir le badge de statut
function getStatusBadge(status) {
    const statusMap = {
        en_cours: { text: "En cours", class: "status-en-cours" },
        vendu: { text: "Vendu", class: "status-vendu" },
        archive: { text: "Archivé", class: "status-archive" }
    };
    return statusMap[status] || { text: status, class: "status-default" };
}

