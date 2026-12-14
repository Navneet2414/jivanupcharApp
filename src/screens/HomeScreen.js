import { Feather } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Colors, Spacing } from '../constants/theme';
import { PageShell, PrimaryButton, SearchField, SectionHeader } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import DoctorQuickActions from '../components/DoctorQuickActions';
import { fetchPublicDoctors } from '../services/doctorService';
import { localizeDoctor, localizePersonName, localizeSpecialization } from '../utils/hindiContent';
import { matchesSearch } from '../utils/search';

const serviceKeys = [
  { titleKey: 'serviceDoctorAppointments', icon: 'users', tab: 'Doctors', color: Colors.primaryLight, iconColor: Colors.primary },
  { titleKey: 'serviceBookLabTests', icon: 'activity', tab: 'Tests', color: Colors.accentLight, iconColor: Colors.accent },
  { titleKey: 'serviceOrderMedicines', icon: 'package', tab: 'Medicines', color: Colors.starLight, iconColor: Colors.warning },
  { titleKey: 'serviceHealthArticles', icon: 'book-open', tab: 'HealthArticles', color: Colors.primaryLight, iconColor: Colors.primary },
];

const welcomeEyebrows = {
  user: 'YOUR HEALTH JOURNEY',
  doctor: 'YOUR PRACTICE',
  laboratory: 'YOUR LABORATORY',
  pharmacy: 'YOUR PHARMACY',
};

