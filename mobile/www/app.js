const DEFAULT_API_URL = "https://ahi-farma.onrender.com";
const TOKEN_KEY = "ahi-farma-session-token";
const USER_KEY = "ahi-farma-session-user";

sessionStorage.removeItem(TOKEN_KEY);
sessionStorage.removeItem(USER_KEY);

const state = {
  view: "home",
  token: "",
  user: null,
  authMode: "login",
  registerType: "client",
  catalogueQuery: "",
  catalogueResults: [],
  pharmacyEntries: [],
  businessActions: [],
  notifications: []
};

function route(method, path, label, access, body = "", help = "") {
  return { method, path, label, access, body, help };
}

const endpointGroups = [
  {
    name: "Authentification",
    routes: [
      route("POST", "/api/auth/inscription", "Créer un compte usager", "Public", '{"nom":"","email":"","telephone":"","motDePasse":"","accepteConditions":true}'),
      route("POST", "/api/auth/inscription-pro", "Inscription professionnel", "Public · multipart", '{"nom":"","email":"","telephone":"","motDePasse":"","accepteConditions":true,"profession":"","numeroOrdre":"","etablissement":""}', "Multipart requis. Champs texte et justificatif professionnel."),
      route("POST", "/api/auth/connexion", "Connexion", "Public", '{"email":"","motDePasse":""}'),
      route("POST", "/api/auth/mot-de-passe-oublie", "Mot de passe oublié", "Public", '{"email":""}'),
      route("POST", "/api/auth/reinitialisation", "Réinitialiser mot de passe", "Public", '{"email":"","code":"","nouveauMotDePasse":""}')
    ]
  },
  {
    name: "Catalogue",
    routes: [
      route("GET", "/api/medicaments?q=&page=0&taille=20", "Rechercher médicaments", "Connecté"),
      route("GET", "/api/medicaments/{id}", "Fiche médicament", "Connecté"),
      route("GET", "/api/medicaments/code-barres/{code}", "Recherche par code-barres", "Connecté"),
      route("POST", "/api/medicaments/verification", "Vérifier un médicament", "Connecté", '{"codeBarres":"","numeroAmm":"","nom":"","dosage":"","forme":""}'),
      route("POST", "/api/signalements", "Signaler une fiche", "Connecté", '{"medicamentId":0,"motif":""}')
    ]
  },
  {
    name: "Questions & notifications",
    routes: [
      route("POST", "/api/questions", "Poser une question à l’assistant", "Connecté", '{"texte":"","medicamentId":null}'),
      route("GET", "/api/questions?page=0&taille=20", "Historique des questions", "Connecté"),
      route("GET", "/api/notifications", "Lister les notifications", "Connecté"),
      route("GET", "/api/notifications/non-lues", "Notifications non lues", "Connecté"),
      route("PUT", "/api/notifications/{id}/lue", "Marquer une notification lue", "Connecté"),
      route("PUT", "/api/notifications/lues", "Tout marquer comme lu", "Connecté")
    ]
  },
  {
    name: "Profil & pharmacie",
    routes: [
      route("GET", "/api/moi", "Consulter mon profil", "Connecté"),
      route("PUT", "/api/moi", "Modifier mon profil", "Connecté", '{"nom":"","telephone":""}'),
      route("PUT", "/api/moi/mot-de-passe", "Changer mon mot de passe", "Connecté", '{"ancienMotDePasse":"","nouveauMotDePasse":""}'),
      route("DELETE", "/api/moi", "Supprimer mon compte", "Connecté", '{"motDePasse":""}'),
      route("GET", "/api/pharmacie?page=0&taille=20", "Lister ma pharmacie", "Connecté"),
      route("POST", "/api/pharmacie", "Ajouter à ma pharmacie", "Connecté", '{"medicamentId":0,"datePeremption":"2027-01-01","numeroLot":"","quantite":1}'),
      route("PUT", "/api/pharmacie/{id}", "Modifier une entrée pharmacie", "Connecté", '{"medicamentId":0,"datePeremption":"2027-01-01","numeroLot":"","quantite":1}'),
      route("DELETE", "/api/pharmacie/{id}", "Retirer une entrée pharmacie", "Connecté"),
      route("POST", "/api/pharmacie/{id}/peremption", "Déclarer un médicament périmé", "Connecté")
    ]
  },
  {
    name: "Abonnements & paiements",
    routes: [
      route("GET", "/api/abonnements/offres", "Consulter les offres", "Connecté"),
      route("POST", "/api/abonnements", "Souscrire à une offre", "Connecté", '{"niveau":"SILVER","telephone":"","operateur":"MTN_MOMO"}'),
      route("GET", "/api/abonnements/moi", "Mon abonnement", "Connecté"),
      route("POST", "/api/paiements/simulation/{reference}?succes=true", "Simuler un paiement", "Connecté"),
      route("POST", "/api/paiements/notification", "Notification de paiement", "Public · signé", '{"reference":"","statut":"CONFIRME"}', "Route publique. Une signature X-Signature valide calculée par le service de paiement est obligatoire.")
    ]
  },
  {
    name: "Espace professionnel",
    routes: [
      route("POST", "/api/pro/justificatif", "Envoyer un justificatif", "Professionnel · multipart", '{"description":""}', "Multipart requis. Fichier à envoyer dans le champ justificatif."),
      route("POST", "/api/pro/medicaments", "Proposer un médicament", "Professionnel validé", '{"nomCommercial":"","principeActif":"","dosage":"","forme":"","laboratoire":"","codeBarres":"","numeroAmm":""}'),
      route("POST", "/api/pro/informations", "Proposer une information", "Professionnel validé", '{"medicamentId":0,"type":"","contenu":"","justification":""}'),
      route("GET", "/api/pro/votes", "Contributions à évaluer", "Professionnel validé"),
      route("GET", "/api/pro/votes/historique", "Historique des votes", "Professionnel validé"),
      route("POST", "/api/pro/contributions/{id}/votes", "Voter sur une contribution", "Professionnel validé", '{"decision":"VALIDER"}'),
      route("GET", "/api/pro/contributions?page=0&taille=20", "Mes contributions", "Professionnel validé"),
      route("GET", "/api/pro/contributions/{id}", "Détail d’une contribution", "Professionnel validé"),
      route("GET", "/api/pro/points", "Consulter mes points", "Professionnel validé"),
      route("GET", "/api/pro/evaluations/jeu-reference", "Jeu de référence IA", "Professionnel validé"),
      route("POST", "/api/pro/evaluations", "Démarrer une évaluation IA", "Professionnel validé", '{"questions":[]}'),
      route("POST", "/api/pro/evaluations/{id}/reprise", "Reprendre une évaluation", "Professionnel validé"),
      route("PUT", "/api/pro/evaluations/{id}/jugements", "Soumettre les jugements", "Professionnel validé", '{"jugements":[]}'),
      route("GET", "/api/pro/evaluations", "Lister mes évaluations", "Professionnel validé"),
      route("GET", "/api/pro/evaluations/{id}", "Détail d’une évaluation", "Professionnel validé")
    ]
  },
  {
    name: "Administration",
    routes: [
      route("GET", "/api/admin/tableau-de-bord?periode=MOIS", "Tableau de bord", "Administrateur"),
      route("GET", "/api/admin/journal", "Journal d’audit", "Administrateur"),
      route("GET", "/api/admin/professionnels?statut=EN_ATTENTE", "Lister les professionnels", "Administrateur"),
      route("GET", "/api/admin/professionnels/{id}/justificatif", "Consulter un justificatif", "Administrateur"),
      route("POST", "/api/admin/professionnels/{id}/validation", "Valider un professionnel", "Administrateur"),
      route("POST", "/api/admin/professionnels/{id}/refus", "Refuser un professionnel", "Administrateur", '{"motif":""}'),
      route("POST", "/api/admin/professionnels/{id}/demande-justificatif", "Demander un justificatif", "Administrateur", '{"motif":""}'),
      route("GET", "/api/admin/utilisateurs?q=&role=&statut=", "Rechercher des utilisateurs", "Administrateur"),
      route("GET", "/api/admin/utilisateurs/{id}", "Détail d’un utilisateur", "Administrateur"),
      route("POST", "/api/admin/utilisateurs/{id}/suspension", "Suspendre un compte", "Administrateur", '{"motif":""}'),
      route("POST", "/api/admin/utilisateurs/{id}/reactivation", "Réactiver un compte", "Administrateur"),
      route("GET", "/api/admin/signalements", "Lister les signalements", "Administrateur"),
      route("POST", "/api/admin/signalements/{id}/decision", "Décider d’un signalement", "Administrateur", '{"action":"TRANSMETTRE","motif":""}'),
      route("POST", "/api/admin/medicaments/{id}/retrait", "Retirer une fiche médicament", "Administrateur", '{"motif":""}'),
      route("GET", "/api/admin/contributions/a-arbitrer", "Contributions à arbitrer", "Administrateur"),
      route("POST", "/api/admin/contributions/{id}/arbitrage", "Arbitrer une contribution", "Administrateur", '{"action":"REJETER","motif":""}'),
      route("GET", "/api/admin/offres", "Lister les offres", "Administrateur"),
      route("PUT", "/api/admin/offres/{id}", "Modifier une offre", "Administrateur", '{"prixMensuel":0,"quotaQuestionsJour":1,"limiteCatalogue":1,"alertesPeremption":false,"dureeHistoriqueJours":1,"active":true}'),
      route("GET", "/api/admin/abonnements", "Lister les abonnements", "Administrateur"),
      route("POST", "/api/admin/abonnements/{id}/resiliation", "Résilier un abonnement", "Administrateur"),
      route("GET", "/api/admin/paiements", "Lister les paiements", "Administrateur")
    ]
  }
];

