import React from 'react';
import { Text, View } from '@react-pdf/renderer';
import { BaseSection } from './BaseSection';
import { renderBadges, createBalancedColumns, renderPeriodBadge } from './sectionUtils';
import { createTokens } from '../scale';

/**
 * Section formation (colonne principale) : même traitement visuel que
 * l'expérience (timeline à deux colonnes, hauteur naturelle).
 */
export const EducationSection = ({ userData, styles, translations, language, config }) => {
  const education = userData?.education || [];
  const { accent, fs, sp } = createTokens(config);

  const [leftColumn, rightColumn] = createBalancedColumns(education);

  const renderEducation = (edu, isLast) => (
    <View style={{ flexDirection: 'row' }}>
      <View style={{ width: sp(12, 9), alignItems: 'center' }}>
        <View style={{ width: sp(6.5, 5), height: sp(6.5, 5), borderRadius: sp(3.3, 2.5), backgroundColor: accent, marginTop: sp(2, 1) }} />
        {!isLast && <View style={{ flex: 1, width: 1, backgroundColor: '#e2e2e2', marginTop: sp(2, 1) }} />}
      </View>
      <View style={{ flex: 1, paddingBottom: sp(9, 5) }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Text style={{ fontSize: fs(8.5, 7), fontWeight: 700, color: '#222226', flex: 1 }}>
            {edu[language]?.label || ''}
          </Text>
          {renderPeriodBadge(edu.period, accent, config)}
        </View>

        <Text style={{ fontSize: fs(7.8, 6.5), fontWeight: 700, color: accent, marginTop: sp(1) }}>
          {edu.school?.name || ''}
        </Text>

        {edu[language]?.explanation && (
          <Text style={{ fontSize: fs(7.8, 6.5), lineHeight: 1.35, color: '#4a4a4a', marginTop: sp(3) }}>
            {edu[language].explanation}
          </Text>
        )}

        {edu.technologies && edu.technologies.length > 0 && (
          <View style={{ marginTop: sp(4) }}>
            <Text style={{ fontSize: fs(6.3, 5.3), color: '#9a9a9a', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: sp(1) }}>
              {translations.technologies}
            </Text>
            {renderBadges(edu.technologies, accent, config)}
          </View>
        )}
      </View>
    </View>
  );

  return (
    <BaseSection
      title={translations.education}
      sectionName="education"
      variant="main"
      index="02"
      config={config}
      styles={styles}
    >
      <View style={{ flexDirection: 'row', width: '100%', gap: sp(16, 8) }}>
        <View style={{ width: '49%' }}>
          {leftColumn.map((edu, i) => (
            <View key={`left-${i}`}>{renderEducation(edu, i === leftColumn.length - 1)}</View>
          ))}
        </View>
        <View style={{ width: '49%' }}>
          {rightColumn.map((edu, i) => (
            <View key={`right-${i}`}>{renderEducation(edu, i === rightColumn.length - 1)}</View>
          ))}
        </View>
      </View>
    </BaseSection>
  );
};
