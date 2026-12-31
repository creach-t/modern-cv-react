// src/services/PDFService/styles.js

import { StyleSheet } from '@react-pdf/renderer';
import { createTokens } from './scale';

/**
 * Calcule l'espacement en fonction de la densité, à l'échelle courante
 * @param {string} density - Densité (compact, normal, spacious)
 * @param {Function} sp - Fonction d'échelle (voir scale.js)
 * @returns {number} - Valeur d'espacement
 */
const getDensitySpacing = (density, sp) => {
  switch (density) {
    case 'compact':
      return sp(4);
    case 'spacious':
      return sp(14);
    case 'normal':
    default:
      return sp(8);
  }
};

/**
 * Construit les styles de base et dynamiques à partir de la configuration.
 *
 * Parti pris de design : une sidebar sombre en pleine hauteur (identité,
 * hard/soft skills, hobbies) contre une colonne principale claire
 * (parcours), deux polices contrastées (Oswald en capitales pour le nom et
 * les titres, Roboto pour le corps), et un seul motif graphique répété
 * (le point) pour les jauges de niveau et la timeline d'expérience - plutôt
 * qu'un empilement de blocs colorés. Toutes les tailles passent par
 * `fs`/`sp` (scale.js) pour pouvoir être réduites uniformément si le
 * contenu dépasse une page (voir index.js).
 * @param {Object} config - Configuration de styles
 * @returns {Object} - Styles de base et dynamiques
 */
export const buildStylesFromConfig = (config) => {
  const { style, sections } = config;
  const { colors, fonts, sectionTitle } = style;
  const { accent, fs, sp } = createTokens(config);

  // Construire les styles de base
  const baseStyles = StyleSheet.create({
    // Styles généraux de la page (padding à 0 : chaque colonne gère sa
    // propre marge, pour que la sidebar puisse toucher les bords)
    page: {
      flexDirection: 'column',
      backgroundColor: colors.background.page,
      fontFamily: fonts.primary,
      color: colors.text.primary,
    },

    // Styles du footer
    footer: {
      position: 'absolute',
      bottom: config.document.footer.position === 'bottom' ? config.document.padding : 0,
      left: config.document.padding,
      right: config.document.padding,
      textAlign: 'center',
      fontSize: config.document.footer.fontSize,
      color: config.document.footer.color,
    },

    // Colonne de gauche (sidebar) : fond sombre plein bord, marge interne
    sidebarColumn: {
      backgroundColor: colors.background.sidebar,
      paddingTop: sp(config.document.padding, 12),
      paddingBottom: sp(config.document.padding, 12),
      paddingLeft: sp(config.document.padding * 0.85, 10),
      paddingRight: sp(config.document.padding * 0.85, 10),
    },
    // Colonne de droite (contenu principal) : fond clair, marge classique
    mainColumn: {
      paddingTop: sp(config.document.padding, 12),
      paddingRight: sp(config.document.padding, 12),
      paddingBottom: sp(config.document.padding, 12),
      paddingLeft: sp(config.document.padding * 0.85, 10),
    },

    section: {
      marginBottom: sp(13),
    },

    // Titre de section dans la sidebar (sombre) : petit libellé en
    // capitales espacées, souligné d'un court trait d'accent
    sidebarSectionTitle: {
      fontFamily: fonts.display,
      fontSize: fs(sectionTitle.fontSize || 10.5, 8),
      fontWeight: 600,
      textTransform: sectionTitle.uppercase ? 'uppercase' : 'none',
      letterSpacing: sectionTitle.letterSpacing ?? 1.2,
      color: '#ffffff',
      marginBottom: sp(7, 3),
    },
    sidebarSectionRule: {
      width: sp(16, 10),
      height: 2,
      backgroundColor: accent,
      marginBottom: sp(9, 4),
    },

    // Titre de section dans la colonne principale (claire) : gros libellé
    // en capitales, un numéro fantôme posé derrière (voir BaseSection)
    mainSectionTitle: {
      fontFamily: fonts.display,
      fontSize: fs(fonts.sizes.sectionTitle, 10),
      fontWeight: 700,
      textTransform: sectionTitle.uppercase ? 'uppercase' : 'none',
      letterSpacing: sectionTitle.letterSpacing ?? 1.2,
      color: colors.text.primary,
    },
    mainSectionNumeral: {
      position: 'absolute',
      top: -sp(9, 4),
      left: -sp(1),
      fontFamily: fonts.display,
      fontWeight: 700,
      fontSize: fs(32, 20),
      color: accent + '14',
    },

    // En-tête (identité, dans la sidebar)
    name: {
      fontFamily: fonts.display,
      fontSize: fs(fonts.sizes.name, 15),
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      lineHeight: 1.05,
      color: '#ffffff',
    },
    title: {
      fontFamily: fonts.display,
      fontSize: fs(fonts.sizes.title, 7.5),
      fontWeight: 500,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      color: accent,
    },
    contactText: {
      fontSize: fs(7.3, 6),
      color: colors.background.sidebarTextMuted,
    },
    contactLink: {
      textDecoration: 'none',
    },

    // Styles spécifiques pour la section Skills (sidebar)
    skillsSection: {
      ...(sections.skills?.style || {}),
    },
    skillCategory: {
      width: '100%',
      marginBottom: sp(8),
    },
    skillCategoryTitle: {
      fontSize: fs(fonts.sizes.small, 6.5),
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      color: colors.background.sidebarTextMuted,
      marginBottom: sp(4),
    },
    skillItem: {
      fontSize: fs(fonts.sizes.normal, 7),
      color: colors.background.sidebarText,
    },

    // Styles spécifiques pour la section Soft Skills (sidebar)
    softSkillsSection: {
      ...(sections.softSkills?.style || {}),
    },
    softSkillTitle: {
      fontSize: fs(fonts.sizes.normal, 7.5) + 0.5,
      fontWeight: 700,
      color: '#ffffff',
    },

    // Styles spécifiques pour l'expérience / la formation (colonne principale)
    experienceSection: {
      ...(sections.experience?.style || {}),
    },
    educationSection: {
      ...(sections.education?.style || {}),
    },
    projectsSection: {
      ...(sections.projects?.style || {}),
    },
  });

  // Construire les styles dynamiques (dépendent de la couleur d'accent)
  const dynamicStyles = StyleSheet.create({
    colorAccent: {
      color: accent,
    },
    accentBackground: {
      backgroundColor: accent,
    },
    accentBorder: {
      borderColor: accent,
    },
  });

  return { baseStyles, dynamicStyles };
};

// Densité -> espacement, ré-exporté pour les sections qui en ont besoin
export { getDensitySpacing };
