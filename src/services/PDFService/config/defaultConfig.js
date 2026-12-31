// src/services/PDFService/config/defaultConfig.js

/**
 * Configuration par défaut pour le CV PDF
 * Ce fichier centralise toute la configuration de style et de structure
 */

const defaultConfig = {
    // Facteur d'échelle global (1 = taille nominale). Réduit automatiquement
    // par index.js (shrink-to-fit) si le contenu dépasse une page.
    scale: 1,

    // Configuration générale du document. La page n'a pas de padding propre :
    // la colonne de gauche (sidebar sombre) doit pouvoir toucher les bords ;
    // chaque colonne gère sa propre marge interne (voir layoutManager.js).
    document: {
      size: 'A4',
      padding: 24,
      footer: {
        enabled: false,
      }
    },

    // Configuration du layout (disposition) : une sidebar sombre (identité,
    // hard/soft skills, hobbies) en pleine hauteur à gauche, le contenu
    // "carrière" en colonne principale claire à droite.
    layout: {
      type: 'multi-column', // 'single-column', 'multi-column', 'grid'
      columns: [
        {
          width: '33%',
          sections: ['header', 'skills', 'softSkills', 'hobbies']
        },
        {
          width: '67%',
          sections: ['experience', 'education', 'projects']
        }
      ],
      commonSections: [], // Plus de bandeau plein-largeur : le header vit dans la sidebar
      spaceBetweenColumns: 0
    },

    // Configuration des sections individuelles
    // Les sections n'ont plus de fond coloré : la hiérarchie vient de la
    // typographie et des filets fins (voir BaseSection / sectionTitle),
    // pas de blocs de couleur empilés.
    sections: {
      header: {
        visible: true,
        order: 0,
        style: {},
        options: {
          showProfilePicture: true,
          showContacts: true,
          profilePictureSize: 56,
          profilePictureBorderWidth: 1.5,
          contactItemStyle: 'flat', // 'pill', 'flat', 'underline'
          contactIconSize: 10
        }
      },
      skills: {
        visible: true,
        order: 1,
        style: {},
        options: {
          groupByCategory: true,
          showCategoryTitles: true,
          showIcons: true, // Afficher les icônes des compétences
          iconSize: 11, // Taille des icônes
          iconPosition: 'left', // Position des icônes ('left', 'right')
          density: 'normal' // 'compact', 'normal', 'spacious'
        }
      },
      softSkills: {
        visible: true,
        order: 2,
        style: {},
        options: {
          showDescription: true,
          density: 'normal'
        }
      },
      projects: {
        visible: true,
        order: 3,
        style: {},
        options: {
          showDescription: true,
          showTechnologies: true,
          maxProjects: null, // null = all
          density: 'normal'
        }
      },
      experience: {
        visible: true,
        order: 4,
        style: {},
        options: {
          showCompanyName: true,
          showJobTitle: true,
          showPeriod: true,
          showExplanation: true,
          showDetails: true,
          showTechnologies: true,
          showTools: true,
          density: 'normal'
        }
      },
      hobbies: {
        visible: true,
        order: 6, // Ou l'ordre souhaité
        style: {},
        options: {
          density: 'normal'
        }
      },
      education: {
        visible: true,
        order: 5,
        style: {},
        options: {
          showSchoolName: true,
          showDegree: true,
          showPeriod: true,
          showLocation: true,
          density: 'normal'
        }
      }
    },

    // Configuration des styles et thèmes
    style: {
      theme: 'default', // 'default', 'dark', 'minimal', 'colorful'
      colors: {
        primary: '#1a1a1a',
        secondary: '#0077cc', // Couleur d'accent (remplacée par le color picker de l'app)
        text: {
          primary: '#1a1a1a',
          secondary: '#5c5c5c',
          light: '#8a8a8a'
        },
        background: {
          page: '#ffffff',
          // Sidebar volontairement neutre (quasi noire) : l'accent reste
          // lisible dessus quelle que soit la couleur choisie dans le color
          // picker de l'app.
          sidebar: '#16181d',
          sidebarText: '#e7e8ea',
          sidebarTextMuted: '#9497a0',
        }
      },
      fonts: {
        primary: 'Roboto',
        // Police d'appel (nom, titres de section, intitulés de poste) :
        // condensée et en capitales, volontairement différente du corps de
        // texte pour créer un vrai contraste typographique.
        display: 'Oswald',
        sizes: {
          sectionTitle: 13,
          name: 22,
          title: 9.5,
          companyName: 9.5,
          jobTitle: 8.5,
          normal: 8.5,
          small: 7.5
        }
      },
      sectionTitle: {
        uppercase: true,
        letterSpacing: 1.2,
      }
    },
    
    // Configuration des icônes de contact
    contactIcons: {
      email: {
        type: 'material', // 'material', 'custom'
        name: 'email',
        color: '#0077cc', // Par défaut, utilisera la couleur secondaire
      },
      phone: {
        type: 'material',
        name: 'phone',
        color: '#0077cc',
      },
      website: {
        type: 'material',
        name: 'language',
        color: '#0077cc',
      },
      linkedin: {
        type: 'material',
        name: 'linkedin',
        color: '#0077cc',
      },
      github: {
        type: 'material',
        name: 'code',
        color: '#0077cc',
      },
      location: {
        type: 'material',
        name: 'location_on',
        color: '#0077cc',
      },
      // Vous pouvez ajouter d'autres types de contact ici
    }
  };
  
  export default defaultConfig;