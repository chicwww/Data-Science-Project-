// ============================================================
// Page Parcours : frise des formations et expériences, heures par année,
// certificats et langues
// ============================================================

let etapes = [];   // toutes les étapes de la frise (formations + expériences)

// ---------- 1. Frise ----------
async function chargerFrise() {
  const [formations, experiences] = await Promise.all([
    chargerJSON("/api/formations"),
    chargerJSON("/api/experiences")
  ]);

  // On met les deux listes au même format pour les afficher ensemble
  etapes = [
    ...formations.map(f => ({ categorie: "Formation", titre: f.diplome, lieu: f.etablissement,
      debut: f.date_debut, fin: f.date_fin, texte: f.lieu ? `Lieu : ${f.lieu}.` : "" })),
    ...experiences.map(e => ({ categorie: "Expérience", titre: e.intitule, lieu: `${e.structure} · ${e.type}`,
      debut: e.date_debut, fin: e.date_fin, texte: e.description }))
  ];
  etapes.sort((a, b) => b.debut.localeCompare(a.debut));   // de la plus récente à la plus ancienne
  afficherFrise("Tout");
}

function afficherFrise(categorie) {
  const visibles = etapes.filter(e => categorie === "Tout" || e.categorie === categorie);
  document.getElementById("frise").innerHTML = visibles.map((e, i) => `
    <li data-index="${etapes.indexOf(e)}" tabindex="0" role="button" aria-controls="detail">
      <div class="date">${moisAnnee(e.debut)} – ${moisAnnee(e.fin)} · ${esc(e.categorie)}</div>
      <div class="titre">${esc(e.titre)}</div>
      <div class="secondaire petit">${esc(e.lieu)}</div>
    </li>`).join("");

  // Un clic sur une étape affiche son détail
  document.querySelectorAll("#frise li").forEach(li => {
    li.addEventListener("click", () => afficherDetail(Number(li.dataset.index), true));
    li.addEventListener("keydown", ev => {      // au clavier : Entrée ou Espace
      if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); afficherDetail(Number(li.dataset.index), true); }
    });
  });
  if (visibles.length > 0) afficherDetail(etapes.indexOf(visibles[0]));
}

function afficherDetail(index, defiler = false) {
  const e = etapes[index];
  document.querySelectorAll("#frise li").forEach(li => {
    li.classList.toggle("actif", Number(li.dataset.index) === index);
    li.setAttribute("aria-pressed", Number(li.dataset.index) === index);
  });
  document.getElementById("detail").innerHTML = `
    <p class="secondaire petit">${esc(e.categorie)} · ${moisAnnee(e.debut)} – ${moisAnnee(e.fin)}</p>
    <h2>${esc(e.titre)}</h2>
    <p><strong>${esc(e.lieu)}</strong></p>
    <p class="secondaire">${esc(e.texte)}</p>`;

  // Sur téléphone, le détail est sous la frise, hors de l'écran : on le fait apparaître après un choix
  const zone = document.getElementById("detail");
  if (defiler && zone.getBoundingClientRect().top > window.innerHeight) {
    const sansAnimation = matchMedia("(prefers-reduced-motion: reduce)").matches;
    zone.scrollIntoView({ behavior: sansAnimation ? "auto" : "smooth", block: "nearest" });
  }
}

// Boutons de filtre Tout / Formation / Expérience
document.querySelectorAll("#filtres-parcours .filtre").forEach(bouton => {
  bouton.addEventListener("click", () => {
    document.querySelectorAll("#filtres-parcours .filtre").forEach(b => {
      b.classList.toggle("actif", b === bouton);
      b.setAttribute("aria-pressed", b === bouton);   // filtre actif annoncé aux lecteurs d'écran
    });
    afficherFrise(bouton.dataset.type);
  });
});

// ---------- 2. Graphique : heures par année et par compétence ----------
async function chargerHeuresParAnnee() {
  const [data, referentiel] = await Promise.all([
    chargerJSON("/api/heures-par-annee"),
    chargerJSON("/api/competences")
  ]);
  // Légende plus parlante : « C1 · Traiter » au lieu de « C1 » seul
  const verbe = id => referentiel.find(c => c.id_competence === id)?.verbe;
  const annees = ["BUT1", "BUT2", "BUT3"];
  const competences = ["C1", "C2", "C3", "C4"];
  const couleurs = ["#12161C", "#4A5361", "#D93A22", GRIS_CLAIR];

  // Un jeu de données (une couleur) par compétence, une barre par année
  const datasets = competences.map((c, i) => ({
    label: verbe(c) ? `${c} · ${verbe(c)}` : c,
    data: annees.map(a => {
      const ligne = data.find(d => d.id_annee === a && d.id_competence === c);
      return ligne ? Number(ligne.total_heures) : 0;     // total_heures arrive en texte
    }),
    backgroundColor: couleurs[i],
    borderColor: couleurs[i] === GRIS_CLAIR ? CONTOUR_GRIS : couleurs[i],   // contour visible pour C4
    borderWidth: 1
  }));

  const canvas = document.getElementById("graphique-annees");
  if (!graphiquePossible(canvas)) return;
  new Chart(canvas, {
    type: "bar",
    data: { labels: annees, datasets },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: "index" },                  // l'info-bulle montre les 4 compétences de l'année survolée
      plugins: {
        tooltip: { callbacks: {
          label: ctx => `${ctx.dataset.label} : ${ctx.parsed.y} h`,
          footer: items => `Total de l'année : ${items.reduce((somme, it) => somme + it.parsed.y, 0)} h`
        } }
      },
      scales: { x: { stacked: true }, y: { stacked: true, title: { display: true, text: "Heures" } } }
    }
  });
}