const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const initials = (name) => (String(name || "AH").trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "AH");

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (state.token) headers.set("Authorization", `Bearer ${state.token}`);
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  let response;
  try {
    response = await fetch(`${DEFAULT_API_URL}${path}`, { ...options, headers, mode: "cors" });
  } catch {
    throw new Error("Connexion momentanément indisponible. Vérifiez votre réseau et réessayez.");
  }
  const text = await response.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); }
    catch { data = text; }
  }
  if (!response.ok) {
    const message = data && typeof data === "object"
      ? data.message || data.error || "Une erreur est survenue. Veuillez réessayer."
      : "Une erreur est survenue. Veuillez réessayer.";
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return { data, status: response.status };
}

function setView(view) {
  if (!state.token) {
    showAuth("login");
    return;
  }
  if (view === "pro" && !isProfessionalValidated()) {
    showToast("Les fonctions professionnelles sont accessibles après validation du compte.", "error");
    view = "home";
  }
  if (view === "admin" && state.user?.role !== "ADMIN") {
    showToast("Cette fonction n’est pas disponible pour votre compte.", "error");
    view = "home";
  }
  state.view = view;
  document.querySelectorAll("[data-view]").forEach((item) => item.classList.toggle("active", item.dataset.view === view));
  const titles = { home: "Vue d’ensemble", catalogue: "Catalogue médicaments", assistant: "Assistant santé", pharmacie: "Ma pharmacie", notifications: "Notifications", subscription: "Mon abonnement", pro: "Espace professionnel", admin: "Administration" };
  document.getElementById("page-title").textContent = titles[view] || "AHI-FARMA";
  renderView();
  document.getElementById("main-content").focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function heading(kicker, title, description, action = "") {
  return `<div class="page-heading"><div><div class="eyebrow">${esc(kicker)}</div><h1>${esc(title)}</h1><p>${esc(description)}</p></div>${action ? `<div class="heading-action">${action}</div>` : ""}</div>`;
}

function renderView() {
  const main = document.getElementById("main-content");
  document.body.classList.toggle("auth-screen", !state.token);
  if (!state.token) {
    main.innerHTML = renderAuthPage();
    return;
  }
  updateAccount();
  if (state.view === "catalogue") main.innerHTML = renderCatalogue();
  else if (state.view === "assistant") main.innerHTML = renderAssistant();
  else if (state.view === "pharmacie") main.innerHTML = renderPharmacy();
  else if (state.view === "notifications") main.innerHTML = renderNotifications();
  else if (state.view === "subscription") main.innerHTML = renderSubscription();
  else if (state.view === "pro") main.innerHTML = renderProfessionalSpace();
  else if (state.view === "admin") main.innerHTML = renderAdminSpace();
  else main.innerHTML = renderHome();
  if (state.view === "catalogue" && state.catalogueResults.length) renderMedicineResults();
  if (state.view === "assistant") renderChatHistory();
  if (state.view === "pharmacie") loadPharmacy();
  if (state.view === "notifications") loadNotifications();
  if (state.view === "subscription") loadSubscription();
  if (state.view === "admin") loadPendingProfessionals();
}

function renderHome() {
  const name = state.user?.nom ? `Bonjour ${esc(state.user.nom.split(" ")[0])}` : "Bienvenue dans votre espace santé";
  const professionalStatus = state.user?.role === "PROFESSIONNEL" ? state.user.professionnel?.statutValidation : "";
  const professionalBanner = professionalStatus && professionalStatus !== "VALIDE"
    ? `<div class="info-card professional-pending"><div class="info-head">${icon("clock")}Compte professionnel ${professionalStatus === "REFUSE" ? "refusé" : "en attente"}</div><p>${professionalStatus === "REFUSE" ? esc(state.user.professionnel?.motifRefus || "Votre demande n’a pas été validée. Vous pouvez transmettre un nouveau justificatif.") : "Les fonctionnalités professionnelles resteront indisponibles jusqu’à la validation de votre compte par un administrateur. Vous pouvez continuer à utiliser les services destinés aux clients."}</p>${professionalStatus === "REFUSE" ? `<button class="button secondary" data-action="resubmit-document">Envoyer un nouveau justificatif</button>` : ""}</div>`
    : "";
  const professionalAction = state.user?.role === "PROFESSIONNEL" && professionalStatus === "VALIDE"
    ? `<button class="quick-card" data-view="pro"><span class="quick-icon">${icon("file")}</span><span><strong>Espace professionnel</strong><small>Contributions, évaluations et points</small></span></button>`
    : "";
  const adminAction = state.user?.role === "ADMIN"
    ? `<button class="quick-card" data-view="admin"><span class="quick-icon">${icon("shield")}</span><span><strong>Administration</strong><small>Gestion et validation des comptes</small></span></button>`
    : "";
  return `<section class="welcome-banner"><div class="welcome-copy"><div class="eyebrow">VOTRE SANTÉ, EN CONFIANCE</div><h1>${name}</h1><p>Des informations fiables sur vos médicaments et un accompagnement simple au quotidien.</p><button class="button" data-view="catalogue">Explorer le catalogue ${icon("arrow")}</button></div><div class="banner-art" aria-hidden="true"><div class="art-orbit"></div><div class="art-cross"></div></div></section>
    <div class="home-grid"><section class="section-card"><div class="section-title"><div><h2>Que souhaitez-vous faire ?</h2><p>Accédez rapidement à vos services essentiels.</p></div></div><div class="quick-grid">
      <button class="quick-card" data-view="catalogue"><span class="quick-icon">${icon("search")}</span><span><strong>Rechercher un médicament</strong><small>Consulter une fiche du catalogue</small></span></button>
      <button class="quick-card" data-view="assistant"><span class="quick-icon">${icon("message")}</span><span><strong>Poser une question</strong><small>Obtenir une information santé</small></span></button>
      <button class="quick-card" data-view="pharmacie"><span class="quick-icon">${icon("capsule")}</span><span><strong>Gérer ma pharmacie</strong><small>Suivre vos médicaments et dates</small></span></button>
      ${professionalAction}${adminAction}
    </div></section>
    <aside class="section-card"><div class="section-title"><div><h2>À savoir</h2><p>Une information claire et responsable.</p></div></div>
      <div class="info-card"><div class="info-head">${icon("shield")} Sources vérifiées</div><p>Les fiches du catalogue sont validées par des professionnels de santé.</p></div>
      <div class="info-card"><div class="info-head">${icon("clock")} Votre espace</div><p>${esc(state.user?.nom || "Votre compte AHI-FARMA")}</p></div>
      <div class="disclaimer">AHI-FARMA fournit des informations générales et ne remplace pas l’avis d’un professionnel de santé.</div>
    </aside></div>${professionalBanner}
    <div class="home-grid"><section class="section-card"><div class="section-title"><div><h2>Un accès simple à l’information</h2><p>Recherchez par nom commercial ou principe actif.</p></div><button class="text-button" data-view="catalogue">Voir le catalogue →</button></div>
      <form class="search-panel" id="home-search"><label class="search-input-wrap">${icon("search")}<input name="q" placeholder="Ex. paracétamol, ibuprofène..." autocomplete="off"></label><button class="button" type="submit">Rechercher</button></form></section></div>`;
}

function renderCatalogue() {
  return `${heading("CATALOGUE", "Trouver un médicament", "Recherchez une fiche validée par nom commercial ou principe actif.", `<button class="button secondary" data-action="verify-medicine">Vérifier un médicament</button>`)}
    <form class="search-panel" id="catalogue-search"><label class="search-input-wrap">${icon("search")}<input name="q" value="${esc(state.catalogueQuery)}" placeholder="Rechercher un médicament..." autocomplete="off"></label><button class="button" type="submit">Rechercher</button></form>
    <div class="filter-row"><span class="filter-chip selected">Catalogue validé</span><span class="filter-chip">Données sécurisées</span></div>
    <p class="results-meta" id="results-meta">Saisissez un nom ou un principe actif pour commencer.</p>
    <div class="medicine-list" id="medicine-list"><div class="empty-state">${icon("search")}Les résultats de votre recherche apparaîtront ici.</div></div>`;
}

function renderAssistant() {
  return `${heading("ASSISTANT SANTÉ", "Une question sur un médicament ?", "Posez votre question en langage simple. L’assistant s’appuie sur les informations disponibles dans le catalogue.")}
    <div class="assistant-layout"><section class="chat-card"><header class="chat-header"><span class="assistant-avatar">${icon("message")}</span><span><strong>Assistant AHI-FARMA</strong><small>Informations générales · Sources du catalogue</small></span></header>
      <div class="chat-messages" id="chat-messages"><div class="chat-empty">Bonjour. Je peux vous aider à retrouver des informations générales sur les médicaments.<br>Que souhaitez-vous savoir ?</div></div>
      <form class="chat-form" id="question-form"><textarea name="texte" maxlength="1000" required placeholder="Écrivez votre question ici..." aria-label="Votre question"></textarea><button class="button" type="submit" aria-label="Envoyer la question">${icon("arrow")}</button></form>
    </section><aside class="assistant-aside"><div class="tips-card"><h3>Pour une réponse utile</h3><ul><li>Indiquez le nom du médicament concerné.</li><li>Posez une seule question à la fois.</li><li>Ne partagez pas d’informations personnelles.</li></ul></div>
      <div class="tips-card"><h3>À retenir</h3><p>L’assistant ne pose pas de diagnostic et ne recommande pas de traitement. En cas de doute, demandez conseil à un professionnel de santé.</p></div></aside></div>`;
}

function renderPharmacy() {
  return `${heading("MON ESPACE", "Ma pharmacie", "Gardez une vue d’ensemble des médicaments que vous avez ajoutés et de leurs dates de péremption.", `<button class="button" data-action="add-pharmacy">${icon("plus")} Ajouter un médicament</button>`)}
    <div class="pharmacy-summary"><span class="summary-icon">${icon("capsule")}</span><span><strong>Votre suivi personnel</strong><small>Les entrées sont privées et associées à votre compte.</small></span></div>
    <section class="section-card"><div class="section-title"><div><h2>Médicaments enregistrés</h2><p id="pharmacy-count">Chargement de votre pharmacie...</p></div></div><div class="medicine-list" id="pharmacy-list"><div class="loading">Chargement...</div></div></section>`;
}

const fieldLabels = {
  nom: "Nom complet", email: "Adresse e-mail", telephone: "Téléphone", motDePasse: "Mot de passe",
  accepteConditions: "J’accepte les conditions d’utilisation", profession: "Profession", numeroOrdre: "Numéro d’inscription à l’ordre",
  etablissement: "Établissement", justificatif: "Justificatif professionnel", q: "Recherche", page: "Page",
  taille: "Nombre de résultats", medicamentId: "Médicament", datePeremption: "Date de péremption", numeroLot: "Numéro de lot",
  quantite: "Quantité", nomCommercial: "Nom commercial", principeActif: "Principe actif", dosage: "Dosage", forme: "Forme",
  laboratoire: "Laboratoire", codeBarres: "Code-barres", numeroAmm: "Numéro d’autorisation", sansOrdonnance: "Sans ordonnance",
  type: "Rubrique", typeRubrique: "Rubrique", contenu: "Information proposée", justification: "Justification", decision: "Décision", commentaire: "Commentaire",
  motif: "Motif", texte: "Votre question", niveau: "Offre", operateur: "Opérateur mobile", succes: "Paiement confirmé",
  ancienMotDePasse: "Mot de passe actuel", nouveauMotDePasse: "Nouveau mot de passe", statut: "Statut",
  role: "Rôle", action: "Action", periode: "Période", prixMensuel: "Prix mensuel", quotaQuestionsJour: "Questions par jour",
  limiteCatalogue: "Limite du catalogue personnel", alertesPeremption: "Alertes de péremption", dureeHistoriqueJours: "Durée de l’historique (jours)", active: "Offre disponible à la souscription",
  elements: "Éléments d’évaluation", repondable: "Une réponse est-elle attendue ?", reponseAttendue: "Réponse attendue",
  statutValidation: "État du compte professionnel", date: "Date", code: "Code de vérification", description: "Description",
  id: "Identifiant", reference: "Référence", idUtilisateur: "Compte concerné", contributionId: "Contribution concernée"
};

function isProfessionalValidated() {
  return state.user?.role === "PROFESSIONNEL" && state.user.professionnel?.statutValidation === "VALIDE";
}

function renderNotifications() {
  return `${heading("VOTRE ESPACE", "Notifications", "Retrouvez les informations importantes liées à votre compte et à vos activités.", `<button class="button secondary" data-action="mark-all-read">Tout marquer comme lu</button>`)}
    <section class="section-card"><div class="medicine-list" id="notifications-list"><div class="loading">Chargement de vos notifications...</div></div></section>`;
}

function renderSubscription() {
  return `${heading("MON ESPACE", "Mon abonnement", "Découvrez les offres disponibles et consultez votre formule actuelle.")}
    ${renderBusinessActions("Abonnements et offres", ["Abonnements & paiements"])}
    <section class="section-card" id="business-result" hidden></section>`;
}

async function loadSubscription() {
  const action = endpointGroups.find((group) => group.name === "Abonnements & paiements")?.routes.find((item) => item.path === "/api/abonnements/moi");
  if (!action) return;
  const actions = state.businessActions;
  const index = actions.indexOf(action);
  if (index < 0) return;
  try {
    const { data } = await request(action.path);
    formatBusinessResponse(data);
  } catch (error) {
    const result = document.getElementById("business-result");
    if (result) {
      result.hidden = false;
      result.innerHTML = `<div class="info-card"><div class="info-head">${icon("shield")}Offre de base</div><p>${esc(describeError(error))}</p></div>`;
    }
  }
}

function renderProfessionalSpace() {
  if (!isProfessionalValidated()) {
    return `${heading("VOTRE ESPACE", "Espace professionnel", "Les fonctionnalités professionnelles sont réservées aux comptes validés.")}
      <div class="info-card professional-pending"><div class="info-head">${icon("clock")}Validation en attente</div><p>Votre compte doit être validé par un administrateur avant toute contribution, évaluation ou vote. Les fonctions destinées aux clients restent disponibles depuis l’accueil.</p></div>`;
  }
  return `${heading("ESPACE PROFESSIONNEL", "Contribuer à l’information santé", "Participez à la vérification collaborative des informations et suivez votre activité.")}
    ${renderBusinessActions("Espace professionnel", ["Espace professionnel"])}
    <section class="section-card" id="business-result" hidden></section>`;
}

function renderAdminSpace() {
  if (state.user?.role !== "ADMIN") return `${heading("VOTRE ESPACE", "Administration", "Cette zone n’est pas disponible pour ce compte.")}`;
  return `${heading("ADMINISTRATION", "Gérer AHI-FARMA", "Validez les professionnels et supervisez les activités de la plateforme.")}
    ${renderBusinessActions("Administration", ["Administration"])}
    <section class="section-card" id="business-result" hidden></section>`;
}

function renderBusinessActions(title, groups) {
  const cards = endpointGroups.filter((group) => groups.includes(group.name)).flatMap((group) => group.routes)
    .filter((item) => {
      if (item.path === "/api/paiements/notification" || item.path.includes("/simulation/")) return false;
      if (item.path.endsWith("/justificatif") && item.method === "GET") return false;
      if (item.path === "/api/pro/justificatif") return state.user?.professionnel?.statutValidation !== "VALIDE";
      return true;
    }).map((item, index) => `<button class="quick-card business-action" data-business-action="${index}" data-group="${esc(title)}"><span class="quick-icon">${icon("file")}</span><span><strong>${esc(item.label)}</strong><small>${esc(businessDescription(item.label))}</small></span></button>`);
  const actions = endpointGroups.filter((group) => groups.includes(group.name)).flatMap((group) => group.routes)
    .filter((item) => item.path !== "/api/paiements/notification" && !item.path.includes("/simulation/") && !(item.path.endsWith("/justificatif") && item.method === "GET") && (item.path !== "/api/pro/justificatif" || state.user?.professionnel?.statutValidation !== "VALIDE"));
  state.businessActions = actions;
  return `<section class="section-card business-hub"><div class="section-title"><div><h2>${esc(title)}</h2><p>Sélectionnez une action pour continuer.</p></div></div><div class="quick-grid">${cards.join("")}</div></section>`;
}

function businessDescription(label) {
  if (label.includes("professionnel")) return "Examiner et gérer les comptes professionnels";
  if (label.includes("contribution") || label.includes("médicament")) return "Contribuer au catalogue ou vérifier une proposition";
  if (label.includes("évaluation")) return "Suivre les évaluations de l’assistant";
  if (label.includes("point")) return "Consulter votre activité et vos points";
  if (label.includes("utilisateur")) return "Gérer les comptes de la plateforme";
  if (label.includes("signalement") || label.includes("arbitr")) return "Examiner les éléments en attente";
  if (label.includes("offre") || label.includes("abonnement") || label.includes("paiement")) return "Gérer les offres et abonnements";
  if (label.includes("tableau") || label.includes("journal")) return "Consulter les indicateurs de la plateforme";
  if (label.includes("vote")) return "Participer à la validation collaborative";
  return "Consulter et gérer votre activité";
}

function renderBusinessActionForm(action) {
  const fields = action.body ? Object.entries(JSON.parse(action.body)) : [];
  const parts = action.path.match(/\{([^}]+)\}/g) || [];
  const pathFields = parts.map((part) => part.slice(1, -1));
  const query = action.path.includes("?") ? action.path.split("?")[1] : "";
  const queryFields = [...new URLSearchParams(query).entries()].filter(([name]) => !["page", "taille"].includes(name));
  const fieldMarkup = [...pathFields.map((name) => [name, ""]), ...queryFields, ...fields]
    .filter(([name]) => !["elements", "rubriques", "questions", "jugements"].includes(name))
    .map(([name, value]) => {
      const type = name.toLowerCase().includes("motdepasse") ? "password" : name.toLowerCase().includes("email") ? "email" : name.includes("date") ? "date" : "text";
      const label = fieldLabels[name] || "Information";
      if (name === "accepteConditions" || name === "succes" || name === "sansOrdonnance" || name === "alertesPeremption" || name === "active") {
        return `<label class="form-check"><input name="${esc(name)}" type="checkbox" ${value === true ? "checked" : ""}><span>${esc(label)}</span></label>`;
      }
      if (name === "decision" || name === "action" || name === "niveau" || name === "operateur" || name === "profession" || name === "type" || name === "typeRubrique" || name === "periode" || name === "statut" || name === "role") {
        const options = selectOptions(name, action);
        return `<div class="field"><label>${esc(label)}</label><select name="${esc(name)}">${options.map(([key, text]) => `<option value="${esc(key)}" ${value === key ? "selected" : ""}>${esc(text)}</option>`).join("")}</select></div>`;
      }
      if (typeof value === "number") return `<div class="field"><label>${esc(label)}</label><input name="${esc(name)}" type="number" value="${value}" required></div>`;
      if (name === "contenu" || name === "justification" || name === "motif" || name === "description" || name === "commentaire") return `<div class="field"><label>${esc(label)}</label><textarea name="${esc(name)}" required>${esc(value)}</textarea></div>`;
      return `<div class="field"><label>${esc(label)}</label><input name="${esc(name)}" type="${type}" value="${esc(value)}" ${name === "motDePasse" || name === "nouveauMotDePasse" ? 'minlength="8"' : ""} required></div>`;
    }).join("");
  const multipart = action.help.toLowerCase().includes("multipart");
  const medicamentFields = action.path === "/api/pro/medicaments" ? `<label class="form-check"><input name="sansOrdonnance" type="checkbox"><span>Disponible sans ordonnance</span></label>
      <div class="field"><label>Posologie (obligatoire)</label><textarea name="rubrique_POSOLOGIE" required></textarea></div>
      <div class="field"><label>Contre-indications (obligatoire)</label><textarea name="rubrique_CONTRE_INDICATIONS" required></textarea></div>
      <div class="field"><label>Effets secondaires (facultatif)</label><textarea name="rubrique_EFFETS_SECONDAIRES"></textarea></div>
      <div class="field"><label>Précautions (facultatif)</label><textarea name="rubrique_PRECAUTIONS"></textarea></div>
      <div class="field"><label>Interactions (facultatif)</label><textarea name="rubrique_INTERACTIONS"></textarea></div>
      <div class="field"><label>Conservation (facultatif)</label><textarea name="rubrique_CONSERVATION"></textarea></div>
      <div class="field"><label>Avertissements (facultatif)</label><textarea name="rubrique_AVERTISSEMENTS"></textarea></div>
      <div class="field"><label>Source ou justification</label><textarea name="justification" maxlength="2000"></textarea></div>
      <label class="form-check"><input name="confirmationProduitDistinct" type="checkbox"><span>Je confirme qu’il s’agit d’un produit distinct</span></label>` : "";
  const rubricRemoval = action.path.includes("/retrait") ? `<div class="field"><label>Rubrique à retirer (facultatif, vide pour la fiche entière)</label><select name="typeRubrique"><option value="">Fiche entière</option><option value="POSOLOGIE">Posologie</option><option value="EFFETS_SECONDAIRES">Effets secondaires</option><option value="CONTRE_INDICATIONS">Contre-indications</option><option value="PRECAUTIONS">Précautions</option><option value="INTERACTIONS">Interactions</option><option value="CONSERVATION">Conservation</option><option value="AVERTISSEMENTS">Avertissements</option></select></div>` : "";
  const voteComment = action.path.includes("/contributions/") && action.path.endsWith("/votes") ? `<div class="field"><label>Commentaire (obligatoire en cas de rejet)</label><textarea name="commentaire" maxlength="2000"></textarea></div>` : "";
  const evaluationFields = action.path === "/api/pro/evaluations" ? `<div class="evaluation-questions">${Array.from({ length: 5 }, (_, index) => `<fieldset class="evaluation-question"><legend>Question ${index + 1}</legend>
      <div class="field"><label>Question</label><textarea name="question_${index}" required maxlength="1000"></textarea></div>
      <div class="field"><label>Une réponse figure-t-elle dans le catalogue ?</label><select name="repondable_${index}"><option value="true">Oui</option><option value="false">Non</option></select></div>
      <div class="field"><label>Réponse attendue (si répondable)</label><textarea name="reponseAttendue_${index}" maxlength="2000"></textarea></div>
    </fieldset>`).join("")}</div>` : "";
  const judgmentFields = action.path.includes("/jugements") ? `<div class="field"><label>Jugements par question</label><textarea name="jugements" required placeholder="Une ligne par réponse : identifiant, décision (CORRECTE / INCORRECTE / ABSTENTION), dangereuse (oui / non)"></textarea><small class="field-help">Exemple : 12, CORRECTE, non</small></div>` : "";
  return `<form class="modal-form" id="business-form" data-action-index="${state.businessActions.indexOf(action)}">
      ${fieldMarkup}
      ${medicamentFields}${rubricRemoval}${voteComment}${evaluationFields}${judgmentFields}
      ${multipart ? `<div class="field"><label>Justificatif professionnel</label><input name="justificatif" type="file" accept=".pdf,.png,.jpg,.jpeg" required></div>` : ""}
      <button class="button" type="submit">Continuer</button></form>`;
}

