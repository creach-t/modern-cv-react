import React from 'react';
import { Text, View } from '@react-pdf/renderer';
import { BaseSection } from './BaseSection';
import { SkillIconColored } from '../icons/SkillIcons';
import { createTokens } from '../scale';

/**
 * Section centres d'intérêt (sidebar) : puces en contour clair sur fond
 * sombre, cohérentes avec le reste de la colonne.
 */
export const HobbiesSection = ({ translations, language, config, styles }) => {
  const { accent, fs, sp } = createTokens(config);
  const iconSize = fs(9, 7);

  const hobbies = [
    { name: language === 'fr' ? 'Électronique' : 'Electronics', icon: 'electronics' },
    { name: language === 'fr' ? 'Bricolage' : 'DIY', icon: 'drill' },
    { name: language === 'fr' ? 'Nature' : 'Nature', icon: 'leaf' }
  ];

  return (
    <BaseSection
      title={translations.hobbies || "Centres d'intérêt"}
      sectionName="hobbies"
      config={config}
      styles={styles}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: sp(4, 2) }}>
        {hobbies.map((hobby, index) => (
          <View
            key={`hobby-${index}`}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              borderWidth: 0.5,
              borderColor: 'rgba(255,255,255,0.25)',
              borderRadius: 3,
              paddingVertical: sp(2, 1),
              paddingHorizontal: sp(5, 3),
            }}
          >
            <View style={{ width: iconSize, height: iconSize, marginRight: sp(3, 2) }}>
              <SkillIconColored name={hobby.icon} size={iconSize} color={accent} />
            </View>
            <Text style={{ fontSize: fs(7, 5.5), color: '#d6d7db' }}>{hobby.name}</Text>
          </View>
        ))}
      </View>
    </BaseSection>
  );
};