// ---------- 3. Certificats et langues ----------
async function chargerCertificats() {
  const certificats = await chargerJSON("/api/certificats");

  // Chaque carte est un <details> : un clic sur le résumé déplie la description et les liens
  document.getElementById("certificats").innerHTML = certificats.map(c => `
    <details class="carte preuve depliable">
      <summary>
        ${c.fichier ? `<img src="/preuves/${esc(c.fichier)}" alt="Certificat ${esc(c.intitule)}">` : ""}
        <p class="secondaire petit">${esc(c.type)}${c.date_obtention ? " · " + moisAnnee(c.date_obtention) : ""}</p>
        <h3>${esc(c.intitule)}</h3>
        <p class="secondaire petit">${esc(c.organisme ?? "Organisme à préciser")}</p>
        <span class="petit plus">Voir le détail</span>
      </summary>
      <div class="detail">
        ${c.description ? `<p class="petit">${esc(c.description)}</p>` : `<p class="secondaire petit">Pas de description pour l'instant.</p>`}
        <ul class="liens petit">
          ${c.document ? `<li><a href="/preuves/${esc(c.document)}" target="_blank">${c.type === "Distinction" ? "Lire mon texte (PDF)" : "Voir le certificat (PDF)"}${NOUVEL_ONGLET}</a></li>` : ""}
          ${c.lien ? `<li><a href="${esc(c.lien)}" target="_blank" rel="noopener">Voir l'annonce officielle${NOUVEL_ONGLET}</a></li>` : ""}
          ${c.site_officiel ? `<li><a href="${esc(c.site_officiel)}" target="_blank" rel="noopener">Site officiel${NOUVEL_ONGLET}</a></li>` : ""}
        </ul>
      </div>
    </details>`).join("");

}

// Langues : chargées à part, pour qu'une erreur sur les certificats ne vide pas ce tableau (et inversement)
async function chargerLangues() {
  const corps = document.getElementById("langues");
  try {
    const langues = await chargerJSON("/api/langues");
    corps.innerHTML = langues.length === 0
      ? `<tr><td colspan="2" class="secondaire">Aucune langue renseignée.</td></tr>`
      : langues.map(l => `<tr><td>${esc(l.nom)}</td><td>${esc(l.niveau)}</td></tr>`).join("");
  } catch (err) {
    console.error(err);
    corps.innerHTML = `<tr><td colspan="2" class="erreur" role="alert">Impossible de charger les langues.</td></tr>`;
  }
}

// ---------- 4. Publications ----------
async function chargerPublications() {
  const publications = await chargerJSON("/api/publications");
  document.getElementById("publications").innerHTML = publications.map(p => `
    <div class="carte deux-colonnes preuve">
      ${p.fichier ? `<img src="/preuves/${esc(p.fichier)}" alt="Première page du texte ${esc(p.titre)}">` : ""}
      <div>
        <p class="secondaire petit">${esc(p.langue)} · ${moisAnnee(p.date_parution)} · pages ${p.page_debut} à ${p.page_fin}</p>
        <h3>${esc(p.titre)}</h3>
        <p><em>${esc(p.ouvrage)}</em>, ${esc(p.editeur)}, ISBN ${esc(p.isbn)}</p>
        <p class="secondaire">${esc(p.resume)}</p>
        ${p.distinction ? `<p class="petit"><strong>Distinction liée :</strong> ${esc(p.distinction)}</p>` : ""}
        ${p.document ? `<a href="/preuves/${esc(p.document)}" target="_blank">Lire l'extrait (PDF)${NOUVEL_ONGLET}</a>` : ""}
      </div>
    </div>`).join("");
}

// Chaque bloc est chargé à part : si une route échoue, les autres blocs restent affichés
chargerFrise().catch(err => { console.error(err); afficherErreur(document.getElementById("detail")); });
chargerPublications().catch(err => { console.error(err); afficherErreur(document.getElementById("publications")); });
chargerHeuresParAnnee().catch(err => {
  console.error(err);
  afficherErreur(document.getElementById("graphique-annees").parentElement);
});
chargerCertificats().catch(err => { console.error(err); afficherErreur(document.getElementById("certificats")); });
chargerLangues();
