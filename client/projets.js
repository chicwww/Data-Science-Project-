// ============================================================
// Page Projets : liste filtrée par le serveur, détail d'un projet,
// graphique du nombre de projets par technologie
// ============================================================

const choixTechno = document.getElementById("filtre-techno");
const choixType = document.getElementById("filtre-type");
let graphiqueTechnos;   // gardé pour surligner la technologie filtrée

// ---------- 1. Liste des projets (les filtres passent dans l'URL) ----------
async function chargerProjets() {
  surlignerTechno();
  // Paramètres de requête : /api/projets?type=...&techno=...
  const parametres = new URLSearchParams();
  if (choixType.value) parametres.append("type", choixType.value);
  if (choixTechno.value) parametres.append("techno", choixTechno.value);
  // Les filtres sont aussi écrits dans l'adresse de la page : une vue filtrée peut être partagée
  history.replaceState(null, "", parametres.toString() ? `?${parametres}` : location.pathname);

  const liste = document.getElementById("liste-projets");
  const compteur = document.getElementById("nb-projets");   // annoncé aux lecteurs d'écran (aria-live)
  compteur.textContent = "";
  liste.setAttribute("aria-busy", "true");
  liste.innerHTML = `<p class="secondaire">Chargement des projets…</p>`;
  let projets;
  try {
    projets = await chargerJSON(`/api/projets?${parametres}`);
  } catch (err) {
    console.error(err);
    afficherErreur(liste, "Impossible de charger les projets. Vérifiez que le serveur est lancé.");
    return;
  } finally {
    liste.removeAttribute("aria-busy");
  }

  compteur.textContent = `${projets.length} projet${projets.length > 1 ? "s" : ""} affiché${projets.length > 1 ? "s" : ""}`
    + (choixTechno.value || choixType.value ? " avec ces filtres" : "");
  if (projets.length === 0) {
    liste.innerHTML = `<p class="secondaire">Aucun projet ne correspond à ces filtres.</p>`;
    return;
  }
  liste.innerHTML = projets.map(p => `
    <article class="carte">
      <p class="secondaire petit">${esc(p.type)} · ${esc(p.annee ?? "année à confirmer")}${p.code_sae ? " · " + esc(p.code_sae) : ""}</p>
      <h3>${esc(p.titre)}</h3>
      <p class="secondaire petit">${esc(p.technologies ?? "")}</p>
      <button class="filtre" data-id="${p.id_projet}">Voir le détail</button>
    </article>`).join("");

  liste.querySelectorAll("button[data-id]").forEach(b =>
    b.addEventListener("click", () => chargerDetail(b.dataset.id)));
}

// La barre de la technologie choisie dans le filtre passe en rouge, les autres en gris
function surlignerTechno() {
  if (!graphiqueTechnos) return;
  const choisie = choixTechno.value;
  const misEnAvant = graphiqueTechnos.data.labels.map(nom => !choisie || nom === choisie);
  graphiqueTechnos.data.datasets[0].backgroundColor = misEnAvant.map(oui => oui ? "#D93A22" : GRIS_CLAIR);
  graphiqueTechnos.data.datasets[0].borderColor = misEnAvant.map(oui => oui ? "#D93A22" : CONTOUR_GRIS);
  graphiqueTechnos.data.datasets[0].borderWidth = 1;
  graphiqueTechnos.update();
}

