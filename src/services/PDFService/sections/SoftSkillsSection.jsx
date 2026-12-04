// src/services/PDFService/sections/SoftSkillsSection.jsx
import React from 'react';
import { Text, View } from '@react-pdf/renderer';
import { SkillIconColored } from '../icons/SkillIcons';
import { BaseSection } from './BaseSection';
import { createTokens } from '../scale';

/**
 * Section soft skills (sidebar) : icône en couleur d'accent + titre blanc +
 * courte description en gris clair.
 */
export const SoftSkillsSection = ({ userData, styles, translations, language, config }) => {
  const softSkills = userData?.softSkills || [];
  const { accent, fs, sp } = createTokens(config);
  const iconSize = fs(10, 7.5);

  return (
    <BaseSection
      title={translations.softSkills}
      sectionName="softSkills"
      config={config}
      styles={styles}
    >
      <View>
        {softSkills
          .filter(skill => skill.id !== 'hobbies')
          .map((skill, index) => (
            <View key={index} style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: sp(6, 3) }}>
              <View style={{ width: iconSize, height: iconSize, marginRight: sp(5, 3), marginTop: sp(1) }}>
                <SkillIconColored name={skill.icon} size={iconSize} color={accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.softSkillTitle}>{skill.title[language]}</Text>
                {skill.description[language] && (
                  <Text style={{ fontSize: fs(7, 5.5), lineHeight: 1.25, color: '#b8bac1', marginTop: sp(1) }}>
                    {skill.description[language]}
                  </Text>
                )}
              </View>
            </View>
          ))}
      </View>
    </BaseSection>
  );
};
