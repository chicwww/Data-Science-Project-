// ============================================================
// Page Accueil : chiffres clés, dernier projet et outils
// ============================================================

async function chargerAccueil() {
  // Plusieurs routes de l'API, appelées en même temps
  const [projets, experiences, certificats, technologies] = await Promise.all([
    chargerJSON("/api/projets"),
    chargerJSON("/api/experiences"),
    chargerJSON("/api/certificats"),
    chargerJSON("/api/technologies")
  ]);

  // 1. Chiffres clés : on compte les lignes reçues
  const nbCertificats = certificats.filter(c => c.type === "Certificat").length;
  document.getElementById("chiffres").innerHTML = `
    <div class="chiffre"><strong>${projets.length}</strong><span class="secondaire">projets</span></div>
    <div class="chiffre"><strong>${experiences.length}</strong><span class="secondaire">expériences</span></div>
    <div class="chiffre"><strong>${nbCertificats}</strong><span class="secondaire">certificats</span></div>
    <div class="chiffre"><strong>${technologies.length}</strong><span class="secondaire">technologies</span></div>`;

  // 2. Dernier projet : la route renvoie les projets du plus récent au plus ancien
  const dernier = projets[0];
  if (!dernier) {
    document.getElementById("dernier-projet").innerHTML = `<p class="secondaire">Aucun projet pour l'instant.</p>`;
  } else document.getElementById("dernier-projet").innerHTML = `
    <p class="secondaire petit">Dernier projet · ${esc(dernier.type)} · ${esc(dernier.annee ?? "année à confirmer")}</p>
    <h2>${esc(dernier.titre)}</h2>
    <p class="secondaire">${esc(dernier.description)}</p>
    <p><a href="projets.html?projet=${encodeURIComponent(dernier.id_projet)}">Voir ce projet en détail</a></p>
    <a href="projets.html">Voir tous les projets</a>`;

  // 3. Outils : une étiquette par technologie utilisée dans au moins un projet
  const utilisees = technologies.filter(t => Number(t.nb_projets) > 0);   // nb_projets arrive en texte : on le convertit
  document.getElementById("outils").innerHTML = utilisees.length === 0
    ? `<p class="secondaire">Aucune technologie pour l'instant.</p>`
    : utilisees.map(t => `<a class="etiquette" href="projets.html?techno=${encodeURIComponent(t.nom)}"
        title="Voir les projets qui utilisent ${esc(t.nom)}">${esc(t.nom)}</a>`)   // ouvre la page Projets déjà filtrée
      .join("");
}

chargerAccueil().catch(err => {
  console.error(err);
  // Le serveur ou la base ne répond pas : on remplace les messages « Chargement… »
  afficherErreur(document.getElementById("chiffres"));
  afficherErreur(document.getElementById("dernier-projet"));
  afficherErreur(document.getElementById("outils"));   // sinon la zone restait vide, sans explication
});
