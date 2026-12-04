import React from 'react';
import { Text, View } from '@react-pdf/renderer';
import { BaseSection } from './BaseSection';
import { renderBadges, createBalancedColumns, renderPeriodBadge } from './sectionUtils';
import { createTokens } from '../scale';

/**
 * Section des expériences professionnelles (colonne principale) : liste à
 * deux colonnes, chaque entrée rattachée à une timeline (point + trait
 * d'accent) - pas de hauteur forcée, chaque carte prend la hauteur que son
 * contenu demande (un éventuel débordement de page est corrigé en amont par
 * un rendu à échelle réduite, voir index.js, plutôt que par un calcul de
 * hauteur approximatif ici).
 */
export const ExperienceSection = ({ userData, styles, translations, language, config }) => {
  const experiences = userData?.experiences || [];
  const { accent, fs, sp } = createTokens(config);

  const [leftColumn, rightColumn] = createBalancedColumns(experiences);

  const renderExperience = (exp, isLast) => (
    <View style={{ flexDirection: 'row' }}>
      <View style={{ width: sp(12, 9), alignItems: 'center' }}>
        <View style={{ width: sp(6.5, 5), height: sp(6.5, 5), borderRadius: sp(3.3, 2.5), backgroundColor: accent, marginTop: sp(2, 1) }} />
        {!isLast && <View style={{ flex: 1, width: 1, backgroundColor: '#e2e2e2', marginTop: sp(2, 1) }} />}
      </View>
      <View style={{ flex: 1, paddingBottom: sp(9, 5) }}>
        {/* En-tête : titre du poste + période */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Text style={{ fontSize: fs(8.5, 7), fontWeight: 700, color: '#222226', flex: 1 }}>
            {exp[language]?.label || ''}
          </Text>
          {renderPeriodBadge(exp.period, accent, config)}
        </View>

        {/* Entreprise */}
        <Text style={{ fontSize: fs(7.8, 6.5), fontWeight: 700, color: accent, marginTop: sp(1) }}>
          {exp.company?.name || ''}
        </Text>

        {/* Description */}
        {exp[language]?.explanation && (
          <Text style={{ fontSize: fs(7.8, 6.5), lineHeight: 1.35, color: '#4a4a4a', marginTop: sp(3) }}>
            {exp[language].explanation}
          </Text>
        )}

        {/* Points clés */}
        {exp[language]?.details && exp[language].details.length > 0 && (
          <View style={{ marginTop: sp(3) }}>
            {exp[language].details.map((detail, idx) => (
              <View key={idx} style={{ flexDirection: 'row', marginBottom: sp(1) }}>
                <Text style={{ fontSize: fs(7.3, 6), color: accent, marginRight: 4 }}>{'–'}</Text>
                <Text style={{ fontSize: fs(7.3, 6), lineHeight: 1.3, color: '#555555', flex: 1 }}>
                  {detail}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Technologies / outils */}
        {((exp.technologies && exp.technologies.length > 0) || (exp[language]?.tools && exp[language].tools.length > 0)) && (
          <View style={{ marginTop: sp(4) }}>
            {exp.technologies && exp.technologies.length > 0 && (
              <View style={{ marginBottom: sp(2) }}>
                <Text style={{ fontSize: fs(6.3, 5.3), color: '#9a9a9a', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: sp(1) }}>
                  {translations.technologies}
                </Text>
                {renderBadges(exp.technologies, accent, config)}
              </View>
            )}
            {exp[language]?.tools && exp[language].tools.length > 0 && (
              <View>
                <Text style={{ fontSize: fs(6.3, 5.3), color: '#9a9a9a', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: sp(1) }}>
                  {translations.tools}
                </Text>
                {renderBadges(exp[language].tools, accent, config)}
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );

  return (
    <BaseSection
      title={translations.experience}
      sectionName="experience"
      variant="main"
      index="01"
      config={config}
      styles={styles}
    >
      <View style={{ flexDirection: 'row', width: '100%', gap: sp(16, 8) }}>
        <View style={{ width: '49%' }}>
          {leftColumn.map((exp, i) => (
            <View key={`left-${i}`}>{renderExperience(exp, i === leftColumn.length - 1)}</View>
          ))}
        </View>
        <View style={{ width: '49%' }}>
          {rightColumn.map((exp, i) => (
            <View key={`right-${i}`}>{renderExperience(exp, i === rightColumn.length - 1)}</View>
          ))}
        </View>
      </View>
    </BaseSection>
  );
};
