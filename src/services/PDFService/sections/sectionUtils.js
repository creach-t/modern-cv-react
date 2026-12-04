// src/services/PDFService/sections/sectionUtils.js

import React from 'react';
import { Text, View } from '@react-pdf/renderer';
import { createTokens } from '../scale';

/**
 * Récupère la configuration d'une section spécifique
 * @param {string} sectionName - Nom de la section
 * @param {Object} config - Configuration complète
 * @returns {Object} - Configuration de la section
 */
export const getSectionConfig = (sectionName, config) => {
  return config?.sections?.[sectionName] || {};
};

/**
 * Affiche une période en texte discret (pas de pastille colorée) :
 * aligné à droite, en gris, pour ne pas rivaliser avec le titre du poste.
 * @param {string} period - Texte de la période
 * @param {string} color - Couleur d'accent (non utilisée pour le fond,
 *   conservée pour compatibilité d'appel)
 * @param {Object} config - Configuration complète (pour l'échelle)
 * @returns {React.Component} - Texte de période
 */
export const renderPeriodBadge = (period, color, config) => {
  if (!period) return null;
  const { fs } = createTokens(config);

  return (
    <Text style={{
      fontSize: fs(7.5, 6),
      color: '#8a8a8a',
      flexShrink: 0,
      marginLeft: 4,
    }}>
      {period}
    </Text>
  );
};

/**
 * Affiche une liste de badges (technologies / outils) sous forme de
 * puces fines (contour discret, pas de fond plein) pour rester léger
 * visuellement.
 * @param {Array} items - Liste des éléments à afficher
 * @param {string} secondaryColor - Couleur d'accent
 * @param {Object} config - Configuration complète (pour l'échelle)
 * @returns {React.Component} - Composant de badges
 */
export const renderBadges = (items, secondaryColor, config) => {
  if (!items || items.length === 0) return null;
  const { fs, sp } = createTokens(config);

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: sp(3, 2) }}>
      {items.map((item, i) => (
        <View key={i} style={{
          flexDirection: 'row',
          alignItems: 'center',
          borderWidth: 0.5,
          borderColor: '#d8d8d8',
          borderRadius: 2,
          paddingVertical: sp(1, 0.5),
          paddingHorizontal: sp(4, 2),
        }}>
          <Text style={{ fontSize: fs(6.8, 5.5), color: '#555555' }}>{item}</Text>
        </View>
      ))}
    </View>
  );
};

/**
 * Distribue les éléments en colonnes équilibrées
 * @param {Array} items - Liste des éléments
 * @returns {Array} - Tableau de colonnes
 */
export const createBalancedColumns = (items) => {
  if (!items || !Array.isArray(items) || items.length === 0) return [[], []];
  const midpoint = Math.ceil(items.length / 2);
  return [items.slice(0, midpoint), items.slice(midpoint)];
};
