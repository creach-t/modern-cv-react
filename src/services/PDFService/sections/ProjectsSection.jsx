import React from 'react';
import { Text, View, Link } from '@react-pdf/renderer';
import { BaseSection } from './BaseSection';
import { createBalancedColumns } from './sectionUtils';
import { SkillIconColored, getTechnologyIconName } from '../icons/SkillIcons';
import { createTokens } from '../scale';

/**
 * Section projets (colonne principale) : liste compacte à deux colonnes,
 * filet fin entre entrées, icônes de techno en bas de ligne.
 */
export const ProjectsSection = ({ userData, styles, translations, language, config }) => {
  const projects = userData?.projects || [];
  const { accent, fs, sp } = createTokens(config);
  const techIconSize = fs(9, 7);

  const renderProject = (project) => (
    <View style={{ marginBottom: sp(6, 3), paddingBottom: sp(5, 2.5), borderBottomWidth: 0.5, borderBottomColor: '#e5e5e5' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={{ fontSize: fs(8, 6.5), fontWeight: 700, color: accent }}>
          {project[language]?.label || project.label || ''}
        </Text>
        {project.link && (
          <Link src={project.link} style={{ textDecoration: 'none' }}>
            <Text style={{ fontSize: fs(6.5, 5.5), color: '#9a9a9a' }}>
              {project.link.replace(/^https?:\/\//, '')}
            </Text>
          </Link>
        )}
      </View>

      <Text style={{ fontSize: fs(7.5, 6.3), lineHeight: 1.3, color: '#4a4a4a', marginTop: sp(1.5) }}>
        {project[language]?.value || project.value || ''}
      </Text>

      {(project.technologies || []).length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: sp(3), gap: sp(3, 2) }}>
          {(project.technologies || []).slice(0, 6).map((tech, index) => (
            <View
              key={`tech-${index}`}
              style={{ width: techIconSize, height: techIconSize, alignItems: 'center', justifyContent: 'center' }}
            >
              <SkillIconColored name={getTechnologyIconName(tech)} size={techIconSize} color={accent} />
            </View>
          ))}
        </View>
      )}
    </View>
  );

  const [leftColumn, rightColumn] = createBalancedColumns(projects);

  return (
    <BaseSection
      title={translations.projects}
      sectionName="projects"
      variant="main"
      index="03"
      config={config}
      styles={styles}
    >
      <View style={{ flexDirection: 'row', width: '100%', gap: sp(16, 8) }}>
        <View style={{ width: '49%' }}>
          {leftColumn.map((project, i) => (
            <View key={`left-${i}`}>{renderProject(project)}</View>
          ))}
        </View>
        <View style={{ width: '49%' }}>
          {rightColumn.map((project, i) => (
            <View key={`right-${i}`}>{renderProject(project)}</View>
          ))}
        </View>
      </View>
    </BaseSection>
  );
};
