// src/services/PDFService/fonts.js

import { Font } from '@react-pdf/renderer';

/**
 * Enregistre les polices nécessaires pour le PDF.
 * Deux familles, volontairement contrastées : Oswald (condensée, en
 * capitales) pour le nom et les titres de section - l'élément "fort" du
 * design - et Roboto pour tout le texte courant, plus lisible en petit corps.
 */
export const registerFonts = () => {
  Font.register({
    family: 'Roboto',
    fonts: [
      { src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-regular-webfont.ttf', fontWeight: 400 },
      { src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-medium-webfont.ttf', fontWeight: 500 },
      { src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-bold-webfont.ttf', fontWeight: 700 },
      { src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-italic-webfont.ttf', fontWeight: 400, fontStyle: 'italic' },
    ],
  });

  Font.register({
    family: 'Oswald',
    fonts: [
      { src: 'https://cdn.jsdelivr.net/fontsource/fonts/oswald@latest/latin-500-normal.ttf', fontWeight: 500 },
      { src: 'https://cdn.jsdelivr.net/fontsource/fonts/oswald@latest/latin-600-normal.ttf', fontWeight: 600 },
      { src: 'https://cdn.jsdelivr.net/fontsource/fonts/oswald@latest/latin-700-normal.ttf', fontWeight: 700 },
    ],
  });
};