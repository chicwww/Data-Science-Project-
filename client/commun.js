// ============================================================
// Fonctions communes à toutes les pages
// ============================================================

// Demande des données au serveur (une route de l'API) et renvoie le JSON reçu
async function chargerJSON(url) {
  const res = await fetch(url);
  const data = await res.json();
  // Une réponse 400, 404 ou 500 contient { error: "..." } : on la signale au lieu de l'afficher comme des données
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status} sur ${url}`);
  console.log(`Données reçues de ${url} :`, data);   // visible dans F12 > Console
  return data;
}

// Protège un texte avant de l'insérer dans le HTML (évite d'interpréter < > & comme du code)
function esc(texte) {
  return String(texte ?? "").replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// Transforme "2026-09-01" en "sept. 2026" (et une date vide en "aujourd'hui")
function moisAnnee(dateTexte) {
  if (!dateTexte) return "aujourd'hui";
  const [annee, mois] = dateTexte.split("-");
  const noms = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  return `${noms[Number(mois) - 1]} ${annee}`;
}

// Texte lu seulement par les lecteurs d'écran : prévient qu'un lien ouvre un nouvel onglet
const NOUVEL_ONGLET = `<span class="masque"> (s'ouvre dans un nouvel onglet)</span>`;

// Captures d'écran d'une preuve : la première en grand, les autres en vignettes.
// Un clic ouvre l'image en taille réelle dans un nouvel onglet.
function imagesPreuve(images, titre) {
  if (!images || images.length === 0) return "";
  return `<div class="captures">${images.map((im, i) => `
    <a href="/preuves/${esc(im.fichier)}" target="_blank" class="${i === 0 ? "principale" : "vignette"}">
      <img src="/preuves/${esc(im.fichier)}" alt="${esc(im.legende ?? titre)}" loading="lazy">
      ${im.legende ? `<span class="petit secondaire">${esc(im.legende)}</span>` : ""}${NOUVEL_ONGLET}
    </a>`).join("")}</div>`;
}

// Pastille d'auto-évaluation d'un AC (Acquis, En cours d'acquisition)
function pastille(etat, prefixe = "") {
  if (!etat) return "";
  const classe = etat === "Acquis" ? "acquis" : "en-cours";
  return `<span class="pastille ${classe}">${esc(prefixe + etat)}</span>`;
}

// Message d'erreur affiché dans une zone de la page quand le serveur ne répond pas
function afficherErreur(zone, message = "Impossible de charger les données. Vérifiez que le serveur est lancé.") {
  zone.innerHTML = `<p class="erreur" role="alert">${esc(message)}</p>`;
}

// Chart.js vient d'un CDN : sans connexion Internet, il n'est pas chargé.
// On l'écrit à la place du graphique au lieu de laisser une erreur bloquer le reste de la page.
function graphiquePossible(canvas) {
  if (window.Chart) return true;
  afficherErreur(canvas.parentElement, "Graphique indisponible : la bibliothèque Chart.js n'a pas pu être chargée (connexion Internet ?).");
  return false;
}

// Le gris clair des graphiques (#CBD2DB) est peu visible sur fond blanc (contraste 1,5:1) :
// les barres de cette couleur reçoivent un contour plus foncé (3:1), pour que leur forme se voie.
const GRIS_CLAIR = "#CBD2DB";
const CONTOUR_GRIS = "#8A94A3";

// Réglages communs des graphiques : nombres au format français (1 200 et non 1,200) et police du site
if (window.Chart) {
  Chart.defaults.locale = "fr-FR";
  Chart.defaults.font.family = '"Figtree", system-ui, sans-serif';
  Chart.defaults.color = "#4A5361";
}
