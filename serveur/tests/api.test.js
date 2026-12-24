// Tests des routes de l'API, à lancer pendant que le serveur tourne :
//   terminal 1 : npm start      terminal 2 : npm test
// Ils utilisent le module de test intégré à Node.js (aucune dépendance à installer).
import { test } from "node:test";
import assert from "node:assert/strict";

const BASE = process.env.API_URL || "http://localhost:3000";

async function get(route) {
  const res = await fetch(BASE + route);
  return { statut: res.status, corps: await res.json() };
}

test("les quatre compétences du BUT sont renvoyées", async () => {
  const { statut, corps } = await get("/api/competences");
  assert.equal(statut, 200);
  assert.deepEqual(corps.map(c => c.id_competence), ["C1", "C2", "C3", "C4"]);
});

test("le filtre par technologie ne garde que les projets qui l'utilisent", async () => {
  const { statut, corps } = await get("/api/projets?techno=Python");
  assert.equal(statut, 200);
  assert.ok(corps.length > 0);
  for (const p of corps) assert.match(p.technologies, /Python/);
});

test("un type de projet inconnu est refusé (400)", async () => {
  const { statut } = await get("/api/projets?type=Inconnu");
  assert.equal(statut, 400);
});

test("un filtre répété ou donné sous forme d'objet est refusé (400)", async () => {
  for (const q of ["techno=Python&techno=R", "type=Projet%20personnel&type=Projet%20personnel", "techno%5Ba%5D=1"]) {
    const { statut, corps } = await get("/api/projets?" + q);
    assert.equal(statut, 400, q);
    assert.match(corps.error, /une seule fois/);
  }
});

test("un identifiant de projet non numérique est refusé (400)", async () => {
  const { statut } = await get("/api/projet/abc");
  assert.equal(statut, 400);
});

// Identifiants mal formés : avant la correction, PostgreSQL les refusait et l'API renvoyait 500.
const IDS_MAL_FORMES = ["1.5", "1e3", "99999999999", "0", "-1", " "];

test("un identifiant de preuve mal formé est refusé (400), jamais une erreur 500", async () => {
  for (const id of IDS_MAL_FORMES) {
    const { statut } = await get("/api/preuve/" + encodeURIComponent(id));
    assert.equal(statut, 400, `identifiant « ${id} »`);
  }
});

test("un identifiant de projet mal formé est refusé (400), jamais une erreur 500", async () => {
  for (const id of IDS_MAL_FORMES) {
    const { statut } = await get("/api/projet/" + encodeURIComponent(id));
    assert.equal(statut, 400, `identifiant « ${id} »`);
  }
});

test("une preuve valide mais absente renvoie 404, une preuve existante 200", async () => {
  assert.equal((await get("/api/preuve/2147483647")).statut, 404);
  const premiere = (await get("/api/preuves")).corps[0];
  const { statut, corps } = await get("/api/preuve/" + premiere.id_preuve);
  assert.equal(statut, 200);
  assert.equal(corps.id_preuve, premiere.id_preuve);
});

test("une compétence inexistante renvoie 404", async () => {
  const { statut } = await get("/api/competence/C9");
  assert.equal(statut, 404);
});

test("les preuves d'une compétence inexistante renvoient 404, pas une liste vide", async () => {
  const { statut, corps } = await get("/api/competence/C9/preuves");
  assert.equal(statut, 404);
  assert.ok(corps.error);
});

test("un code de compétence mal formé est refusé (400), en minuscules il est accepté", async () => {
  for (const id of ["abc", "C1'", "C12", "1"]) {
    assert.equal((await get("/api/competence/" + encodeURIComponent(id))).statut, 400, `code « ${id} »`);
    assert.equal((await get("/api/competence/" + encodeURIComponent(id) + "/preuves")).statut, 400, `code « ${id} »`);
  }
  const { statut, corps } = await get("/api/competence/c2");
  assert.equal(statut, 200);
  assert.equal(corps.id_competence, "C2");
});

test("les preuves de C1 ne citent que des apprentissages critiques de C1", async () => {
  const c1 = (await get("/api/competence/C1")).corps;
  const acsDeC1 = new Set(c1.niveaux.flatMap(n => n.acs.map(ac => ac.code_ac)));
  const { statut, corps } = await get("/api/competence/C1/preuves");
  assert.equal(statut, 200);
  assert.ok(corps.length > 0);
  for (const p of corps) assert.ok(acsDeC1.has(p.code_ac), `${p.code_ac} n'appartient pas à C1`);
});

