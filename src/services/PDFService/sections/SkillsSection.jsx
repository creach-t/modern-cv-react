// src/services/PDFService/sections/SkillsSection.jsx

import React from 'react';
import { Text, View } from '@react-pdf/renderer';
import { SkillIconColored } from '../icons/SkillIcons';
import { BaseSection } from './BaseSection';
import { getSectionConfig } from './sectionUtils';
import { createTokens } from '../scale';

const LEVEL_SEGMENTS = 4;

/**
 * Section des compétences techniques (sidebar) : par catégorie, chaque
 * compétence est une ligne icône + nom + jauge de niveau (segments pleins),
 * un seul motif graphique (le point/segment) repris dans toute la sidebar
 * plutôt qu'une barre de progression ou un pourcentage.
 */
export const SkillsSection = ({ userData, styles, translations, config }) => {
  const skills = userData?.skills || [];
  const { accent, fs, sp } = createTokens(config);

  const sectionConfig = getSectionConfig('skills', config);
  const showIcons = sectionConfig.options?.showIcons !== false;
  const iconSize = fs(sectionConfig.options?.iconSize || 10, 7.5);
  const segmentSize = sp(5, 3.5);

  return (
    <BaseSection
      title={translations.skills}
      sectionName="skills"
      config={config}
      styles={styles}
    >
      {skills
        .filter(category => category.skills && category.skills.some(skill => skill.level > 2))
        .map((category, index) => (
        <View key={index} style={styles.skillCategory}>
          <Text style={styles.skillCategoryTitle}>
            {category.category}
          </Text>

          {category.skills
            .filter(skill => skill.level > 2)
            .sort((a, b) => b.level - a.level)
            .map((skill, skillIndex) => (
              <View key={skillIndex} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: sp(4, 2) }}>
                {showIcons && (
                  <View style={{ width: iconSize + 3, height: iconSize + 3, marginRight: sp(4, 2), alignItems: 'center', justifyContent: 'center' }}>
                    <SkillIconColored name={skill.name} size={iconSize} color={accent} />
                  </View>
                )}
                <Text style={[styles.skillItem, { flex: 1 }]}>{skill.name}</Text>
                <View style={{ flexDirection: 'row', gap: sp(2, 1) }}>
                  {Array.from({ length: LEVEL_SEGMENTS }).map((_, segIndex) => (
                    <View
                      key={segIndex}
                      style={{
                        width: segmentSize,
                        height: segmentSize,
                        borderRadius: segmentSize * 0.3,
                        backgroundColor: segIndex < skill.level ? accent : 'rgba(255,255,255,0.14)',
                      }}
                    />
                  ))}
                </View>
              </View>
          ))}
        </View>
      ))}
    </BaseSection>
  );
};