// ---------- 2. Détail d'un projet : route /api/projet/:id ----------
async function chargerDetail(id) {
  const zone = document.getElementById("detail-projet");
  zone.hidden = false;
  let p;
  try {
    p = await chargerJSON(`/api/projet/${id}`);
  } catch (err) {
    // Projet supprimé, identifiant faux ou serveur arrêté : message dans la zone au lieu d'une erreur muette
    console.error(err);
    afficherErreur(zone, `Impossible d'afficher ce projet : ${err.message}.`);
    return;
  }
  zone.innerHTML = `
    <button class="filtre fermer" id="fermer-detail" aria-label="Fermer le détail du projet">Fermer</button>
    <h2 tabindex="-1">${esc(p.titre)}</h2>
    <p class="secondaire">${esc(p.description)}</p>
    <p>${p.technologies.map(t => `<span class="etiquette">${esc(t.nom)}</span>`).join("")}</p>
    <h3>Apprentissages critiques démontrés</h3>
    ${p.preuves.length === 0 ? `<p class="secondaire">Aucune preuve pour l'instant.</p>` :
      `<div class="grille">${p.preuves.map(pr => `
        <div class="carte preuve">
          ${imagesPreuve(pr.images, pr.titre)}
          <p class="secondaire petit"><strong>${esc(pr.code_ac)}</strong> · ${esc(pr.intitule_ac)}</p>
          <h3>${esc(pr.titre)}</h3>
          <p class="secondaire petit">${esc(pr.texte)}</p>
        </div>`).join("")}</div>`}`;
  const sansAnimation = matchMedia("(prefers-reduced-motion: reduce)").matches;
  zone.scrollIntoView({ behavior: sansAnimation ? "auto" : "smooth", block: "nearest" });
  zone.querySelector("h2").focus({ preventScroll: true });   // le clavier et le lecteur d'écran suivent le détail
  document.getElementById("fermer-detail").addEventListener("click", () => {
    zone.hidden = true;
    document.querySelector(`#liste-projets button[data-id="${id}"]`)?.focus();   // retour au bouton d'origine
  });
}

// ---------- 3. Technologies : menu déroulant et graphique ----------
async function chargerTechnologies() {
  const technos = (await chargerJSON("/api/technologies")).filter(t => Number(t.nb_projets) > 0);

  choixTechno.innerHTML += technos.map(t => `<option>${esc(t.nom)}</option>`).join("");
  const technoDemandee = new URLSearchParams(location.search).get("techno");
  if (technoDemandee && technos.some(t => t.nom === technoDemandee)) choixTechno.value = technoDemandee;

  const canvas = document.getElementById("graphique-technos");
  if (!graphiquePossible(canvas)) return;   // le menu des technologies reste utilisable
  graphiqueTechnos = new Chart(canvas, {
    type: "bar",
    data: {
      labels: technos.map(t => t.nom),
      datasets: [{ label: "Projets", data: technos.map(t => Number(t.nb_projets)), backgroundColor: "#D93A22" }]
    },
    options: {
      indexAxis: "y",                                   // barres horizontales
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => ` ${ctx.parsed.x} projet${ctx.parsed.x > 1 ? "s" : ""} · cliquez pour filtrer` } }
      },
      scales: { x: { ticks: { stepSize: 1 }, title: { display: true, text: "Nombre de projets" } } },
      onClick: (evt, elements) => {                     // clic sur une barre = filtre par technologie
        if (elements.length > 0) {
          choixTechno.value = technos[elements[0].index].nom;
          chargerProjets();
        }
      }
    }
  });
  surlignerTechno();   // cas où un filtre est déjà choisi avant la fin du chargement
}

choixTechno.addEventListener("change", chargerProjets);
choixType.addEventListener("change", chargerProjets);
document.getElementById("reinitialiser").addEventListener("click", () => {
  choixTechno.value = "";
  choixType.value = "";
  chargerProjets();
});

// Filtres lus dans l'adresse (ex. projets.html?techno=Python) : la liste attend le menu des technologies
const typeDemande = new URLSearchParams(location.search).get("type");
if (typeDemande && [...choixType.options].some(o => o.value === typeDemande)) choixType.value = typeDemande;
// projets.html?projet=12 ouvre directement le détail de ce projet (lien « Voir ce projet » de l'accueil)
const projetDemande = new URLSearchParams(location.search).get("projet");
chargerTechnologies().finally(async () => {
  await chargerProjets();
  if (projetDemande && /^[0-9]+$/.test(projetDemande)) chargerDetail(projetDemande);
});