test("une tentative d'injection SQL ne renvoie aucun projet", async () => {
  const { statut, corps } = await get("/api/projets?techno=" + encodeURIComponent("' OR 1=1 --"));
  assert.equal(statut, 200);
  assert.equal(corps.length, 0);
});

test("une route inconnue renvoie une erreur JSON 404", async () => {
  const { statut, corps } = await get("/api/nexiste-pas");
  assert.equal(statut, 404);
  assert.ok(corps.error);
});

test("la route de santé confirme que la base répond", async () => {
  const { statut, corps } = await get("/api/sante");
  assert.equal(statut, 200);
  assert.equal(corps.base, "ok");
});

// Chaque fichier cité dans la base (captures des preuves, certificats, publications)
// doit exister dans client/preuves/ : sinon la page afficherait une image cassée.
async function fichiersCites() {
  const preuves = (await get("/api/preuves")).corps;
  const certificats = (await get("/api/certificats")).corps;
  const publications = (await get("/api/publications")).corps;
  const noms = [
    ...preuves.flatMap(p => p.images.map(im => im.fichier)),
    ...[...certificats, ...publications].flatMap(x => [x.fichier, x.document])
  ];
  return noms.filter(Boolean);   // on enlève les valeurs vides (certificat sans image)
}

test("chaque image ou PDF cité dans la base est bien servi par le site", async () => {
  const noms = await fichiersCites();
  assert.ok(noms.length > 0);
  const manquants = [];
  for (const nom of noms) {
    const res = await fetch(`${BASE}/preuves/${encodeURIComponent(nom)}`, { method: "HEAD" });
    if (res.status !== 200) manquants.push(nom);
  }
  assert.deepEqual(manquants, [], "fichiers absents de client/preuves/");
});

// Cohérence entre routes : deux graphiques du site montrent les mêmes heures sous deux angles
// (page Compétences : total par compétence ; page Parcours : par année). Leurs totaux doivent concorder.
test("les heures par année additionnées donnent les heures par compétence", async () => {
  const totaux = (await get("/api/heures")).corps;
  const parAnnee = (await get("/api/heures-par-annee")).corps;
  for (const c of totaux) {
    const somme = parAnnee.filter(l => l.id_competence === c.id_competence)
      .reduce((s, l) => s + Number(l.total_heures), 0);
    assert.equal(somme, Number(c.total_heures), `heures de ${c.id_competence}`);
  }
});

test("chaque SAÉ citée par un projet existe dans le programme national", async () => {
  const codes = new Set((await get("/api/sae")).corps.map(s => s.code_sae));
  const projets = (await get("/api/projets")).corps;
  for (const p of projets.filter(p => p.code_sae)) {
    assert.ok(codes.has(p.code_sae), `${p.titre} cite ${p.code_sae}, absente de /api/sae`);
  }
});

// Adresse mal encodée : Express ne peut pas décoder le paramètre. Avant le gestionnaire d'erreurs,
// la réponse était la page HTML d'Express avec la pile d'appels et les chemins du serveur.
test("une adresse mal encodée renvoie une erreur JSON 400, sans pile d'appels ni chemin du serveur", async () => {
  for (const route of ["/api/preuve/%E0%A4%A", "/api/projet/%ZZ", "/api/competence/%E0/preuves"]) {
    const res = await fetch(BASE + route);
    const texte = await res.text();
    assert.equal(res.status, 400, route);
    assert.match(res.headers.get("content-type"), /application\/json/, route);
    assert.deepEqual(JSON.parse(texte), { error: "Requête mal formée" }, route);
    assert.doesNotMatch(texte, /node_modules|URIError|at /, route);
  }
});

test("les réponses n'annoncent pas le cadriciel du serveur (pas d'en-tête X-Powered-By)", async () => {
  for (const route of ["/api/sante", "/api/route-inconnue", "/index.html"]) {
    const res = await fetch(BASE + route);
    assert.equal(res.headers.get("x-powered-by"), null, route);
  }
});
