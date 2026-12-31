// src/services/PDFService/index.js

import { pdf } from '@react-pdf/renderer';
import { registerFonts } from './fonts';
import { buildUserData } from './dataFormatter';
import CVDocument from './CVDocument';

// Enregistrer les polices
registerFonts();

// Échelle minimale acceptée avant d'abandonner la réduction (en dessous,
// le texte deviendrait illisible) et pas de réduction à chaque itération.
const MIN_SCALE = 0.72;
const SCALE_STEP = 0.06;

/**
 * Compte les pages d'un PDF généré par @react-pdf/renderer en comptant les
 * objets `/Type /Page` (on exclut `/Type /Pages`, qui est la racine de
 * l'arbre des pages et contiendrait toujours la chaîne "/Page").
 * @param {Blob} blob - PDF généré
 * @returns {Promise<number>} - Nombre de pages
 */
const countPdfPages = async (blob) => {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let text = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    text += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  const matches = text.match(/\/Type\s*\/Page(?!s)/g);
  return matches ? matches.length : 1;
};

/**
 * Génère le blob PDF du CV. Le contenu (expériences, projets...) est
 * variable et peut dépasser une page : on rend d'abord à l'échelle
 * nominale, puis on mesure le nombre de pages réellement produit par
 * react-pdf et, s'il dépasse 1, on réduit progressivement polices et
 * espacements (voir scale.js) et on régénère, jusqu'à obtenir une seule
 * page ou atteindre l'échelle minimale lisible.
 * @param {Object} userData - Données utilisateur formatées
 * @param {Object} config - Configuration du PDF
 * @param {string} language - Langue ('fr' ou 'en')
 * @returns {Promise<Blob>} - Blob du PDF (une page si possible)
 */
const renderCvToBlob = async (userData, config, language) => {
  const renderAtScale = (scale) => pdf(
    <CVDocument userData={userData} userConfig={{ ...config, scale }} language={language} />
  ).toBlob();

  let scale = 1;
  let blob = await renderAtScale(scale);
  let pageCount = await countPdfPages(blob);

  while (pageCount > 1 && scale > MIN_SCALE) {
    scale = Math.max(MIN_SCALE, scale - SCALE_STEP);
    blob = await renderAtScale(scale);
    pageCount = await countPdfPages(blob);
  }

  if (pageCount > 1) {
    console.warn(`CV PDF : toujours ${pageCount} pages à l'échelle minimale (${scale}).`);
  }

  return blob;
};

/**
 * Normalise la configuration utilisateur (rétrocompatibilité : une simple
 * chaîne est traitée comme la couleur secondaire)
 * @param {string|Object} userConfig
 * @returns {Object}
 */
const normalizeConfig = (userConfig) => (
  typeof userConfig === 'string'
    ? { style: { colors: { secondary: userConfig } } }
    : userConfig
);

/**
 * Génère et télécharge un CV au format PDF
 * @param {string} language - Langue du CV ('fr' ou 'en')
 * @param {Object} userConfig - Configuration personnalisée du PDF
 * @returns {Promise<boolean>} - Indique si le PDF a été généré avec succès
 */
const generatePDF = async (language, userConfig = {}) => {
  try {
    const config = normalizeConfig(userConfig);
    const userData = await buildUserData(language);
    const blob = await renderCvToBlob(userData, config, language);

    // Télécharger le fichier
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `CV_Theo_CREACH_${language.toUpperCase()}_${new Date().toLocaleDateString().replace(/\//g, '-')}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    return true;
  } catch (error) {
    console.error('Erreur lors de la génération du PDF:', error);
    return false;
  }
};

/**
 * Génère un aperçu du CV au format Blob
 * @param {string} language - Langue du CV ('fr' ou 'en')
 * @param {Object} userConfig - Configuration personnalisée du PDF
 * @returns {Promise<Blob>} - Blob du PDF
 */
export const generatePDFPreview = async (language, userConfig = {}) => {
  const config = normalizeConfig(userConfig);
  const userData = await buildUserData(language);
  return renderCvToBlob(userData, config, language);
};

export default generatePDF;
