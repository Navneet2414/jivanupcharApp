import { Feather } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Spacing } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  InfoCard,
  PageHeader,
  PageShell,
  PrimaryButton,
  SearchField,
  SectionHeader,
} from '../components/ui';
import { fetchLabPackages, fetchLaboratories, fetchLabTests } from '../services/patientService';
import { localizeCity, localizeLabName } from '../utils/hindiContent';
import { matchesSearch } from '../utils/search';

export default function LaboratoryScreen({ navigation }) {
  const { session } = useAuth();
  const { language, t } = useLanguage();
  const [query, setQuery] = useState('');
  const [tests, setTests] = useState([]);
  const [packages, setPackages] = useState([]);
  const [laboratories, setLaboratories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [availableTests, availablePackages, availableLabs] = await Promise.all([
        fetchLabTests(),
        fetchLabPackages(),
        fetchLaboratories(),
      ]);
      setTests(availableTests);
      setPackages(availablePackages);
      setLaboratories(availableLabs);
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const visibleTests = useMemo(() => {
    return tests.filter((test) =>
      matchesSearch(query, test.name, test.title, test.category, test.description, test.preparation),
    );
  }, [query, tests]);
  const visiblePackages = useMemo(() => {
    return packages.filter((item) =>
      matchesSearch(query, item.title, item.name, item.testIncludes, item.includes),
    );
  }, [packages, query]);

  const bookTest = (test) => {
    if (session?.role === 'user') {
      navigation.navigate('LabBooking', { test });
    } else {
      navigation.navigate('Login', { role: 'user', labTest: test });
    }
  };

  return (
    <PageShell showAppHeader>
      <PageHeader
        eyebrow={t('diagnosticsEyebrow')}
        title={t('bookLabTestsTitle')}
        subtitle={t('bookLabTestsSubtitle')}
      />
      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder={t('searchTestsPackages')}
      />

      {loading ? (
        <InfoCard style={styles.stateCard}>
          <ActivityIndicator color={Colors.primary} />
          <Text style={styles.emptyText}>{t('loadingTestsLabs')}</Text>
        </InfoCard>
      ) : loadError ? (
        <InfoCard style={styles.stateCard}>
          <Text style={styles.errorText}>{loadError}</Text>
          <PrimaryButton title={t('retryLoadingTests')} compact onPress={loadCatalog} />
        </InfoCard>
      ) : null}

      <SectionHeader title={t('popularHealthPackages')} />
      <Text style={styles.sectionIntro}>{t('popularPackagesIntro')}</Text>
      {visiblePackages.map((item) => (
        <InfoCard key={item._id || item.title || item.name} style={styles.packageCard}>
          <View style={styles.packageTop}>
            <View style={styles.packageTitleWrap}>
              <Text style={styles.packageTitle}>{item.title || item.name}</Text>
              <Text style={styles.popularBadge}>{t('popularBadge')}</Text>
            </View>
            <Text style={styles.discount}>{item.discount}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.price}>₹{item.price}</Text>
            {item.originalPrice ? <Text style={styles.oldPrice}>₹{item.originalPrice}</Text> : null}
          </View>
          <Text style={styles.includesLabel}>{t('includesLabel')}</Text>
          <View style={styles.includesList}>
            {(item.testIncludes || item.includes || []).map((test) => (
              <View key={test} style={styles.includeItem}>
                <Feather name="check-circle" size={14} color={Colors.accent} />
                <Text style={styles.includeText}>{test}</Text>
              </View>
            ))}
          </View>
          <PrimaryButton title={t('bookPackage')} onPress={() => bookTest(item)} />
        </InfoCard>
      ))}

      <SectionHeader title={t('individualTests')} />
      <Text style={styles.sectionIntro}>{t('individualTestsIntro')}</Text>
      {!loading && !loadError && visibleTests.length === 0 ? (
        <InfoCard>
          <Text style={styles.emptyText}>{t('noTestsMatch', { query })}</Text>
        </InfoCard>
      ) : (
        visibleTests.map((test) => (
          <InfoCard key={test._id || test.title} style={styles.testCard}>
            <View style={styles.testHeader}>
              <Text style={styles.category}>{test.category || t('diagnosticTest')}</Text>
              <Text style={styles.rating}>★ {test.rating || '4.8'}</Text>
            </View>
            <Text style={styles.testTitle}>{test.name || test.title}</Text>
            <Text style={styles.testDescription}>{test.description}</Text>
            <View style={styles.testMetaRow}>
              <Text style={styles.testPrice}>₹{test.price}</Text>
              <Text style={styles.testMeta}>{t('resultsInHours', { hours: test.turnaroundTimeHours || 24 })}</Text>
            </View>
            <Text style={styles.preparation}>{t('preparationLabel', { prep: test.preparation })}</Text>
            <PrimaryButton title={t('bookTest')} onPress={() => bookTest(test)} compact />
          </InfoCard>
        ))
      )}

      <SectionHeader title={t('certifiedPartnerLabs')} />
      <Text style={styles.sectionIntro}>{t('partnerLabsIntro')}</Text>
      {laboratories.map((lab) => (
        <Pressable
          key={lab._id || lab.name}
          accessibilityRole="button"
          accessibilityLabel={`View ${lab.name} details`}
          onPress={() => navigation.navigate('LabDetails', { lab, tests })}
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          <InfoCard style={styles.labCard}>
            <View style={styles.labIcon}>
              <Feather name="activity" size={20} color={Colors.primary} />
            </View>
            <View style={styles.labInfo}>
              <Text style={styles.labName}>{localizeLabName(lab.name, language)}</Text>
              <Text style={styles.labMeta}>
                {localizeCity(lab.city || lab.address?.city || 'India', language)} · {lab.phone || t('contactLab')}
              </Text>
              <Text numberOfLines={2} style={styles.labMeta}>{lab.description || t('certifiedDiagnosticLab')}</Text>
            </View>
            <Feather name="chevron-right" size={18} color={Colors.textLight} />
          </InfoCard>
        </Pressable>
      ))}
    </PageShell>
  );
}

