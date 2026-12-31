// Configuration SEO partagée par scripts/seo-build.mjs.
// Chaque entrée enrichit le projet correspondant de public/data/projects.json
// (slug, titre/description uniques, ancre descriptive) : le contenu (label,
// description, explication, stack...) vient de `dataId`, source unique.
// `training: true` regroupe le projet sous "Projets de formation" sur /projets/.

export const SITE = {
  url: "https://creachtheo.fr",
  name: "Théo Créac'h",
  author: "Théo Créac'h",
  jobTitle: "Développeur web full-stack JavaScript",
  locality: "Saint-Maur-des-Fossés",
  sameAs: ["https://linkedin.com/in/creachtheo", "https://github.com/creach-t"],
  ogImage: "/img/social-preview.jpg",
  ogImageAlt: "Théo Créac'h, développeur web full-stack JavaScript",
  // Date de repli si ni git ni SEO_LASTMOD ne sont disponibles au build.
  fallbackLastmod: "2026-10-08",
};

// Ordre = ordre d'affichage sur la page /projets/ et sur l'accueil.
// Les projets `training: true` sont regroupés sous "Projets de formation".
export const PROJECTS = [
  {
    slug: "devjobs",
    dataId: "devjobs",
    title: "DevJobs, recherche d'offres d'emploi tech | Théo Créac'h",
    description:
      "DevJobs reconstruit la recherche d'offres d'emploi tech via l'API France Travail : filtres par technologie et lieu, offres enregistrables, OAuth 2.0.",
    anchor: "Essayer DevJobs, la recherche d'offres d'emploi pour développeurs",
    imageAlt: "Interface de recherche d'offres de DevJobs",
  },
  {
    slug: "queens-game",
    dataId: "queensgame",
    title: "Queens Game Web, le puzzle Queens en ligne | Théo Créac'h",
    description:
      "Queens Game Web est une version web responsive du puzzle Queens de LinkedIn, avec génération automatique de grilles toujours résolubles. React, TypeScript.",
    anchor: "Jouer à Queens Game Web, le puzzle Queens en ligne",
    imageAlt: "Grille de Queens Game Web, puzzle de reines coloré",
  },
  {
    slug: "vectokid",
    dataId: "vectokid",
    title: "VectoKid, dessin vectoriel pour enfants | Théo Créac'h",
    description:
      "VectoKid est un éditeur de dessin vectoriel pensé pour les enfants : calques, formes, couleurs, sauvegarde en ligne et comptes. React, TypeScript, Node.js.",
    anchor: "Dessiner avec VectoKid, l'éditeur vectoriel pour enfants",
    imageAlt: "Éditeur de dessin vectoriel VectoKid pour enfants",
  },
  {
    slug: "makemelearn",
    dataId: "makemelearn",
    title: "makemelearn, jeu de bricolage en pixel art | Théo Créac'h",
    description:
      "makemelearn est un jeu en pixel art où l'on est vendeur au rayon Peinture d'un magasin de bricolage : clients, devis et réassort, jouable dans le navigateur.",
    anchor: "Jouer à makemelearn, le jeu de magasin de bricolage",
    imageAlt: "Écran d'introduction de makemelearn, jeu de magasin de bricolage en pixel art",
  },
  {
    slug: "ocoffee",
    dataId: "ocoffee",
    training: true,
    title: "O'Coffee, boutique de cafés de spécialité | Théo Créac'h",
    description:
      "O'Coffee est une boutique en ligne de cafés de spécialité, projet de formation en Node.js/Express et PostgreSQL (SQL brut, sans ORM). Un projet de Théo Créac'h.",
    anchor: "Visiter O'Coffee, la boutique de cafés de spécialité",
    imageAlt: "Page d'accueil d'O'Coffee, boutique en ligne de cafés de spécialité",
  },
  {
    slug: "zombieland",
    dataId: "zombieland",
    training: true,
    title: "ZombieLand, parc d'attractions et billetterie | Théo Créac'h",
    description:
      "ZombieLand est un site immersif de parc d'attractions sur le thème des zombies, avec billetterie et back-office. Projet de fin de formation en équipe à O'Clock.",
    anchor: "Explorer ZombieLand, le parc d'attractions et sa billetterie",
    imageAlt: "Site ZombieLand, parc d'attractions sur le thème des zombies",
  },
];