export default function HomeScreen({ navigation }) {
  const { session } = useAuth();
  const { language, t } = useLanguage();
  const [doctorSearch, setDoctorSearch] = useState('');
  const [allDoctors, setAllDoctors] = useState([]);

  useEffect(() => {
    let active = true;
    fetchPublicDoctors()
      .then((availableDoctors) => {
        if (active) setAllDoctors(availableDoctors);
      })
      .catch(() => {
        if (active) setAllDoctors([]);
      });
    return () => { active = false; };
  }, []);

  const featuredDoctors = useMemo(() => allDoctors.slice(0, 3), [allDoctors]);

  const { matchingSpecialties, matchingDoctors } = useMemo(() => {
    const trimmed = doctorSearch.trim();
    if (!trimmed) {
      return { matchingSpecialties: [], matchingDoctors: [] };
    }

    const specialties = [...new Set(allDoctors.map((d) => d.specialization).filter(Boolean))]
      .filter((spec) => matchesSearch(trimmed, spec))
      .slice(0, 3);

    const doctors = allDoctors
      .filter((doctor) =>
        matchesSearch(
          trimmed,
          doctor.name,
          doctor.specialization,
          doctor.hospital,
          doctor.clinic,
          doctor.degree,
          doctor.location,
          doctor.address?.city,
        ),
      )
      .slice(0, 5);

    return { matchingSpecialties: specialties, matchingDoctors: doctors };
  }, [allDoctors, doctorSearch]);

  const searchDoctors = () => {
    navigation.navigate('Doctors', { query: doctorSearch });
  };
  const roleLabels = {
    user: 'health journey',
    doctor: 'patient care',
    laboratory: 'diagnostic care',
    pharmacy: 'pharmacy services',
  };
  const rawName = session?.user?.name || session?.user?.ownerName || session?.user?.email;
  const localizedRawName = session?.user?.name || session?.user?.ownerName
    ? localizePersonName(rawName, language)
    : rawName;
  const displayName = session?.role === 'doctor' && localizedRawName && !/^(dr\.?\s|डॉ\.)/i.test(localizedRawName)
    ? `${language === 'hi' ? 'डॉ.' : 'Dr.'} ${localizedRawName}`
    : localizedRawName;
  const baseServices = [
    { title: language === 'hi' ? 'AI स्वास्थ्य सहायक' : 'AI Health Assistant', icon: 'message-circle', tab: 'HealthAssistant', color: Colors.primaryLight, iconColor: Colors.primary },
    ...serviceKeys.map((item) => ({ ...item, title: t(item.titleKey) })),
  ];
  const homeServices = session?.role === 'user'
    ? [{ title: t('serviceMyBookings'), icon: 'clipboard', tab: 'MyBookings', color: Colors.accentLight, iconColor: Colors.accent }, ...baseServices]
    : baseServices;

  return (
    <PageShell contentStyle={styles.content} showAppHeader>
      <View style={styles.hero}>
        <Text style={styles.heroEyebrow}>{session ? welcomeEyebrows[session.role] || 'YOUR ACCOUNT' : t('heroEyebrowDefault')}</Text>
        <Text style={styles.heroTitle}>
          {session ? t('heroWelcomeBack', { name: displayName || '' }) : t('heroTitleDefault')}
        </Text>
        <Text style={styles.heroDescription}>
          {session
            ? t('heroDescSignedIn', { role: roleLabels[session.role] || 'healthcare' })
            : t('heroDescDefault')}
        </Text>
        <View style={styles.heroFeatures}>
          <Text style={styles.heroFeature}>{t('heroFeatDoctors')}</Text>
          <Text style={styles.heroFeature}>{t('heroFeatSecure')}</Text>
          <Text style={styles.heroFeature}>{t('heroFeat247')}</Text>
        </View>
        <PrimaryButton
          title={t('exploreServices')}
          icon="arrow-right"
          onPress={() => navigation.navigate('Doctors')}
        />
      </View>

      <Pressable accessibilityRole="button" onPress={() => navigation.navigate('EmergencyCare')} style={({ pressed }) => [styles.emergencyCard, pressed && styles.pressed]}>
        <View style={styles.emergencyIcon}><Feather name="phone-call" size={19} color={Colors.error} /></View>
        <View style={styles.emergencyCopy}><Text style={styles.emergencyTitle}>{t('needUrgentCare')}</Text><Text style={styles.emergencyText}>{t('findEmergencySupport')}</Text></View>
        <Feather name="arrow-up-right" size={18} color={Colors.error} />
      </Pressable>

      <View style={styles.searchCard}>
        <Text style={styles.searchTitle}>{t('quickDoctorSearch')}</Text>
        <SearchField
          accessibilityLabel={t('searchDoctorsSpecialtiesPlaceholder')}
          onChangeText={setDoctorSearch}
          onSubmitEditing={searchDoctors}
          placeholder={t('searchDoctorsSpecialtiesPlaceholder')}
          value={doctorSearch}
        />
        {doctorSearch.trim().length > 0 ? (
          <View style={styles.suggestionsBox}>
            {matchingSpecialties.map((spec) => (
              <Pressable
                key={`spec-${spec}`}
                accessibilityRole="button"
                onPress={() => navigation.navigate('Doctors', { query: spec })}
                style={({ pressed }) => [styles.suggestionRow, pressed && styles.pressed]}
              >
                <View style={styles.suggestionIcon}>
                  <Feather name="tag" size={14} color={Colors.primary} />
                </View>
                <View style={styles.suggestionInfo}>
                  <Text style={styles.suggestionTitle}>{localizeSpecialization(spec, language)}</Text>
                  <Text style={styles.suggestionSubtitle}>{t('specializationLabel')}</Text>
                </View>
                <Feather name="arrow-up-right" size={15} color={Colors.textLight} />
              </Pressable>
            ))}
            {matchingDoctors.map((doctor) => {
              const displayDoc = localizeDoctor(doctor, language);
              return (
              <Pressable
                key={`doc-${doctor._id || doctor.id}`}
                accessibilityRole="button"
                onPress={() => navigation.navigate('DoctorDetails', { doctor })}
                style={({ pressed }) => [styles.suggestionRow, pressed && styles.pressed]}
              >
                <View style={styles.suggestionIcon}>
                  <Feather name="user" size={14} color={Colors.accent} />
                </View>
                <View style={styles.suggestionInfo}>
                  <Text numberOfLines={1} style={styles.suggestionTitle}>{displayDoc.name}</Text>
                  <Text numberOfLines={1} style={styles.suggestionSubtitle}>
                    {[displayDoc.specialization, displayDoc.location].filter(Boolean).join(' · ')}
                  </Text>
                </View>
                <Feather name="chevron-right" size={15} color={Colors.textLight} />
              </Pressable>
              );
            })}
            {matchingSpecialties.length === 0 && matchingDoctors.length === 0 ? (
              <Text style={styles.noSuggestionText}>{t('noMatchingSuggestions')}</Text>
            ) : null}
          </View>
        ) : null}
        <PrimaryButton title={t('searchDoctorsBtn')} onPress={searchDoctors} compact />
      </View>

      <SectionHeader title={t('completeHealthcareSolutions')} />
      <Text style={styles.sectionDescription}>
        {t('everythingInOnePlace')}
      </Text>
      <View style={styles.services}>
        {homeServices.map((service) => (
          <Pressable
            key={service.title}
            accessibilityRole="button"
            onPress={() => navigation.navigate(service.tab)}
            style={({ pressed }) => [styles.serviceCard, pressed && styles.pressed]}
          >
            <View style={[styles.serviceIcon, { backgroundColor: service.color }]}>
              <Feather name={service.icon} size={21} color={service.iconColor} />
            </View>
            <Text style={styles.serviceTitle}>{service.title}</Text>
            <Feather name="arrow-up-right" size={16} color={Colors.textLight} />
          </Pressable>
        ))}
      </View>

      <SectionHeader
        title={t('featuredDoctors')}
        action={t('viewAll')}
        onAction={() => navigation.navigate('Doctors')}
      />
      <Text style={styles.sectionDescription}>
        {t('featuredDoctorsDesc')}
      </Text>
      {featuredDoctors.map((doctor) => {
        const displayDoc = localizeDoctor(doctor, language);
        return (
        <View key={doctor._id || doctor.id} style={styles.doctorCard}>
          <View style={styles.doctorMainWrap}>
            <Pressable accessibilityRole="button" accessibilityLabel={`View ${displayDoc.name} profile`} onPress={() => navigation.navigate('DoctorDetails', { doctor })} style={({ pressed }) => [styles.doctorMain, pressed && styles.pressed]}>
              {doctor.image ? (
                <Image source={{ uri: doctor.image }} style={styles.doctorImage} />
              ) : (
                <View style={styles.doctorImageFallback}>
                  <Feather name="user" size={22} color={Colors.primary} />
                </View>
              )}
              <View style={styles.doctorInfo}>
                <Text style={styles.doctorName}>{displayDoc.name}</Text>
                {displayDoc.specialization ? <Text style={styles.specialty}>{displayDoc.specialization}</Text> : null}
                {doctor.degree ? <Text style={styles.specialty}>{doctor.degree}</Text> : null}
                {doctor.rating > 0 || doctor.reviews > 0 || displayDoc.location ? (
                  <View style={styles.doctorMeta}>
                    {doctor.rating > 0 ? <Text style={styles.ratingLabel}>★ {doctor.rating.toFixed(1)}</Text> : null}
                    {doctor.reviews > 0 ? <Text style={styles.reviewLabel}>{t('reviewsCount', { count: doctor.reviews })}</Text> : null}
                    {displayDoc.location ? <Text style={styles.locationLabel}>{displayDoc.location}</Text> : null}
                  </View>
                ) : null}
                {doctor.fee > 0 ? <Text style={styles.doctorFee}>{t('consultationFeePrefix', { fee: doctor.fee })}</Text> : null}
              </View>
            </Pressable>
            <View style={styles.doctorQuickActions}><DoctorQuickActions doctor={doctor} /></View>
          </View>
        </View>
        );
      })}
    </PageShell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.lg,
  },
  hero: {
    backgroundColor: Colors.heroBg,
    borderRadius: 22,
    marginBottom: Spacing.lg,
    overflow: 'hidden',
    padding: Spacing.xl,
  },
  heroEyebrow: {
    color: '#cde4ff',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },
  heroTitle: {
    color: '#ffffff',
    fontSize: 33,
    fontWeight: '800',
    lineHeight: 38,
  },
  heroDescription: {
    color: '#eff6ff',
    fontSize: 14,
    lineHeight: 21,
    marginTop: Spacing.md,
  },
  heroFeatures: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginVertical: Spacing.lg,
  },
  heroFeature: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
  },
  searchCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 18,
    borderWidth: 1,
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  searchTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  suggestionsBox: {
    backgroundColor: Colors.background,
    borderColor: Colors.border,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  suggestionRow: {
    alignItems: 'center',
    borderBottomColor: Colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  suggestionIcon: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 8,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  suggestionInfo: {
    flex: 1,
  },
  suggestionTitle: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  suggestionSubtitle: {
    color: Colors.textSecondary,
    fontSize: 11,
  },
  noSuggestionText: {
    color: Colors.textSecondary,
    fontSize: 12,
    padding: Spacing.md,
    textAlign: 'center',
  },
  sectionDescription: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: Spacing.md,
    marginTop: -Spacing.sm,
  },
  services: {
    gap: Spacing.sm,
  },
  serviceCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 17,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    minHeight: 68,
    padding: Spacing.sm,
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 6,
    elevation: 1,
  },
  serviceIcon: {
    alignItems: 'center',
    borderRadius: 13,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  serviceTitle: {
    color: Colors.text,
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  doctorCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 15,
    borderWidth: 1,
    marginBottom: Spacing.sm,
    padding: Spacing.md,
  },
  doctorMainWrap: { position: 'relative' },
  doctorMain: { alignItems: 'center', flexDirection: 'row', gap: Spacing.md, paddingRight: 78 },
  doctorQuickActions: { position: 'absolute', right: 0, top: 0 },
  doctorImage: {
    backgroundColor: Colors.accentLight,
    borderColor: Colors.profileBorder,
    borderRadius: 27,
    borderWidth: 2,
    height: 54,
    width: 54,
  },
  doctorImageFallback: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: 27,
    height: 54,
    justifyContent: 'center',
    width: 54,
  },
  doctorInfo: {
    flex: 1,
    minWidth: 0,
  },
  doctorName: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  specialty: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  doctorMeta: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: 5,
  },
  ratingLabel: { color: Colors.star, fontSize: 11, fontWeight: '700' },
  reviewLabel: { color: Colors.textSecondary, fontSize: 11 },
  locationLabel: { color: Colors.textSecondary, fontSize: 11 },
  doctorFee: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 5,
  },
  pressed: {
    opacity: 0.82,
  },
  emergencyCard: { alignItems: 'center', backgroundColor: Colors.surface, borderColor: Colors.error, borderRadius: 16, borderWidth: 1, flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.md, padding: Spacing.md },
  emergencyIcon: { alignItems: 'center', backgroundColor: Colors.errorLight, borderRadius: 12, height: 42, justifyContent: 'center', width: 42 },
  emergencyCopy: { flex: 1 },
  emergencyTitle: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  emergencyText: { color: Colors.textSecondary, fontSize: 12, marginTop: 3 },
});
