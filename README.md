# Portfolio de visualisation de données

[![Tests de l'API](https://github.com/chicwww/Data-Science-Project-/actions/workflows/tests.yml/badge.svg)](https://github.com/chicwww/Data-Science-Project-/actions/workflows/tests.yml)

Projet réalisé à l'issue du module Programmation Web pour la visualisation (BUT Sciences des Données, parcours VCOD, IUT de Besançon-Vesoul, antenne de Dôle).

## Auteure

Francisca Wetimane, étudiante en 3e année de BUT Sciences des Données, parcours VCOD (Visualisation, Conception d'Outils Décisionnels), en alternance. Je travaille en français, en portugais et en anglais.

## Participation à un concours

Mon jeu « Would you sign this? », sur les clauses de contrat, est inscrit au tour 1 de Cheotseon, une exposition en ligne de projets créés avec l'IA. Les résultats sont prévus le 5 février 2027.

<a href="https://cheotseon.com/?booth=entry-mya9p4s9-5d2de&utm_source=badge&utm_medium=embed"><img src="https://cheotseon.com/assets/expo/badge-1st.svg?v=2" alt="Cheotseon Round 1 official entry badge" height="44" /></a>

## Sujet et objectif

Ce projet est un site web qui met en valeur mes compétences en science des données et en visualisation, pour de futurs employeurs ou de futures formations. Il présente mon parcours, mes projets et mes compétences, et utilise des visualisations de données interactives pour rendre ces informations explorables plutôt que simplement lisibles.

## Données utilisées et origine

Les données affichées proviennent de mon propre parcours : liste de projets réalisés, technologies utilisées, niveaux de compétence, dates et durées des expériences. Elles seront croisées avec le référentiel national du BUT Science des Données (compétences, niveaux, composantes essentielles et apprentissages critiques du parcours VCOD, 2e et 3e années), afin de relier chaque projet du portfolio aux apprentissages critiques qu'il démontre. Elles seront stockées dans une base de données PostgreSQL, que le site interrogera pour alimenter les pages et les visualisations. Le schéma relationnel de la base est présenté dans la partie « Base de données » ci-dessous.

Un premier brouillon de la liste des projets est disponible dans `data/projets.csv`, et un brouillon des technologies utilisées dans `data/competences.csv` (sans niveau de maîtrise pour l'instant). Les colonnes de ces deux fichiers sont décrites dans `data/README.md`. Les projets réalisés pour une entreprise ou sous accord de confidentialité n'y figurent pas sans accord écrit.

## Principales fonctionnalités prévues

- Page d'accueil de présentation avec accès rapide aux autres sections
- Frise chronologique du parcours (formation, stage, projets)
- Galerie de projets avec filtres par technologie et par type de projet
- Visualisation des compétences avec choix du critère d'affichage
- Page de contact

## Technologies et bibliothèques

Choisies au TD3 du 24 novembre (voir `AVANCEMENT.md`, partie « Retards, difficultés et changements de planning ») ; l'option Flask fournie en exemple n'est pas retenue :

- HTML et CSS pour la structure et la mise en page
- JavaScript pour les interactions
- PostgreSQL pour la base de données
- Node.js avec Express pour le serveur (routes de l'API)
- Chart.js 4.5.1 pour les graphiques (chargé depuis un CDN)
- Le module de test intégré à Node.js et GitHub Actions pour les tests de l'API
- Docker pour lancer la base PostgreSQL dans un conteneur
- Git et GitHub pour le suivi du projet

## Exécution du projet

Prérequis : Docker Desktop et Node.js (version 20.6 ou plus récente).

1. Créer un fichier `.env` à la racine du dépôt, contenant une seule ligne : `POSTGRES_PASSWORD=` suivi du mot de passe choisi. Ce fichier est ignoré par Git (voir `.gitignore`) et n'est donc jamais envoyé sur GitHub.
2. Lancer la base de données, depuis la racine du dépôt :
   ```
   docker compose up -d
   ```
3. Installer les dépendances puis lancer le serveur :
   ```
   cd serveur
   npm install
   npm start
   ```
4. Ouvrir `http://localhost:3000` dans le navigateur.

### Dans un Codespace GitHub (sans rien installer)

1. Sur la page du dépôt : bouton **Code**, onglet **Codespaces**, **Create codespace on main**.
2. Attendre la fin de la préparation : le fichier `.env` (mot de passe aléatoire), les dépendances et la base PostgreSQL sont mis en place automatiquement par les scripts du dossier `.devcontainer/`.
3. Dans le terminal du Codespace :
   ```
   cd serveur
   npm start
   ```
4. Ouvrir l'onglet **Ports**, puis le port 3000 (« Site du portfolio ») : le site s'affiche dans le navigateur.

### Tests de l'API

Le serveur étant lancé (`npm start`), dans un second terminal :
```
cd serveur
npm test
```
Les tests (`serveur/tests/api.test.js`) utilisent le module de test intégré à Node.js : ils vérifient les réponses des routes, les codes d'erreur 400 et 404 (un identifiant mal formé comme `1.5` ou `99999999999` est refusé avec 400 au lieu de provoquer une erreur 500 de la base), la résistance du filtre à une tentative d'injection SQL, l'absence de pile d'appels dans les erreurs et d'en-tête `X-Powered-By`, la présence des en-têtes de sécurité sur chaque réponse (voir « Sécurité des pages » ci-dessous), et que chaque capture, certificat ou PDF cité dans la base existe bien dans `client/preuves/`.

Les mêmes tests sont lancés automatiquement par GitHub Actions à chaque envoi sur `main` et à chaque pull request (`.github/workflows/tests.yml`) : une base PostgreSQL 16 jetable est créée, le serveur est démarré, puis `npm test` est exécuté. Le résultat est visible dans l'onglet **Actions** du dépôt et sur le badge en haut de cette page.

Pour arrêter la base : `docker compose down` (les données sont conservées dans un volume Docker).

À chaque démarrage, le serveur recrée les tables à partir de `bdd/init_db.sql` : les données à garder doivent donc être écrites dans ce fichier.

## Base de données

![Schéma relationnel](bdd/schema-relationnel.png)

- Une preuve démontre un ou plusieurs apprentissages critiques (table `preuve_ac`), se rattache à une SAÉ au plus, et vient d'un projet, d'une expérience ou d'un certificat.
- Une SAÉ cible une ou plusieurs compétences (table `sae_competence`), comme dans le programme national.
- Un déclencheur refuse qu'une preuve démontre un AC qui n'appartient à aucune compétence de sa SAÉ.
- Une preuve a un texte et zéro, une ou plusieurs captures d'écran ordonnées (table `preuve_image`).
- Chaque AC peut avoir mon auto-évaluation et le visa du tuteur (table `evaluation_ac`), repris dans la vue `couverture_ac`.
- Types fermés (ENUM), domaines pour les codes de compétence et d'AC, contraintes CHECK et index sur les clés étrangères.

## Routes de l'API

| Route | Données renvoyées |
|---|---|
| `GET /api/heures` | heures du BUT par compétence |
| `GET /api/heures-par-annee` | heures par année et par compétence |
| `GET /api/competences`, `GET /api/competence/:id` | compétences du BUT (code C1 à C4, minuscules acceptées ; code mal formé : erreur 400) |
| `GET /api/competence/:id/preuves` | preuves d'une compétence, avec leur source et leurs captures |
| `GET /api/projets?type=…&techno=…` | projets, filtrables par type et par technologie (un filtre répété est refusé avec une erreur 400) |
| `GET /api/projet/:id` | un projet, ses technologies et ses preuves |
| `GET /api/technologies` | technologies et nombre de projets |
| `GET /api/formations`, `GET /api/experiences` | parcours |
| `GET /api/certificats`, `GET /api/langues` | certificats, distinctions et langues |
| `GET /api/publications` | publications et distinction liée |
| `GET /api/preuves`, `GET /api/preuve/:id` | preuves |
| `GET /api/couverture` | nombre de preuves par apprentissage critique |
| `GET /api/sae` | SAÉ du programme national et compétences ciblées |
| `GET /api/sante` | état du serveur et de la base (nombre de preuves), code 503 si la base ne répond pas |

Une route de l'API qui n'existe pas renvoie une erreur 404 au format JSON. Une adresse mal encodée (par exemple `/api/preuve/%E0`) renvoie une erreur 400 au format JSON : le détail de l'erreur reste dans le terminal du serveur et n'est jamais envoyé au navigateur (ni pile d'appels, ni chemin des fichiers). L'en-tête `X-Powered-By` est retiré des réponses.

Les images (`/preuves/<fichier>`) et les pages sont servies par la route statique du dossier `client/`.

## Sécurité des pages

Chaque réponse du serveur (pages, images, API, erreurs) porte une politique de sécurité du contenu (en-tête `Content-Security-Policy`) : le navigateur ne charge des scripts que depuis ce serveur et depuis `https://cdn.jsdelivr.net/npm/chart.js@4.5.1/`, des feuilles de style que depuis ce serveur et Google Fonts, et n'exécute aucun script ni style écrit directement dans une page. Si un texte de la base contenait du code et n'était pas échappé, ce code ne serait donc pas exécuté. Le site ne peut pas non plus être affiché dans un cadre d'un autre site (`frame-ancestors 'none'` et `X-Frame-Options: DENY`). Les en-têtes `X-Content-Type-Options: nosniff` et `Referrer-Policy: strict-origin-when-cross-origin` complètent la liste.

Conséquence pour la suite du projet : une mise en forme s'écrit dans `client/style.css` (pas d'attribut `style=""`), un script dans un fichier `.js` (pas de `<script>` sans `src`, pas de `onclick=`), et une nouvelle version de Chart.js ou un nouveau site externe doit être ajouté à la politique dans `serveur/server.js`. Les tests le vérifient pour les cinq pages.

## Accessibilité

Ce qui est en place dans les pages du dossier `client/` :

- Navigation au clavier : lien « Aller au contenu » en tête de chaque page, contour de focus visible, étapes de la frise et lignes du tableau des compétences sélectionnables avec Tab puis Entrée ou Espace.
- Lecteurs d'écran : page en cours signalée dans le menu (`aria-current`), boutons de filtre avec leur état (`aria-pressed`), nombre de projets annoncé à chaque changement de filtre, liens qui ouvrent un nouvel onglet signalés, messages d'erreur annoncés (`role="alert"`).
- Graphiques : chaque graphique a une description (`role="img"` et `aria-label`), les heures par compétence sont reprises dans un tableau, et les barres gris clair ont un contour plus foncé pour rester visibles sur fond blanc.
- Préférences du système : défilement sans animation si l'utilisateur a demandé moins d'animations.

Non vérifié pour l'instant : un passage complet avec un vrai lecteur d'écran (NVDA ou VoiceOver).

## Organisation du dépôt

- `client/` : le site vu dans le navigateur : 5 pages (`index.html`, `parcours.html`, `projets.html`, `competences.html`, `contact.html`), un script par page, `commun.js` et `style.css` partagés, images des certificats et preuves dans `preuves/`
- `serveur/` : le serveur Express (`server.js`) et la liste de ses dépendances (`package.json`)
- `bdd/` : le script SQL qui crée et remplit la base (`init_db.sql`) et son diagramme (`schema-relationnel.png`). Deux schémas PostgreSQL : `referentiel` (programme national du BUT SD, parcours VCOD : compétences, composantes essentielles, niveaux, apprentissages critiques, SAÉ) et `portfolio` (formations, expériences, projets, technologies, certificats, publications, langues, preuves)
- `docker-compose.yml` : la base PostgreSQL lancée dans un conteneur Docker
- `.github/workflows/` : tests de l'API lancés automatiquement par GitHub Actions
- `.devcontainer/` : configuration du Codespace GitHub (Node.js, Docker et lancement automatique de la base)
- `.gitignore` : fichiers exclus de Git (`node_modules/` et `.env`, qui contient le mot de passe de la base)
- `README.md` : présentation du projet
- `AVANCEMENT.md` : planning prévisionnel et suivi de l'avancement
- `maquette/` : maquette du site (captures des pages dans `images/`) et schéma relationnel à jour
- `data/` : données du portfolio (brouillon : `projets.csv`, `competences.csv`) et description des colonnes

## Difficultés et limites connues

- Chart.js est chargé depuis un CDN (`cdn.jsdelivr.net`) : sans connexion Internet, les pages s'affichent sans graphiques, avec un message à la place de chacun ; le tableau des compétences, la description et les filtres restent utilisables. La version est fixée (`chart.js@4.5.1`) pour qu'une nouvelle version publiée sur le CDN ne change pas le comportement des graphiques sans que je le sache.
- À chaque démarrage, le serveur recrée les tables à partir de `bdd/init_db.sql` : une donnée ajoutée directement dans la base est perdue au redémarrage.
- Le serveur doit être lancé depuis le dossier `serveur/` (`npm start`), car les chemins vers `client/`, `bdd/` et `.env` sont relatifs à ce dossier.
- Les graphiques sont des images pour les lecteurs d'écran : chacun a une description, et les valeurs des compétences sont reprises dans un tableau.

- La politique de sécurité du contenu a été vérifiée dans Chromium (graphiques dessinés, script injecté bloqué) avec le fichier de Chart.js 4.5.1 du paquet npm, servi à la place du CDN ; elle reste à confirmer dans Firefox et Safari.

Cette section est mise à jour au fur et à mesure du projet.
