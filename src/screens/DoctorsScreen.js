import { Feather } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Colors, Spacing } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import IndiaCityPicker from '../components/IndiaCityPicker';
import DoctorQuickActions from '../components/DoctorQuickActions';
import {
  PageHeader,
  PageShell,
  PrimaryButton,
  SearchField,
  SectionHeader,
} from '../components/ui';
import { fetchPublicDoctors } from '../services/doctorService';
import { localizeDoctor, localizeSpecialization } from '../utils/hindiContent';
import { matchesSearch } from '../utils/search';

export default function DoctorsScreen({ navigation, route }) {
  const { session } = useAuth();
  const { language, t } = useLanguage();
  const [doctors, setDoctors] = useState([]);
  const [query, setQuery] = useState(route.params?.query ?? '');
  const [specialty, setSpecialty] = useState('All');
  const [location, setLocation] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadDoctors = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const availableDoctors = await fetchPublicDoctors();
      setDoctors(availableDoctors);
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDoctors();
  }, [loadDoctors]);

  useEffect(() => {
    if (route.params?.query !== undefined) {
      setQuery(route.params.query);
    }
  }, [route.params?.query]);

  const specialties = useMemo(
    () => ['All', ...new Set(doctors.map((doctor) => doctor.specialization).filter(Boolean))],
    [doctors],
  );

  const visibleDoctors = useMemo(() => {
    return doctors.filter((doctor) => {
      const matchesQuery = matchesSearch(query,
        doctor.name,
        doctor.specialization,
        doctor.hospital,
        doctor.clinic,
        doctor.degree,
        doctor.location,
        doctor.address?.city,
        doctor.address?.state,
        doctor.address?.area,
        doctor.experience,
        doctor.about,
        doctor.bio,
        doctor.services,
        doctor.conditions,
        doctor.languages,
      );
      const matchesSpecialty = specialty === 'All' || doctor.specialization === specialty;
      const matchesLocation =
        !location || doctor.location.trim().toLowerCase() === location.trim().toLowerCase();
      return matchesQuery && matchesSpecialty && matchesLocation;
    });
  }, [doctors, location, query, specialty]);

  const openDoctor = (doctor) => navigation.navigate('DoctorDetails', { doctor });
  const bookDoctor = (doctor) => {
    if (session?.role === 'user') {
      navigation.navigate('BookAppointment', { doctor });
    } else {
      navigation.navigate('Login', { role: 'user', doctor });
    }
  };

  return (
    <PageShell showAppHeader>
      <PageHeader
        eyebrow={t('brandName')}
        title={t('findBestDoctors')}
        subtitle={t('doctorsSubtitle')}
      />
      <SearchField
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={Keyboard.dismiss}
        placeholder={t('searchDoctorsOrConditions')}
      />

      <SectionHeader title={t('specializationLabel')} />
      <View style={styles.filterRow}>
        {specialties.map((item) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: specialty === item }}
            key={item}
            onPress={() => setSpecialty(item)}
            style={[styles.filterChip, specialty === item && styles.selectedFilterChip]}
          >
            <Text style={[styles.filterText, specialty === item && styles.selectedFilterText]}>
              {item === 'All' ? t('all') : localizeSpecialization(item, language)}
            </Text>
          </Pressable>
        ))}
      </View>

      <SectionHeader title={t('cityInIndia')} />
      <IndiaCityPicker
        allLabel={t('allCities')}
        onChange={setLocation}
        placeholder={t('searchAllIndianCities')}
        value={location}
      />

      <SectionHeader title={t('availableDoctors')} action={t('foundCount', { count: visibleDoctors.length })} />
      {loading ? (
        <View style={styles.stateCard}>
          <ActivityIndicator color={Colors.primary} />
          <Text style={styles.stateText}>{t('loadingDoctors')}</Text>
        </View>
      ) : loadError ? (
        <View style={styles.stateCard}>
          <Feather name="wifi-off" size={24} color={Colors.error} />
          <Text style={styles.stateTitle}>{t('couldNotLoadDoctors')}</Text>
          <Text style={styles.stateText}>{loadError}</Text>
          <PrimaryButton title={t('tryAgain')} compact onPress={loadDoctors} />
        </View>
      ) : visibleDoctors.length === 0 ? (
        <View style={styles.stateCard}>
          <Feather name="search" size={24} color={Colors.textLight} />
          <Text style={styles.stateTitle}>{t('noDoctorsFound')}</Text>
          <Text style={styles.stateText}>{t('noDoctorsFoundHint')}</Text>
        </View>
      ) : (
        visibleDoctors.map((doctor) => {
          const displayDoc = localizeDoctor(doctor, language);
          return (
          <View key={doctor.id} style={styles.doctorCard}>
            <View style={styles.doctorTop}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`View ${displayDoc.name}'s profile`}
              onPress={() => openDoctor(doctor)}
              style={({ pressed }) => [styles.profileRow, pressed && styles.pressed]}
            >
              <View style={styles.avatar}>
                {doctor.image ? (
                  <Image source={{ uri: doctor.image }} style={styles.photo} />
                ) : (
                  <Text style={styles.initials}>
                    {doctor.name
                      .replace(/^Dr\.?\s*/i, '')
                      .split(' ')
                      .map((part) => part[0])
                      .join('')}
                  </Text>
                )}
              </View>
              <View style={styles.details}>
                <Text style={styles.name}>{displayDoc.name}</Text>
                {displayDoc.specialization ? <Text style={styles.specialtyText}>{displayDoc.specialization}</Text> : null}
                {doctor.degree?.trim() ? <Text style={styles.degree}>{doctor.degree.trim()}</Text> : null}
                {doctor.rating > 0 || doctor.reviews > 0 || displayDoc.experience ? (
                  <View style={styles.ratingRow}>
                    {doctor.rating > 0 ? <Text style={styles.rating}>★ {doctor.rating.toFixed(1)}</Text> : null}
                    {doctor.reviews > 0 ? <Text style={styles.reviewCount}>{t('reviewsCount', { count: doctor.reviews })}</Text> : null}
                    {displayDoc.experience ? (
                      <Text style={styles.experience}>{doctor.rating > 0 || doctor.reviews > 0 ? ' · ' : ''}{displayDoc.experience}</Text>
                    ) : null}
                  </View>
                ) : null}
                {doctor.hospital || displayDoc.location ? (
                  <View style={styles.hospitalRow}>
                    <Feather name="map-pin" size={12} color={Colors.accent} />
                    <Text style={styles.hospital}>
                      {[doctor.hospital, displayDoc.location].filter(Boolean).join(' · ')}
                    </Text>
                  </View>
                ) : null}
              </View>
            </Pressable>
            <View style={styles.quickActions}><DoctorQuickActions doctor={doctor} /></View>
            </View>

            <View style={styles.cardFooter}>
              <View style={styles.feeBlock}>
                {doctor.fee > 0 ? (
                  <>
                    <Text style={styles.fee}>₹{doctor.fee}</Text>
                    <Text style={styles.availability}>{t('consultationFee')}</Text>
                  </>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Book ${displayDoc.name}`}
                onPress={() => bookDoctor(doctor)}
                style={({ pressed }) => [styles.bookButton, pressed && styles.pressed]}
              >
                <Text style={styles.bookButtonText}>{t('bookNow')}</Text>
              </Pressable>
            </View>
          </View>
          );
        })
      )}
    </PageShell>
  );
}

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  filterChip: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  selectedFilterChip: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  filterText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  selectedFilterText: {
    color: Colors.primaryDark,
  },
  doctorCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: Spacing.md,
    padding: Spacing.md,
  },
  profileRow: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingRight: 76,
  },
  doctorTop: { position: 'relative' },
  quickActions: { position: 'absolute', right: 0, top: 0 },
  avatar: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.profileBorder,
    borderRadius: 27,
    borderWidth: 2,
    height: 54,
    justifyContent: 'center',
    marginRight: Spacing.md,
    overflow: 'hidden',
    width: 54,
  },
  initials: {
    color: Colors.primaryDark,
    fontSize: 13,
    fontWeight: '700',
  },
  photo: {
    height: 48,
    width: 48,
  },
  details: {
    flex: 1,
  },
  name: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  specialtyText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  degree: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  ratingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  rating: {
    color: Colors.star,
    fontSize: 12,
    fontWeight: '700',
  },
  reviewCount: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginLeft: 4,
  },
  noRating: {
    color: Colors.textLight,
    fontSize: 11,
  },
  experience: {
    color: Colors.textSecondary,
    fontSize: 11,
  },
  hospital: {
    color: Colors.textSecondary,
    flex: 1,
    fontSize: 11,
  },
  hospitalRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    marginTop: 5,
  },
  cardFooter: {
    alignItems: 'center',
    borderTopColor: Colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    justifyContent: 'space-between',
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
  },
  feeBlock: {
    flex: 1,
  },
  bookButton: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 10,
    elevation: 1,
    height: 38,
    justifyContent: 'center',
    minWidth: 112,
    paddingHorizontal: 18,
  },
  bookButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  fee: {
    color: Colors.accent,
    fontSize: 17,
    fontWeight: '700',
  },
  availability: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  stateCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: Spacing.sm,
    padding: Spacing.xxl,
  },
  stateTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateText: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
});
