# Données du portfolio

Ce dossier contient les premiers brouillons des données du portfolio (novembre). Depuis la consigne du 24 novembre, le site ne lit plus de CSV : les données affichées viennent de la base PostgreSQL, remplie par `bdd/init_db.sql` et décrite par le schéma relationnel (`bdd/schema-relationnel.png`).

Ces fichiers servent donc de trace du travail de préparation : en cas de différence avec la base, c'est `bdd/init_db.sql` qui fait foi.

## Fichiers

| Fichier | Contenu | État |
|---|---|---|
| `projets.csv` | Projets présentés dans la galerie et dans les visualisations | Premier brouillon |
| `competences.csv` | Technologies utilisées, comptées à partir de `projets.csv` | Premier brouillon |

## Description des colonnes de `projets.csv`

| Colonne | Type | Description |
|---|---|---|
| `id` | entier | Identifiant du projet (clé primaire de l'entité Projet) |
| `titre` | texte | Titre affiché sur la carte du projet |
| `type` | texte | Stage, projet de formation ou projet personnel (filtre « Type ») |
| `technologies` | texte | Technologies séparées par des points-virgules (filtre « Technologie ») |
| `annee` | entier | Année de réalisation (filtre « Année »), vide quand elle reste à confirmer |
| `statut` | texte | `A valider` tant que le contenu n'a pas été relu |

## Description des colonnes de `competences.csv`

| Colonne | Type | Description |
|---|---|---|
| `technologie` | texte | Technologie citée dans au moins un projet de `projets.csv` |
| `nombre_projets` | entier | Nombre de projets qui l'utilisent |
| `ids_projets` | texte | Identifiants des projets concernés, séparés par des points-virgules |
| `statut` | texte | `A valider` tant que le contenu n'a pas été relu |

Le niveau de maîtrise n'est pas encore renseigné : il sera ajouté seulement une fois évalué.

## Règles

- Seuls des projets dont la publication est possible figurent ici. Les projets réalisés pour une entreprise ou sous accord de confidentialité ne sont pas ajoutés sans accord écrit.
- Les années vides sont à compléter avant l'intégration dans la base.
- Les données restent un brouillon : chaque ligne doit être relue avant d'être affichée sur le site.

## Correspondance avec la base

| Fichier | Tables de la base (schéma `portfolio`) |
|---|---|
| `projets.csv` | `projet`, `projet_technologie` |
| `competences.csv` | `technologie` (le nombre de projets est calculé par la route `/api/technologies`) |

Différences relevées entre ces brouillons et la base (vérifiées le 11 décembre avec les routes de l'API) :

- La base contient 10 projets, `projets.csv` en liste 4 : les projets de SAÉ ont été ajoutés directement dans `bdd/init_db.sql`.
- Le type `Stage` de `projets.csv` n'existe pas dans la base : le type de projet n'accepte que `Projet de formation` et `Projet personnel` (type `type_projet`), et un stage est enregistré comme une expérience (table `experience`).
- Le lien entre projets et apprentissages critiques passe par les preuves (tables `preuve` et `preuve_ac`) : 6 projets sur 10 ont au moins une preuve ; l'atlas démographique, le portfolio, BRICOLIB et FactoryFlow n'en ont pas encore.

## Prochaines étapes

- Compléter les années et relire chaque ligne
- Ajouter le fichier `parcours.csv` et les niveaux de maîtrise dans `competences.csv`
- Ajouter des preuves pour les 4 projets qui n'en ont pas encore, afin de les relier aux apprentissages critiques du référentiel BUT SD