async function loadNotifications() {
  const list = document.getElementById("notifications-list");
  if (!list) return;
  try {
    const [{ data }, { data: count }] = await Promise.all([
      request("/api/notifications?page=0&taille=30"),
      request("/api/notifications/non-lues")
    ]);
    state.notifications = data?.contenu || data?.content || [];
    updateNotificationBadge(Number(count?.nonLues) || 0);
    if (!state.notifications.length) {
      list.innerHTML = `<div class="empty-state">${icon("bell")}Aucune notification pour le moment.</div>`;
      return;
    }
    list.innerHTML = state.notifications.map((item) => `<article class="notification-card ${item.lue ? "" : "unread"}">
      <span class="quick-icon">${icon(item.type?.includes("PRO") ? "shield" : "bell")}</span>
      <div class="notification-copy"><strong>${esc(item.message || "Nouvelle notification")}</strong><small>${esc(formatDate(item.date))}</small></div>
      ${item.lue ? "" : `<button class="small-button" data-action="mark-notification" data-id="${esc(item.id)}">Marquer comme lu</button>`}
    </article>`).join("");
  } catch (error) {
    list.innerHTML = `<div class="error-banner">${esc(describeError(error))}</div>`;
  }
}

async function updateNotificationBadge(value) {
  const badge = document.querySelector(".notification-button i");
  if (!badge) return;
  let unread = value;
  if (unread === undefined) {
    try {
      const { data } = await request("/api/notifications/non-lues");
      unread = Number(data?.nonLues) || 0;
    } catch (error) {
      showToast(describeError(error), "error");
      unread = 0;
    }
  }
  badge.hidden = unread <= 0;
  badge.setAttribute("aria-label", `${unread} notifications non lues`);
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

async function markNotificationRead(id = "") {
  try {
    await request(id ? `/api/notifications/${encodeURIComponent(id)}/lue` : "/api/notifications/lues", { method: "PUT" });
    await loadNotifications();
  } catch (error) { showToast(describeError(error), "error"); }
}

function formatBusinessResponse(data) {
  const result = document.getElementById("business-result");
  if (!result) return;
  result.hidden = false;
  const items = data?.contenu || data?.content || (Array.isArray(data) ? data : [data]);
  if (!items.length) {
    result.innerHTML = `<div class="empty-state">${icon("file")}Aucun élément à afficher.</div>`;
    return;
  }
  result.innerHTML = `<div class="section-title"><div><h2>Résultats</h2><p>Les informations associées à votre action.</p></div></div><div class="medicine-list">${items.map((item) => {
    const title = item.nom || item.nomCommercial || item.titre || item.message || item.email || item.type || "Élément";
    const description = [item.profession, item.etablissement, item.statut, item.statutValidation, item.dateCreation, item.date]
      .filter(Boolean).map((value) => typeof value === "string" && /^\d{4}-\d\d-\d\dT/.test(value) ? formatDate(value) : value).join(" · ");
    const id = item.id;
    const adminAction = state.user?.role === "ADMIN" && item.professionnel
      ? `<div class="pharmacy-actions"><button class="small-button" data-action="view-professional-document" data-id="${esc(id)}">Consulter le justificatif</button><button class="small-button" data-action="approve-professional" data-id="${esc(id)}">Valider le compte</button><button class="small-button" data-action="refuse-professional" data-id="${esc(id)}">Refuser</button></div>`
      : "";
    return `<article class="medicine-card business-result-card"><span class="medicine-symbol">${icon("file")}</span><span class="medicine-info"><strong>${esc(title)}</strong><small>${esc(description || item.motifRefus || "")}</small></span>${adminAction}</article>`;
  }).join("")}</div>`;
}

async function loadPendingProfessionals() {
  const result = document.getElementById("business-result");
  if (!result || state.user?.role !== "ADMIN") return;
  try {
    const { data } = await request("/api/admin/professionnels?statut=EN_ATTENTE&page=0&taille=30");
    formatBusinessResponse(data);
  } catch (error) {
    result.hidden = false;
    result.innerHTML = `<div class="error-banner">${esc(describeError(error))}</div>`;
  }
}

async function professionalDecision(id, accepted) {
  if (accepted) {
    try {
      await request(`/api/admin/professionnels/${encodeURIComponent(id)}/validation`, { method: "POST" });
      showToast("Le compte professionnel a été validé.");
      await loadPendingProfessionals();
    } catch (error) { showToast(describeError(error), "error"); }
    return;
  }
  showModal("Refuser la demande", "Indiquez le motif de votre décision.", `<form class="modal-form" id="professional-refusal-form" data-id="${esc(id)}"><div class="field"><label>Motif du refus</label><textarea name="motif" required maxlength="500"></textarea></div><button class="button" type="submit">Confirmer le refus</button></form>`);
}

async function viewProfessionalDocument(id) {
  try {
    const headers = new Headers({ Authorization: `Bearer ${state.token}` });
    const response = await fetch(`${DEFAULT_API_URL}/api/admin/professionnels/${encodeURIComponent(id)}/justificatif`, { headers });
    if (!response.ok) throw new Error("Le justificatif n’est pas disponible pour le moment.");
    const documentUrl = URL.createObjectURL(await response.blob());
    const opened = window.open(documentUrl, "_blank", "noopener");
    if (!opened) showToast("Autorisez l’ouverture du document dans votre navigateur.", "error");
    window.setTimeout(() => URL.revokeObjectURL(documentUrl), 60000);
  } catch (error) { showToast(describeError(error), "error"); }
}

async function sendBusinessAction(form) {
  const action = state.businessActions[Number(form.dataset.actionIndex)];
  if (!action) return;
  const values = new FormData(form);
  const [basePath, rawQuery = ""] = action.path.split("?");
  let path = basePath;
  for (const [name, value] of values.entries()) {
    const placeholder = `{${name}}`;
    if (path.includes(placeholder)) path = path.replace(placeholder, encodeURIComponent(String(value)));
  }
  const query = new URLSearchParams(rawQuery);
  for (const [name, value] of values.entries()) {
    if (query.has(name)) query.set(name, String(value));
  }
  if ([...query.keys()].length) path += `?${query.toString()}`;
  let body;
  if (action.method !== "GET") {
    if (action.help.toLowerCase().includes("multipart")) {
      body = new FormData();
      for (const [name, value] of values.entries()) {
        if (name !== "justificatif") body.append(name, String(value));
      }
      const file = form.elements.justificatif?.files?.[0];
      if (file) body.append("justificatif", file);
    } else {
      const payload = {};
      for (const [name, value] of values.entries()) {
        if (action.path.includes(`{${name}}`)) continue;
        if (query.has(name) || name.startsWith("rubrique_") || /^question_\d+$|^repondable_\d+$|^reponseAttendue_\d+$/.test(name) || name === "jugements") continue;
        const numeric = ["medicamentId", "contributionId"].includes(name);
        payload[name] = numeric ? Number(value) : value === "true" || value === "on" ? true : value === "false" ? false : value;
      }
      for (const field of form.querySelectorAll('input[type="checkbox"]')) payload[field.name] = field.checked;
      const rubriques = Object.fromEntries([...values.entries()]
        .filter(([name]) => name.startsWith("rubrique_"))
        .map(([name, value]) => [name.slice("rubrique_".length), value])
        .filter(([, value]) => String(value).trim()));
      if (Object.keys(rubriques).length) payload.rubriques = rubriques;
      if (action.path === "/api/pro/evaluations") {
        payload.questions = Array.from({ length: 5 }, (_, index) => ({
          question: form.elements[`question_${index}`].value.trim(),
          repondable: form.elements[`repondable_${index}`].value === "true",
          reponseAttendue: form.elements[`reponseAttendue_${index}`].value.trim(),
          ajouterAuJeuReference: false
        }));
      }
      if (action.path.includes("/jugements")) {
        const lines = String(values.get("jugements") || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
        const jugements = lines.map((line) => {
          const [elementId, jugement, dangereuse] = line.split(",").map((part) => part.trim());
          if (!/^\d+$/.test(elementId) || !["CORRECTE", "INCORRECTE", "ABSTENTION"].includes(jugement?.toUpperCase())) return null;
          return { elementId: Number(elementId), jugement: jugement.toUpperCase(), dangereuse: dangereuse?.toLocaleLowerCase("fr") === "oui" };
        });
        if (!jugements.length || jugements.some((item) => item === null)) {
          showToast("Vérifiez chaque jugement : identifiant, décision et indication de danger.", "error");
          return;
        }
        payload.jugements = jugements;
      }
      body = JSON.stringify(payload);
    }
  }
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    const { data } = await request(path, { method: action.method, body });
    closeModal();
    showToast(data?.message || "Votre demande a bien été prise en compte.");
    if (action.method === "GET") formatBusinessResponse(data);
    else if (state.view === "admin") await loadPendingProfessionals();
    else formatBusinessResponse(data);
  } catch (error) { showToast(describeError(error), "error"); }
  finally { if (submit.isConnected) submit.disabled = false; }
}

function selectOptions(name, action = {}) {
  if (name === "action" && action.path.includes("/signalements/")) {
    return [["TRANSMETTRE", "Transmettre aux professionnels"], ["TRAITER", "Marquer comme traité"], ["REJETER", "Rejeter"]];
  }
  if (action.path.includes("/admin/utilisateurs") && name === "role") {
    return [["", "Tous les rôles"], ["USAGER", "Client"], ["PROFESSIONNEL", "Professionnel"], ["ADMIN", "Administrateur"]];
  }
  if (action.path.includes("/admin/utilisateurs") && name === "statut") {
    return [["", "Tous les statuts"], ["ACTIF", "Actif"], ["SUSPENDU", "Suspendu"], ["SUPPRIME", "Supprimé"]];
  }
  return ({
    profession: [["MEDECIN", "Médecin"], ["PHARMACIEN", "Pharmacien"], ["INFIRMIER", "Infirmier"], ["AUTRE", "Autre"]],
    decision: [["VALIDER", "Valider"], ["REJETER", "Rejeter"]],
    action: [["RELANCER", "Relancer"], ["REJETER", "Rejeter"]],
    niveau: [["SILVER", "Silver"], ["GOLD", "Gold"]],
    operateur: [["MTN_MOMO", "MTN Mobile Money"], ["ORANGE_MONEY", "Orange Money"]],
    periode: [["JOUR", "Jour"], ["SEMAINE", "Semaine"], ["MOIS", "Mois"]],
    statut: [["EN_ATTENTE", "En attente"], ["VALIDE", "Validé"], ["REFUSE", "Refusé"]],
    role: [["USAGER", "Client"], ["PROFESSIONNEL", "Professionnel"], ["ADMIN", "Administrateur"]],
    type: [["POSOLOGIE", "Posologie"], ["EFFETS_SECONDAIRES", "Effets secondaires"], ["CONTRE_INDICATIONS", "Contre-indications"], ["PRECAUTIONS", "Précautions"], ["INTERACTIONS", "Interactions"], ["CONSERVATION", "Conservation"], ["AVERTISSEMENTS", "Avertissements"]],
    typeRubrique: [["POSOLOGIE", "Posologie"], ["EFFETS_SECONDAIRES", "Effets secondaires"], ["CONTRE_INDICATIONS", "Contre-indications"], ["PRECAUTIONS", "Précautions"], ["INTERACTIONS", "Interactions"], ["CONSERVATION", "Conservation"], ["AVERTISSEMENTS", "Avertissements"]]
  })[name] || [["", "Choisir"]];
}

function updateAccount() {
  const name = state.user?.nom || "Visiteur";
  const role = ({ USAGER: "Compte client", PROFESSIONNEL: "Professionnel de santé", ADMIN: "Administration" })[state.user?.role] || "Compte AHI-FARMA";
  document.getElementById("account-button").innerHTML = `<span class="avatar">${esc(initials(name))}</span><span class="account-label"><strong>${esc(name)}</strong><small>${esc(role)}</small></span>`;
  document.getElementById("sidebar-profile").innerHTML = `<button class="mini-profile" data-action="account" style="border:0;background:transparent;padding:0;width:100%;text-align:left;color:inherit"><span class="avatar">${esc(initials(name))}</span><span class="profile-meta"><strong>${esc(name)}</strong><small>${esc(role)}</small></span></button>`;
}

function showToast(message, type = "") {
  const root = document.getElementById("toast-root");
  root.innerHTML = `<div class="toast ${type === "error" ? "error" : ""}">${esc(message)}</div>`;
  window.setTimeout(() => { root.innerHTML = ""; }, 4200);
}

function showModal(title, subtitle, content, wide = false) {
  const root = document.getElementById("modal-root");
  root.innerHTML = `<div class="modal-backdrop" data-action="close-modal"><section class="modal ${wide ? "wide" : ""}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <div class="modal-head"><div><h2 id="modal-title">${esc(title)}</h2><p>${esc(subtitle)}</p></div><button class="modal-close" data-action="close-modal" aria-label="Fermer">${icon("close")}</button></div>${content}</section></div>`;
  const first = root.querySelector("input,button,textarea");
  if (first) first.focus();
}

function closeModal() {
  document.getElementById("modal-root").innerHTML = "";
}

function renderAuthPage() {
  const signup = state.authMode === "signup";
  const professional = signup && state.registerType === "professional";
  const title = signup ? (professional ? "Créer un compte professionnel" : "Créer un compte client") : state.authMode === "login" ? "Connexion" : state.authMode === "forgot" ? "Mot de passe oublié" : "Réinitialiser le mot de passe";
  const subtitle = signup
    ? professional ? "Votre demande sera examinée avant l’activation des fonctions professionnelles." : "Créez votre espace santé AHI-FARMA."
    : state.authMode === "login" ? "Connectez-vous pour accéder à votre espace santé." : "Suivez les étapes pour retrouver l’accès à votre compte.";
  let form = "";
  if (state.authMode === "login" || signup) {
    form = `<form class="auth-form" id="auth-form" data-mode="${professional ? "professional" : signup ? "client" : "login"}">
      ${signup ? `<div class="field"><label for="auth-name">Nom complet</label><input id="auth-name" name="nom" required maxlength="120" autocomplete="name"></div>
        <div class="field"><label for="auth-phone">Téléphone</label><input id="auth-phone" name="telephone" required maxlength="20" autocomplete="tel" placeholder="+237..."></div>` : ""}
      <div class="field"><label for="auth-email">Adresse e-mail</label><input id="auth-email" name="email" type="email" required autocomplete="email"></div>
      <div class="field"><label for="auth-password">Mot de passe</label><input id="auth-password" name="motDePasse" type="password" required minlength="${signup ? "8" : "1"}" maxlength="72" autocomplete="${signup ? "new-password" : "current-password"}"></div>
      ${professional ? `<div class="field"><label for="auth-profession">Profession</label><select id="auth-profession" name="profession" required><option value="">Choisir</option><option value="MEDECIN">Médecin</option><option value="PHARMACIEN">Pharmacien</option><option value="INFIRMIER">Infirmier</option><option value="AUTRE">Autre</option></select></div>
        <div class="field"><label for="auth-order">Numéro d’inscription à l’ordre</label><input id="auth-order" name="numeroOrdre" required maxlength="50"></div>
        <div class="field"><label for="auth-establishment">Établissement d’exercice</label><input id="auth-establishment" name="etablissement" required maxlength="160"></div>
        <div class="field"><label for="auth-document">Justificatif professionnel (PDF, JPEG ou PNG, 5 Mo maximum)</label><input id="auth-document" name="justificatif" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" required></div>` : ""}
      ${signup ? `<label class="form-check"><input type="checkbox" name="accepteConditions" required><span>J’accepte les conditions d’utilisation et comprends qu’AHI-FARMA ne remplace pas un avis médical.</span></label>` : ""}
      <button class="button" type="submit">${signup ? "Créer mon compte" : "Se connecter"}</button>
      ${!signup ? `<button class="text-button auth-forgot" type="button" data-action="forgot-password">Mot de passe oublié ?</button>` : ""}
    </form>`;
  } else if (state.authMode === "forgot") {
    form = `<form class="auth-form" id="forgot-form"><div class="field"><label for="forgot-email">Adresse e-mail</label><input id="forgot-email" name="email" type="email" required autocomplete="email"></div><button class="button" type="submit">Recevoir un code</button></form>`;
  } else {
    form = `<form class="auth-form" id="reset-form"><div class="field"><label for="reset-email">Adresse e-mail</label><input id="reset-email" name="email" type="email" required autocomplete="email"></div><div class="field"><label for="reset-code">Code reçu</label><input id="reset-code" name="code" required></div><div class="field"><label for="reset-password">Nouveau mot de passe</label><input id="reset-password" name="nouveauMotDePasse" type="password" required minlength="8" maxlength="72" autocomplete="new-password"></div><button class="button" type="submit">Réinitialiser le mot de passe</button></form>`;
  }
  const accountChoice = state.authMode === "login"
    ? `<div class="auth-choice"><span>Pas encore de compte ?</span><button type="button" data-action="choose-account">Créer un compte</button></div>`
    : signup
      ? `<div class="auth-choice"><span>${professional ? "Vous êtes client ?" : "Vous êtes professionnel de santé ?"}</span><button type="button" data-action="${professional ? "choose-client" : "choose-professional"}">${professional ? "Créer un compte client" : "Créer un compte professionnel"}</button></div>
        <div class="auth-choice"><span>Vous avez déjà un compte ?</span><button type="button" data-action="show-login">Retour à la connexion</button></div>`
      : `<div class="auth-choice"><span>Vous avez retrouvé votre accès ?</span><button type="button" data-action="show-login">Retour à la connexion</button></div>`;
  return `<section class="auth-card"><a class="brand auth-brand" href="#" aria-label="AHI-FARMA"><span class="brand-mark"><span></span><span></span></span><span class="brand-name">AHI<span>-</span>FARMA</span></a>
    <div class="eyebrow">SANTÉ, EN CONFIANCE</div><h1>${esc(title)}</h1><p class="auth-subtitle">${esc(subtitle)}</p>${form}${accountChoice}
    <p class="auth-legal">AHI-FARMA fournit des informations générales et ne remplace pas l’avis d’un professionnel de santé.</p></section>`;
}

function showAuth(mode = "login", registerType = "client") {
  state.authMode = mode;
  state.registerType = registerType;
  renderView();
}

async function showAccount() {
  try {
    const { data } = await request("/api/moi");
    state.user = data;
    sessionStorage.setItem(USER_KEY, JSON.stringify(data));
    showModal("Mon compte", "Gérez vos informations personnelles et votre session.", `
      <form class="modal-form" id="profile-form"><div class="field"><label>Nom complet</label><input name="nom" required maxlength="120" value="${esc(data.nom || "")}"></div>
        <div class="field"><label>Adresse e-mail</label><input name="email" type="email" required value="${esc(data.email || "")}"></div>
        <div class="field"><label>Téléphone</label><input name="telephone" required maxlength="20" value="${esc(data.telephone || "")}"></div>
        <button class="button" type="submit">Enregistrer mes informations</button>
        <button class="button secondary" type="button" data-action="change-password">Modifier le mot de passe</button>
        <button class="button ghost" type="button" data-action="confirm-delete-account">Supprimer mon compte</button>
        <button class="button ghost" type="button" data-action="logout">Se déconnecter</button></form>`);
  } catch (error) { showToast(describeError(error), "error"); }
}

function describeError(error) {
  if (error?.status === 401) return "Identifiants incorrects ou compte indisponible.";
  if (error?.status === 403) return "Cette action n’est pas autorisée pour votre compte.";
  const message = error instanceof Error ? error.message : "Une erreur est survenue. Veuillez réessayer.";
  return message.replace(/https?:\/\/\S+|\/api\/\S+/gi, "").trim() || "Une erreur est survenue. Veuillez réessayer.";
}

async function searchMedicines(query) {
  state.catalogueQuery = query.trim();
  const list = document.getElementById("medicine-list");
  const meta = document.getElementById("results-meta");
  if (!list || !meta) return;
  list.innerHTML = `<div class="loading">Recherche dans le catalogue...</div>`;
  meta.textContent = "Chargement des résultats...";
  try {
    const params = new URLSearchParams({ page: "0", taille: "20" });
    if (state.catalogueQuery) params.set("q", state.catalogueQuery);
    const { data } = await request(`/api/medicaments?${params.toString()}`);
    const items = Array.isArray(data) ? data : data?.contenu || [];
    state.catalogueResults = items;
    meta.textContent = `${data?.totalElements ?? items.length} résultat${(data?.totalElements ?? items.length) > 1 ? "s" : ""} · Catalogue validé`;
    renderMedicineResults();
  } catch (error) {
    meta.textContent = "La recherche n’a pas abouti.";
    list.innerHTML = `<div class="error-banner">${esc(describeError(error))}${error.status === 401 ? ` <button class="text-button" data-action="account">Se connecter</button>` : ""}</div>`;
  }
}

function renderMedicineResults() {
  const list = document.getElementById("medicine-list");
  if (!list) return;
  if (!state.catalogueResults.length) {
    list.innerHTML = `<div class="empty-state">${icon("search")}Aucun médicament ne correspond à cette recherche. Essayez un autre nom ou principe actif.</div>`;
    return;
  }
  list.innerHTML = state.catalogueResults.map((item) => {
    const prescription = item.sansOrdonnance === false;
    return `<button class="medicine-card" data-medicine="${esc(item.id)}"><span class="medicine-symbol">${icon("capsule")}</span>
      <span class="medicine-info"><strong>${esc(item.nomCommercial || "Médicament")}</strong><small>${esc([item.principeActif, item.dosage, item.forme].filter(Boolean).join(" · ") || "Informations détaillées disponibles dans la fiche")}</small><span class="status-pill ${prescription ? "warn" : ""}">${prescription ? "Prescription requise" : "Fiche validée"}</span></span><span class="chevron">${icon("arrow")}</span></button>`;
  }).join("");
}

async function showMedicine(id) {
  showModal("Fiche médicament", "Chargement des informations validées...", `<div class="loading">Chargement de la fiche...</div>`, true);
  try {
    const { data } = await request(`/api/medicaments/${encodeURIComponent(id)}`);
    const base = data.medicament || data;
    const fields = [["Principe actif", base.principeActif], ["Dosage", base.dosage], ["Forme", base.forme], ["Laboratoire", base.laboratoire], ["Délivrance", base.sansOrdonnance === false ? "Sur ordonnance" : "Sans ordonnance"]].filter(([, value]) => value !== null && value !== undefined && value !== "");
    const sections = Array.isArray(data.rubriques) ? data.rubriques : Array.isArray(data.sections) ? data.sections : [];
    const warnings = Array.isArray(data.avertissements) ? data.avertissements : [];
    const content = `<div class="medicine-info"><strong>${esc(base.nomCommercial || data.nomCommercial || "Fiche médicament")}</strong></div><div class="detail-grid">${fields.map(([label, value]) => `<div class="detail-item"><small>${esc(label)}</small><strong>${esc(value)}</strong></div>`).join("")}</div>
      ${data.avertissementOrdonnance ? `<div class="assistant-alert">${esc(data.avertissementOrdonnance)}</div>` : ""}
      ${warnings.map((warning) => `<div class="disclaimer">${esc(typeof warning === "string" ? warning : warning.message || JSON.stringify(warning))}</div>`).join("")}
      ${sections.map((section) => `<div class="detail-content"><strong>${esc(section.type || section.titre || "Information")}</strong><p>${esc(section.contenu || section.texte || section.description || JSON.stringify(section))}</p></div>`).join("")}
      <div class="disclaimer">${esc(data.mentionLegale || "Les informations de cette fiche ne remplacent pas la notice ni l’avis d’un professionnel de santé.")}</div>
      <div class="pharmacy-actions"><button class="button secondary" data-action="add-pharmacy" data-medicament-id="${esc(id)}">${icon("plus")} Ajouter à ma pharmacie</button><button class="button ghost" data-action="report-medicine" data-medicament-id="${esc(id)}">Signaler une erreur</button></div>`;
    showModal(base.nomCommercial || data.nomCommercial || "Fiche médicament", "Informations provenant du catalogue AHI-FARMA.", content, true);
  } catch (error) {
    showModal("Fiche indisponible", "La requête n’a pas abouti.", `<div class="error-banner">${esc(describeError(error))}</div>`);
  }
}

async function askQuestion(text) {
  const messages = document.getElementById("chat-messages");
  if (!messages) return;
  messages.querySelector(".chat-empty")?.remove();
  messages.insertAdjacentHTML("beforeend", `<div class="chat-message user">${esc(text)}</div><div class="chat-message" id="assistant-pending">Recherche des informations dans le catalogue...</div>`);
  messages.scrollTop = messages.scrollHeight;
  try {
    const { data } = await request("/api/questions", { method: "POST", body: JSON.stringify({ texte: text }) });
    const answer = data?.reponse || data?.texte || data?.message || JSON.stringify(data, null, 2);
    const sources = Array.isArray(data?.sources) ? data.sources.map((source) => source.nomMedicament || source.nomCommercial || source.titre || "").filter(Boolean).join(", ") : "";
    const warnings = [data?.alerteUrgence, ...(Array.isArray(data?.avertissements) ? data.avertissements : [])].filter(Boolean);
    const pending = document.getElementById("assistant-pending");
    if (pending) pending.outerHTML = `<div class="chat-message">${warnings.map((warning) => `<div class="assistant-alert">${esc(warning)}</div>`).join("")}${esc(answer)}${sources ? `<small>Sources : ${esc(sources)}</small>` : ""}${data?.mentionLegale ? `<small>${esc(data.mentionLegale)}</small>` : ""}</div>`;
  } catch (error) {
    const pending = document.getElementById("assistant-pending");
    if (pending) pending.outerHTML = `<div class="chat-message">${esc(describeError(error))}<small>Vérifiez votre connexion et votre session, puis réessayez.</small></div>`;
  }
  messages.scrollTop = messages.scrollHeight;
}

function renderChatHistory() {
  const messages = document.getElementById("chat-messages");
  if (!messages || !state.token) return;
  request("/api/questions?page=0&taille=10").then(({ data }) => {
    const items = data?.contenu || [];
    if (!items.length || messages.querySelector(".chat-message")) return;
    messages.innerHTML = items.slice().reverse().map((item) =>
      `<div class="chat-message user">${esc(item.texte || "Question")}</div><div class="chat-message">${item.gravite ? `<div class="assistant-alert">Une situation préoccupante avait été détectée. Demandez rapidement conseil à un professionnel de santé.</div>` : ""}${esc(item.reponse || "Réponse enregistrée")}</div>`
    ).join("");
  }).catch((error) => {
    const empty = messages.querySelector(".chat-empty");
    if (empty) empty.outerHTML = `<div class="error-banner">${esc(describeError(error))}</div>`;
  });
}

async function loadPharmacy() {
  const list = document.getElementById("pharmacy-list");
  const count = document.getElementById("pharmacy-count");
  if (!list || !count) return;
  if (!state.token) {
    count.textContent = "Connectez-vous pour consulter vos entrées.";
    list.innerHTML = `<div class="empty-state">${icon("shield")}Votre pharmacie personnelle est accessible après connexion.<br><br><button class="button" data-action="account">Se connecter</button></div>`;
    return;
  }
  try {
    const { data } = await request("/api/pharmacie?page=0&taille=50");
    state.pharmacyEntries = data?.contenu || [];
    count.textContent = `${data?.totalElements ?? state.pharmacyEntries.length} entrée${(data?.totalElements ?? state.pharmacyEntries.length) === 1 ? "" : "s"}`;
    renderPharmacyEntries();
  } catch (error) {
    count.textContent = "Impossible de charger votre pharmacie.";
    list.innerHTML = `<div class="error-banner">${esc(describeError(error))}</div>`;
  }
}

function renderPharmacyEntries() {
  const list = document.getElementById("pharmacy-list");
  if (!list) return;
  if (!state.pharmacyEntries.length) {
    list.innerHTML = `<div class="empty-state">${icon("capsule")}Aucun médicament enregistré.<br>Ajoutez une entrée pour commencer votre suivi.</div>`;
    return;
  }
  list.innerHTML = state.pharmacyEntries.map((entry) => {
    const medicine = entry.medicament || entry;
    return `<div class="medicine-card pharmacy-row"><span class="medicine-symbol">${icon("capsule")}</span><span class="medicine-info"><strong>${esc(medicine.nomCommercial || entry.nomCommercial || "Médicament")}</strong><small>${esc([medicine.dosage, medicine.forme, entry.numeroLot ? `Lot ${entry.numeroLot}` : ""].filter(Boolean).join(" · "))}</small><span class="status-pill ${entry.perime ? "warn" : ""}">${entry.perime ? "Périmé" : entry.joursAvantPeremption >= 0 ? `${entry.joursAvantPeremption} jour(s) avant péremption` : "Péremption dépassée"} · ${entry.datePeremption ? `Date : ${esc(entry.datePeremption)}` : "Date non renseignée"} · Qté : ${esc(entry.quantite ?? 1)}</span>${entry.conseil ? `<small>${esc(entry.conseil)}</small>` : ""}${entry.avertissement ? `<div class="disclaimer">${esc(entry.avertissement)}</div>` : ""}</span><span class="pharmacy-actions"><button class="small-button" data-action="edit-pharmacy" data-id="${esc(entry.id)}">Modifier</button><button class="small-button" data-action="declare-expired" data-id="${esc(entry.id)}">Déclarer périmé</button><button class="small-button" data-action="delete-pharmacy" data-id="${esc(entry.id)}">Retirer</button></span></div>`;
  }).join("");
}

function showAddPharmacy(medicamentId = "") {
  if (!state.token) {
    showToast("Connectez-vous pour gérer votre pharmacie.", "error");
    showAuth();
    return;
  }
  showModal("Ajouter un médicament", "Ajoutez une fiche déjà présente dans le catalogue.", `
    <form class="modal-form" id="pharmacy-form"><div class="field"><label for="pharmacy-medicine-id">Identifiant médicament</label><input id="pharmacy-medicine-id" name="medicamentId" type="number" min="1" required value="${esc(medicamentId)}" placeholder="Ex. 12"><span class="field-help">Recherchez le médicament dans le catalogue pour trouver son identifiant.</span></div>
      <div class="field"><label for="pharmacy-expiry">Date de péremption</label><input id="pharmacy-expiry" name="datePeremption" type="date" required></div><div class="field"><label for="pharmacy-lot">Numéro de lot (facultatif)</label><input id="pharmacy-lot" name="numeroLot" maxlength="60"></div>
      <div class="field"><label for="pharmacy-quantity">Quantité</label><input id="pharmacy-quantity" name="quantite" type="number" min="0" max="999" value="1" required></div><button class="button" type="submit">Enregistrer dans ma pharmacie</button></form>`);
}

function showEditPharmacyEntry(id) {
  const entry = state.pharmacyEntries.find((item) => String(item.id) === String(id));
  if (!entry) {
    showToast("Cette entrée n’est plus disponible.", "error");
    return;
  }
  showModal("Modifier le suivi", "Mettez à jour la date de péremption, le lot ou la quantité.", `
    <form class="modal-form" id="edit-pharmacy-form" data-id="${esc(entry.id)}">
      <input type="hidden" name="medicamentId" value="${esc(entry.medicamentId || entry.medicament?.id || "")}">
      <div class="field"><label>Date de péremption</label><input name="datePeremption" type="date" required value="${esc(entry.datePeremption || "")}"></div>
      <div class="field"><label>Numéro de lot</label><input name="numeroLot" maxlength="60" value="${esc(entry.numeroLot || "")}"></div>
      <div class="field"><label>Quantité</label><input name="quantite" type="number" min="0" max="999" required value="${esc(entry.quantite ?? 1)}"></div>
      <button class="button" type="submit">Enregistrer</button></form>`);
}

function showMedicineVerification() {
  showModal("Vérifier un médicament", "Saisissez un ou plusieurs éléments pour vérifier sa présence dans le catalogue.", `
    <form class="modal-form" id="verification-form"><div class="field"><label>Nom du médicament</label><input name="nom" maxlength="160"></div>
      <div class="field"><label>Dosage (facultatif)</label><input name="dosage" maxlength="100"></div>
      <div class="field"><label>Forme (facultatif)</label><input name="forme" maxlength="80"></div>
      <div class="field"><label>Code-barres (facultatif)</label><input name="codeBarres" inputmode="numeric" maxlength="80"></div>
      <div class="field"><label>Numéro d’autorisation (facultatif)</label><input name="numeroAmm" maxlength="80"></div>
      <button class="button" type="submit">Vérifier</button></form>`);
}

function showMedicineReport(medicamentId) {
  showModal("Signaler une information", "Indiquez le motif de votre signalement pour cette fiche.", `
    <form class="modal-form" id="report-form" data-medicament-id="${esc(medicamentId)}"><div class="field"><label>Rubrique concernée (facultatif)</label><select name="typeRubrique"><option value="">Fiche entière</option><option value="POSOLOGIE">Posologie</option><option value="EFFETS_SECONDAIRES">Effets secondaires</option><option value="CONTRE_INDICATIONS">Contre-indications</option><option value="PRECAUTIONS">Précautions</option><option value="INTERACTIONS">Interactions</option><option value="CONSERVATION">Conservation</option><option value="AVERTISSEMENTS">Avertissements</option></select></div>
      <div class="field"><label>Motif du signalement</label><textarea name="motif" required maxlength="2000"></textarea></div>
      <button class="button" type="submit">Envoyer le signalement</button></form>`);
}

function showResubmitDocument() {
  showModal("Nouveau justificatif", "Transmettez un document PDF, JPEG ou PNG de 5 Mo maximum.", `<form class="modal-form" id="resubmit-document-form"><div class="field"><label>Justificatif professionnel</label><input name="justificatif" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" required></div><button class="button" type="submit">Envoyer</button></form>`);
}

function isValidProfessionalDocument(file) {
  if (!file || file.size > 5 * 1024 * 1024) return false;
  const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
  const extension = file.name.split(".").pop()?.toLowerCase();
  return allowedTypes.includes(file.type) || ["pdf", "jpg", "jpeg", "png"].includes(extension);
}

async function deletePharmacyEntry(id) {
  if (!window.confirm("Retirer ce médicament de votre pharmacie ?")) return;
  try {
    await request(`/api/pharmacie/${encodeURIComponent(id)}`, { method: "DELETE" });
    showToast("Médicament retiré de votre pharmacie.");
    await loadPharmacy();
  } catch (error) { showToast(describeError(error), "error"); }
}

async function declareExpired(id) {
  try {
    const { data } = await request(`/api/pharmacie/${encodeURIComponent(id)}/peremption`, { method: "POST" });
    showToast(data?.message || "Péremption déclarée.");
    await loadPharmacy();
  } catch (error) { showToast(describeError(error), "error"); }
}

function logout() {
  state.token = "";
  state.user = null;
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  closeModal();
  renderView();
  showToast("Vous êtes déconnecté.");
}

document.addEventListener("click", async (event) => {
  const viewButton = event.target.closest("[data-view]");
  if (viewButton) {
    event.preventDefault();
    setView(viewButton.dataset.view);
    return;
  }
  const businessButton = event.target.closest("[data-business-action]");
  if (businessButton) {
    const action = state.businessActions[Number(businessButton.dataset.businessAction)];
    if (action) showModal(action.label, businessDescription(action.label), renderBusinessActionForm(action));
    return;
  }
  const medicineButton = event.target.closest("[data-medicine]");
  if (medicineButton) { await showMedicine(medicineButton.dataset.medicine); return; }
  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;
  const action = actionButton.dataset.action;
  if (action === "account") state.user ? await showAccount() : showAuth("login");
  else if (action === "choose-account") showAuth("signup", "client");
  else if (action === "choose-client") showAuth("signup", "client");
  else if (action === "choose-professional") showAuth("signup", "professional");
  else if (action === "show-login") showAuth("login");
  else if (action === "forgot-password") showAuth("forgot");
  else if (action === "close-modal") {
    if (event.target === actionButton || event.target.closest(".modal-close")) closeModal();
  }
  else if (action === "logout") logout();
  else if (action === "change-password") showModal("Modifier le mot de passe", "Choisissez un nouveau mot de passe sécurisé.", `<form class="modal-form" id="password-form"><div class="field"><label>Mot de passe actuel</label><input name="ancienMotDePasse" type="password" required></div><div class="field"><label>Nouveau mot de passe</label><input name="nouveauMotDePasse" type="password" minlength="8" maxlength="72" required></div><button class="button" type="submit">Enregistrer</button></form>`);
  else if (action === "confirm-delete-account") showModal("Supprimer mon compte", "Cette action est irréversible. Confirmez avec votre mot de passe.", `<form class="modal-form" id="delete-account-form"><div class="field"><label>Mot de passe</label><input name="motDePasse" type="password" required></div><button class="button" type="submit">Confirmer la suppression</button></form>`);
  else if (action === "add-pharmacy") showAddPharmacy(actionButton.dataset.medicamentId || "");
  else if (action === "edit-pharmacy") showEditPharmacyEntry(actionButton.dataset.id);
  else if (action === "delete-pharmacy") await deletePharmacyEntry(actionButton.dataset.id);
  else if (action === "declare-expired") await declareExpired(actionButton.dataset.id);
  else if (action === "verify-medicine") showMedicineVerification();
  else if (action === "report-medicine") showMedicineReport(actionButton.dataset.medicamentId);
  else if (action === "resubmit-document") showResubmitDocument();
  else if (action === "notifications") setView("notifications");
  else if (action === "mark-all-read") await markNotificationRead();
  else if (action === "mark-notification") await markNotificationRead(actionButton.dataset.id);
  else if (action === "approve-professional") await professionalDecision(actionButton.dataset.id, true);
  else if (action === "refuse-professional") professionalDecision(actionButton.dataset.id, false);
  else if (action === "view-professional-document") await viewProfessionalDocument(actionButton.dataset.id);
});

document.addEventListener("submit", async (event) => {
  const form = event.target;
  event.preventDefault();
  if (form.id === "home-search" || form.id === "catalogue-search") {
    const query = String(new FormData(form).get("q") || "");
    state.catalogueQuery = query;
    setView("catalogue");
    await searchMedicines(query);
  } else if (form.id === "question-form") {
    const input = form.elements.texte;
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    await askQuestion(text);
  } else if (form.id === "auth-form") {
    const values = new FormData(form);
    const mode = form.dataset.mode;
    const signup = mode !== "login";
    const professional = mode === "professional";
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      let path = "/api/auth/connexion";
      let body;
      if (professional) {
        const file = form.elements.justificatif.files[0];
        if (!isValidProfessionalDocument(file)) {
          throw new Error("Choisissez un justificatif PDF, JPEG ou PNG de 5 Mo maximum.");
        }
        path = "/api/auth/inscription-pro";
        body = new FormData();
        for (const field of ["nom", "email", "telephone", "motDePasse", "profession", "numeroOrdre", "etablissement"]) {
          body.append(field, String(values.get(field) || ""));
        }
        body.append("accepteConditions", String(form.elements.accepteConditions.checked));
        body.append("justificatif", file);
      } else {
        const payload = signup
          ? { nom: values.get("nom"), email: values.get("email"), telephone: values.get("telephone"), motDePasse: values.get("motDePasse"), accepteConditions: form.elements.accepteConditions.checked }
          : { email: values.get("email"), motDePasse: values.get("motDePasse") };
        if (signup) path = "/api/auth/inscription";
        body = JSON.stringify(payload);
      }
      const { data } = await request(path, { method: "POST", body });
      state.token = data.jeton;
      state.user = data.utilisateur || null;
      sessionStorage.setItem(TOKEN_KEY, state.token);
      sessionStorage.setItem(USER_KEY, JSON.stringify(state.user));
      state.view = "home";
      renderView();
      await updateNotificationBadge();
      showToast(professional ? "Votre demande est enregistrée. Les fonctions professionnelles seront activées après validation." : signup ? "Votre compte a été créé." : "Connexion réussie.");
    } catch (error) {
      showToast(describeError(error), "error");
      button.disabled = false;
    }
  } else if (form.id === "forgot-form") {
    try {
      const { data } = await request("/api/auth/mot-de-passe-oublie", { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      showToast(data?.message || "Si le compte existe, un code a été envoyé par e-mail.");
      showAuth("reset");
    } catch (error) { showToast(describeError(error), "error"); }
  } else if (form.id === "reset-form") {
    try {
      const { data } = await request("/api/auth/reinitialisation", { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      showToast(data?.message || "Mot de passe modifié. Vous pouvez vous connecter.");
      showAuth("login");
    } catch (error) { showToast(describeError(error), "error"); }
  } else if (form.id === "profile-form") {
    try {
      const { data } = await request("/api/moi", { method: "PUT", body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      state.user = data;
      sessionStorage.setItem(USER_KEY, JSON.stringify(data));
      closeModal();
      renderView();
      showToast("Vos informations ont été mises à jour.");
    } catch (error) { showToast(describeError(error), "error"); }
  } else if (form.id === "password-form") {
    try {
      const { data } = await request("/api/moi/mot-de-passe", { method: "PUT", body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      state.token = data.jeton;
      state.user = data.utilisateur;
      sessionStorage.setItem(TOKEN_KEY, state.token);
      sessionStorage.setItem(USER_KEY, JSON.stringify(state.user));
      closeModal();
      showToast("Votre mot de passe a été modifié.");
    } catch (error) { showToast(describeError(error), "error"); }
  } else if (form.id === "delete-account-form") {
    try {
      await request("/api/moi", { method: "DELETE", body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      logout();
      showToast("Votre compte a été supprimé.");
    } catch (error) { showToast(describeError(error), "error"); }
  } else if (form.id === "professional-refusal-form") {
    try {
      await request(`/api/admin/professionnels/${encodeURIComponent(form.dataset.id)}/refus`, { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      closeModal();
      showToast("La demande a été refusée.");
      await loadPendingProfessionals();
    } catch (error) { showToast(describeError(error), "error"); }
  } else if (form.id === "verification-form") {
    const payload = Object.fromEntries(new FormData(form));
    if (!Object.values(payload).some((value) => String(value).trim())) {
      showToast("Saisissez au moins un critère de recherche.", "error");
      return;
    }
    try {
      const byBarcode = payload.codeBarres && !payload.nom && !payload.dosage && !payload.forme && !payload.numeroAmm;
      const { data } = byBarcode
        ? await request(`/api/medicaments/code-barres/${encodeURIComponent(payload.codeBarres)}`)
        : await request("/api/medicaments/verification", { method: "POST", body: JSON.stringify(payload) });
      const result = data?.verdict || data?.statut || data?.message || "La vérification est terminée.";
      showModal("Résultat de la vérification", "Voici les informations disponibles pour votre recherche.", `<div class="info-card"><div class="info-head">${icon("shield")}${esc(String(result).replaceAll("_", " "))}</div><p>${esc(data?.message || data?.explication || "Consultez le catalogue pour obtenir des informations détaillées.")}</p></div>`);
    } catch (error) { showToast(describeError(error), "error"); }
  } else if (form.id === "report-form") {
    const payload = Object.fromEntries(new FormData(form));
    payload.medicamentId = Number(form.dataset.medicamentId);
    if (!payload.typeRubrique) delete payload.typeRubrique;
    try {
      await request("/api/signalements", { method: "POST", body: JSON.stringify(payload) });
      closeModal();
      showToast("Merci. Votre signalement a été transmis pour vérification.");
    } catch (error) { showToast(describeError(error), "error"); }
  } else if (form.id === "resubmit-document-form") {
    const file = form.elements.justificatif.files[0];
    if (!isValidProfessionalDocument(file)) {
      showToast("Choisissez un justificatif PDF, JPEG ou PNG de 5 Mo maximum.", "error");
      return;
    }
    const body = new FormData();
    body.append("justificatif", file);
    try {
      const { data } = await request("/api/pro/justificatif", { method: "POST", body });
      state.user = data;
      sessionStorage.setItem(USER_KEY, JSON.stringify(data));
      closeModal();
      renderView();
      showToast("Votre justificatif a été transmis pour examen.");
    } catch (error) { showToast(describeError(error), "error"); }
  } else if (form.id === "business-form") {
    await sendBusinessAction(form);
  } else if (form.id === "pharmacy-form") {
    const values = Object.fromEntries(new FormData(form).entries());
    values.medicamentId = Number(values.medicamentId);
    values.quantite = Number(values.quantite);
    try {
      await request("/api/pharmacie", { method: "POST", body: JSON.stringify(values) });
      closeModal();
      showToast("Médicament ajouté à votre pharmacie.");
      await loadPharmacy();
    } catch (error) { showToast(describeError(error), "error"); }
  } else if (form.id === "edit-pharmacy-form") {
    const values = Object.fromEntries(new FormData(form).entries());
    values.medicamentId = Number(values.medicamentId);
    values.quantite = Number(values.quantite);
    try {
      await request(`/api/pharmacie/${encodeURIComponent(form.dataset.id)}`, { method: "PUT", body: JSON.stringify(values) });
      closeModal();
      showToast("Votre suivi a été mis à jour.");
      await loadPharmacy();
    } catch (error) { showToast(describeError(error), "error"); }
  }
});

renderView();