import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Spacing } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { InfoCard, PageHeader, PageShell, PrimaryButton, SectionHeader } from '../components/ui';
import { resolveApiAsset } from '../services/apiClient';
import { localizeCity, localizeLabName } from '../utils/hindiContent';

export default function LabDetailsScreen({ navigation, route }) {
  const { session } = useAuth();
  const { language, t } = useLanguage();
  const lab = route.params?.lab;
  const tests = route.params?.tests || [];
  const [imageFailed, setImageFailed] = useState(false);

  if (!lab) {
    return (
      <PageShell>
        <PageHeader navigation={navigation} eyebrow={t('partnerLabEyebrow')} title={t('labNotFound')} />
        <Text style={styles.emptyText}>{t('labNotFoundHint')}</Text>
      </PageShell>
    );
  }

  const imageUri = resolveApiAsset(lab.profileImage || lab.image);
  const rating = Number(lab.rating) || 0;
  const reviewCount = Number(lab.reviewCount) || 0;
  const fullAddress = [
    typeof lab.address === 'string' ? lab.address : lab.address?.street,
    lab.city || lab.address?.city,
    lab.state || lab.address?.state,
  ]
    .filter(Boolean)
    .join(', ');
  const tags = Array.isArray(lab.tags) ? lab.tags.filter(Boolean) : [];

  const bookTest = (test) => {
    const selectedTest = test || tests[0];
    if (!selectedTest) {
      navigation.goBack();
      return;
    }
    if (session?.role === 'user') {
      navigation.navigate('LabBooking', { test: selectedTest, lab });
    } else {
      navigation.navigate('Login', { role: 'user', labTest: selectedTest });
    }
  };

  return (
    <PageShell>
      <PageHeader
        navigation={navigation}
        eyebrow={t('partnerLabEyebrow')}
        title={localizeLabName(lab.name, language)}
        subtitle={localizeCity(lab.city || lab.address?.city, language) || t('certifiedDiagnosticLab')}
      />

      <InfoCard style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View style={styles.logoWrap}>
            {imageUri && !imageFailed ? (
              <Image
                source={{ uri: imageUri }}
                style={styles.logoImage}
                onError={() => setImageFailed(true)}
              />
            ) : (
              <Feather name="activity" size={26} color={Colors.primary} />
            )}
          </View>
          <View style={styles.heroInfo}>
            {lab.isVerified ? (
              <View style={styles.verifiedPill}>
                <Feather name="check-circle" size={12} color={Colors.accent} />
                <Text style={styles.verifiedText}>{t('verifiedPartner')}</Text>
              </View>
            ) : null}
            {rating > 0 || reviewCount > 0 ? (
              <View style={styles.ratingRow}>
                {rating > 0 ? <Text style={styles.rating}>★ {rating.toFixed(1)}</Text> : null}
                {reviewCount > 0 ? <Text style={styles.reviewCount}>({reviewCount} reviews)</Text> : null}
              </View>
            ) : null}
          </View>
        </View>

        {lab.description ? <Text style={styles.description}>{lab.description}</Text> : null}

        {tags.length ? (
          <View style={styles.tagsRow}>
            {tags.map((tag) => (
              <View key={tag} style={styles.tagChip}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </InfoCard>

      <SectionHeader title={t('contactLocation')} />
      <InfoCard style={styles.detailsCard}>
        {fullAddress ? (
          <View style={styles.detailRow}>
            <Feather name="map-pin" size={16} color={Colors.primary} />
            <Text style={styles.detailText}>{fullAddress}</Text>
          </View>
        ) : null}
        {lab.phone ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => Linking.openURL(`tel:${lab.phone}`)}
            style={({ pressed }) => [styles.detailRow, pressed && styles.pressed]}
          >
            <Feather name="phone" size={16} color={Colors.accent} />
            <Text style={[styles.detailText, styles.linkText]}>{lab.phone}</Text>
          </Pressable>
        ) : null}
        {lab.email ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => Linking.openURL(`mailto:${lab.email}`)}
            style={({ pressed }) => [styles.detailRow, pressed && styles.pressed]}
          >
            <Feather name="mail" size={16} color={Colors.primary} />
            <Text style={[styles.detailText, styles.linkText]}>{lab.email}</Text>
          </Pressable>
        ) : null}
      </InfoCard>

      {tests.length ? (
        <>
          <SectionHeader title={t('availableDiagnosticTests')} />
          {tests.slice(0, 6).map((test) => (
            <InfoCard key={test._id || test.title || test.name} style={styles.testCard}>
              <View style={styles.testRow}>
                <View style={styles.testInfo}>
                  <Text style={styles.testName}>{test.name || test.title}</Text>
                  <Text style={styles.testMeta}>
                    ₹{test.price} · {t('resultsInHours', { hours: test.turnaroundTimeHours || 24 })}
                  </Text>
                </View>
                <PrimaryButton title={t('bookShort')} compact onPress={() => bookTest(test)} />
              </View>
            </InfoCard>
          ))}
        </>
      ) : null}
    </PageShell>
  );
}

const styles = StyleSheet.create({
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
  heroCard: {
    gap: Spacing.md,
  },
  heroTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.md,
  },
  logoWrap: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: 16,
    height: 64,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 64,
  },
  logoImage: {
    height: 64,
    width: 64,
  },
  heroInfo: {
    flex: 1,
    gap: Spacing.xs,
  },
  verifiedPill: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: Colors.accentLight,
    borderRadius: 999,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  verifiedText: {
    color: Colors.accent,
    fontSize: 11,
    fontWeight: '700',
  },
  ratingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  rating: {
    color: Colors.star,
    fontSize: 13,
    fontWeight: '700',
  },
  reviewCount: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  description: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  tagChip: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 999,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
  },
  tagText: {
    color: Colors.primaryDark,
    fontSize: 11,
    fontWeight: '600',
  },
  detailsCard: {
    gap: Spacing.md,
  },
  detailRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  detailText: {
    color: Colors.text,
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  linkText: {
    color: Colors.primary,
    fontWeight: '600',
  },
  testCard: {
    marginBottom: Spacing.sm,
  },
  testRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.md,
    justifyContent: 'space-between',
  },
  testInfo: {
    flex: 1,
  },
  testName: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  testMeta: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 3,
  },
  pressed: {
    opacity: 0.75,
  },
});