const styles = StyleSheet.create({
  sectionIntro: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: Spacing.md,
    marginTop: -Spacing.sm,
  },
  packageCard: {
    marginBottom: Spacing.md,
  },
  packageTop: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  packageTitleWrap: {
    flex: 1,
  },
  packageTitle: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  popularBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.accentLight,
    borderRadius: 999,
    color: Colors.accent,
    fontSize: 9,
    fontWeight: '700',
    marginTop: Spacing.xs,
    overflow: 'hidden',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  discount: {
    color: Colors.error,
    fontSize: 11,
    fontWeight: '700',
  },
  priceRow: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  price: {
    color: Colors.accent,
    fontSize: 22,
    fontWeight: '800',
  },
  oldPrice: {
    color: Colors.textLight,
    fontSize: 13,
    textDecorationLine: 'line-through',
  },
  includesLabel: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginTop: Spacing.md,
  },
  includesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
    marginTop: Spacing.sm,
  },
  includeItem: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    width: '47%',
  },
  includeText: {
    color: Colors.textSecondary,
    flex: 1,
    fontSize: 11,
  },
  testCard: {
    marginBottom: Spacing.md,
  },
  testHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  category: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '600',
  },
  rating: {
    color: Colors.star,
    fontSize: 12,
    fontWeight: '600',
  },
  testTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginTop: Spacing.sm,
  },
  testDescription: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  testMetaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
  },
  testPrice: {
    color: Colors.accent,
    fontSize: 18,
    fontWeight: '700',
  },
  testMeta: {
    color: Colors.textSecondary,
    fontSize: 11,
  },
  preparation: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginBottom: Spacing.md,
    marginTop: Spacing.sm,
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
  labCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  stateCard: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  errorText: {
    color: Colors.error,
    fontSize: 12,
    textAlign: 'center',
  },
  labIcon: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: 13,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  labInfo: {
    flex: 1,
  },
  labName: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  labMeta: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  pressed: {
    opacity: 0.78,
  },
});
