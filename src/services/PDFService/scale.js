// src/services/PDFService/scale.js

/**
 * Le PDF est rendu une première fois à l'échelle 1, puis - si le contenu
 * dépasse une page - ré-exporté à une échelle réduite (voir index.js).
 * Chaque section lit ce facteur depuis `config.scale` et l'applique à ses
 * tailles de police / espacements via les helpers ci-dessous, plutôt que
 * d'utiliser des valeurs fixes qui débordent silencieusement.
 */
export const getScale = (config) => config?.scale ?? 1;

/**
 * Construit les jetons de design (couleur d'accent + fonctions d'échelle)
 * à partir de la configuration courante.
 * @param {Object} config - Configuration complète du document
 * @returns {{ scale: number, accent: string, fs: Function, sp: Function }}
 */
export const createTokens = (config) => {
  const scale = getScale(config);
  const accent = config?.style?.colors?.secondary || '#0077cc';
  const round = (n) => Math.round(n * 10) / 10;

  // fontSize : jamais en-dessous d'un minimum lisible
  const fs = (base, min = 6.5) => round(Math.max(min, base * scale));
  // espacements (marges, paddings, gaps) : peuvent descendre jusqu'à 0
  const sp = (base, min = 0) => round(Math.max(min, base * scale));

  return { scale, accent, fs, sp };
};
