// src/services/PDFService/sections/BaseSection.jsx

import React from 'react';
import { Text, View } from '@react-pdf/renderer';

/**
 * Enveloppe commune à toutes les sections, avec deux habillages de titre
 * selon la colonne où elles vivent :
 * - `variant="sidebar"` (défaut) : petit libellé blanc en capitales,
 *   souligné d'un court trait d'accent - pour la colonne sombre.
 * - `variant="main"` : gros libellé en capitales avec un numéro fantôme
 *   (`index`, ex. "01") posé derrière - pour la colonne claire.
 */
export const BaseSection = ({
  title,
  children,
  styles,
  sectionName,
  variant = 'sidebar',
  index,
  customStyle = {}
}) => {
  const wrapperStyle = [styles.section, styles[`${sectionName}Section`] || {}, customStyle];

  if (variant === 'main') {
    return (
      <View style={wrapperStyle}>
        <View style={{ position: 'relative', marginBottom: 8 }}>
          {index && <Text style={styles.mainSectionNumeral}>{index}</Text>}
          <Text style={styles.mainSectionTitle}>{title}</Text>
        </View>
        {children}
      </View>
    );
  }

  return (
    <View style={wrapperStyle}>
      <Text style={styles.sidebarSectionTitle}>{title}</Text>
      <View style={styles.sidebarSectionRule} />
      {children}
    </View>
  );
};
