import React from 'react';
import { Text, View, Image, Link } from '@react-pdf/renderer';
import { getContactIcon } from '../icons/ContactIcons';
import { createTokens } from '../scale';

/**
 * Bloc d'identité, en haut de la sidebar sombre : photo, nom en grandes
 * capitales (police d'appel), intitulé de poste en accent, puis la liste
 * des contacts (icône + texte), un par ligne - pas de bandeau plein
 * largeur : tout reste dans la colonne de gauche.
 */
export const HeaderSection = ({ userData, styles, config }) => {
  const { accent, fs, sp } = createTokens(config);
  const profilePictureSource = userData.profilePicture || '/img/profil_picture.png';
  const headerOptions = config?.sections?.header?.options || {};
  const showProfilePicture = headerOptions.showProfilePicture !== false;
  const profileSize = Math.round(fs(headerOptions.profilePictureSize || 56, 36));
  const iconSize = fs(headerOptions.contactIconSize || 9.5, 7);

  // Le téléphone n'est pas communiqué dans le CV
  const contacts = userData.contacts?.filter(c => c.type !== 'phone') || [];

  const formatDisplayValue = (url) => {
    if (!url) return '';
    return url.replace(/^(https?:\/\/|mailto:|tel:)/, '').replace(/\/$/, '');
  };

  const getContactDisplayValue = (contact) => {
    if (contact.value) return contact.value;
    if (contact.url) return formatDisplayValue(contact.url);

    const typeToLabel = { github: 'GitHub', website: 'Website', linkedin: 'LinkedIn' };
    return typeToLabel[contact.type] || '';
  };

  return (
    <View style={{ marginBottom: sp(18, 10) }}>
      {showProfilePicture && (
        <Image
          source={profilePictureSource}
          style={{
            width: profileSize,
            height: profileSize,
            borderRadius: profileSize / 2,
            border: `${headerOptions.profilePictureBorderWidth || 1.5}pt solid ${accent}`,
            objectFit: 'cover',
            marginBottom: sp(10, 6),
          }}
        />
      )}

      <Text style={[styles.name, { marginBottom: sp(5, 3) }]}>
        {userData.name}
      </Text>

      <Text style={[styles.title, { marginBottom: sp(12, 7) }]}>
        {userData.title.prefix}{userData.title.highlight}{userData.title.suffix}
      </Text>

      {/* Contacts : icône + texte, un par ligne */}
      <View>
        {contacts.map((contact, index) => {
          const iconType = contact.type || 'document';
          const formattedUrl = contact.url && !contact.url.startsWith('http')
            ? `https://${contact.url}`
            : contact.url;
          const displayValue = getContactDisplayValue(contact);

          const contactItem = (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: sp(5, 3) }}>
              <View style={{ width: iconSize, height: iconSize, marginRight: sp(5, 3), alignItems: 'center', justifyContent: 'center' }}>
                {getContactIcon(iconType, { color: accent, size: iconSize })}
              </View>
              <Text style={styles.contactText}>{displayValue}</Text>
            </View>
          );

          return contact.url ? (
            <Link key={`contact-${index}`} src={formattedUrl} style={styles.contactLink}>
              {contactItem}
            </Link>
          ) : (
            <View key={`contact-${index}`}>{contactItem}</View>
          );
        })}
      </View>
    </View>
  );
};
