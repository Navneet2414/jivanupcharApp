import { Feather } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Colors, Spacing } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { PageHeader, PageShell, PrimaryButton } from '../components/ui';
import { fetchDoctorDetails } from '../services/doctorService';
import { localizeCity, localizeDoctor, localizeExperience } from '../utils/hindiContent';

export default function DoctorDetailsScreen({ navigation, route }) {
  const { session } = useAuth();
  const { language, t } = useLanguage();
  const initialDoctor = route.params?.doctor;
  const doctorId = initialDoctor?._id || initialDoctor?.id;
  const [doctor, setDoctor] = useState(initialDoctor);
  const [loading, setLoading] = useState(Boolean(doctorId));
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    let active = true;
    if (!doctorId) {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setLoadError('');
    fetchDoctorDetails(doctorId)
      .then((details) => {
        if (active) {
          setDoctor((current) => ({ ...current, ...details }));
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(error.message);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [doctorId, reloadKey]);

  useEffect(() => {
    setImageFailed(false);
  }, [doctor?.image]);

  if (!doctor) {
    return (
      <PageShell>
        <PageHeader navigation={navigation} eyebrow="DOCTOR PROFILE" title="Doctor not found" />
        <Text style={styles.emptyText}>Return to the doctor list and choose a profile.</Text>
      </PageShell>
    );
  }

  const bookDoctor = () => {
    if (session?.role === 'user') {
      navigation.navigate('BookAppointment', { doctor });
    } else {
      navigation.navigate('Login', { role: 'user', doctor });
    }
  };

  const rating = Number(doctor.rating) || 0;
  const reviewCount = Number(doctor.reviews ?? doctor.reviewCount) || 0;
  const qualification = [doctor.degree, doctor.qualification, doctor.education]
    .find((value) => typeof value === 'string' && value.trim())?.trim();
  const doctorImage = doctor.image || doctor.profileImage;
  const rawExperience = typeof doctor.experience === 'number'
    ? `${doctor.experience}+ years`
    : doctor.experience;
  const displayDoctor = localizeDoctor(doctor, language);
  const experience = localizeExperience(rawExperience, language);
  const portfolioImages = doctor.portfolioImages || [];

  return (
    <PageShell>
      <PageHeader navigation={navigation} eyebrow="VERIFIED DOCTOR" title="Doctor profile" />

      {loadError ? (
        <View style={styles.loadErrorCard}>
          <Text style={styles.loadErrorText}>Could not load the complete doctor profile: {loadError}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setReloadKey((key) => key + 1)}
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}
      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={Colors.primary} />
          <Text style={styles.loadingText}>Loading doctor details…</Text>
        </View>
      ) : null}

      <View style={styles.profileCard}>
        <View style={styles.profileTop}>
          <View style={styles.avatar}>
            {doctorImage && !imageFailed ? (
              <Image
                source={{ uri: doctorImage }}
                style={styles.photo}
                onError={() => setImageFailed(true)}
              />
            ) : (
              <Feather name="user" size={32} color={Colors.primary} />
            )}
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.name}>{displayDoctor.name}</Text>
            {displayDoctor.specialization ? <Text style={styles.specialty}>{displayDoctor.specialization}</Text> : null}
            {qualification ? <Text style={styles.degree}>{qualification}</Text> : null}
          </View>
        </View>

        {rating > 0 || reviewCount > 0 ? (
          <View style={styles.ratingPanel}>
            <Feather name="star" size={18} color={Colors.star} />
            {rating > 0 ? <Text style={styles.rating}>{rating.toFixed(1)}<Text style={styles.ratingMax}> / 5</Text></Text> : null}
            {reviewCount > 0 ? <Text style={styles.reviewCount}>{reviewCount} patient {reviewCount === 1 ? 'review' : 'reviews'}</Text> : null}
          </View>
        ) : null}

        {doctor.location || doctor.city ? (
          <InfoRow icon="map-pin" label={language === 'hi' ? 'शहर' : 'City'} value={displayDoctor.location || localizeCity(doctor.city, language)} />
        ) : null}
        {doctor.hospital ? <InfoRow icon="home" label={language === 'hi' ? 'क्लिनिक' : 'Clinic'} value={doctor.hospital} /> : null}
        {experience ? <InfoRow icon="award" label={language === 'hi' ? 'अनुभव' : 'Experience'} value={experience} /> : null}
        {doctor.availableDays?.length ? (
          <InfoRow icon="calendar" label={language === 'hi' ? 'उपलब्ध दिन' : 'Available'} value={doctor.availableDays.join(', ')} />
        ) : null}
        {doctor.phone ? <InfoRow icon="phone" label={language === 'hi' ? 'फ़ोन' : 'Phone'} value={doctor.phone} /> : null}
        {doctor.fee > 0 ? <InfoRow icon="credit-card" label={t('consultationFee')} value={`₹${doctor.fee}`} /> : null}
      </View>

      {doctor.aboutDoctor?.trim() || doctor.about?.trim() || doctor.specialization || experience ? <View style={styles.detailCard}>
        <View style={styles.sectionHeading}><View style={styles.aboutIcon}><Feather name="user-check" size={17} color={Colors.primary} /></View><Text style={styles.reviewTitle}>About the doctor</Text></View>
        <Text style={styles.reviewBody}>{doctor.aboutDoctor?.trim() || doctor.about?.trim() || [doctor.specialization ? `Specializes in ${doctor.specialization}` : null, experience ? `${experience} of clinical experience` : null].filter(Boolean).join('. ') + '.'}</Text>
      </View> : null}

      {doctor.whyChooseDoctor?.length ? (
        <View style={styles.detailCard}>
          <Text style={styles.reviewTitle}>Why choose this doctor</Text>
          {doctor.whyChooseDoctor.map((reason, index) => (
            <View key={`${reason}-${index}`} style={styles.reasonRow}>
              <Feather name="check-circle" size={16} color={Colors.accent} />
              <Text style={styles.reviewBody}>{reason}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {portfolioImages.length ? (
        <View style={styles.detailCard}>
          <Text style={styles.reviewTitle}>Clinic photos</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.gallery}>
            {portfolioImages.map((uri, index) => (
              <Image
                key={`${uri}-${index}`}
                source={{ uri }}
                style={styles.galleryImage}
                accessibilityLabel={`Clinic photo ${index + 1}`}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}

      <PrimaryButton title="Book this doctor" icon="calendar" onPress={bookDoctor} />
    </PageShell>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Feather name={icon} size={16} color={Colors.primary} />
      </View>
      <View style={styles.infoText}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 20,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  profileTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.md,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.profileBorder,
    borderRadius: 40,
    borderWidth: 3,
    height: 80,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 80,
  },
  photo: {
    height: 74,
    width: 74,
  },
  profileInfo: {
    flex: 1,
  },
  name: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  specialty: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 3,
  },
  degree: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  ratingPanel: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: 13,
    flexDirection: 'row',
    gap: Spacing.sm,
    marginVertical: Spacing.lg,
    padding: Spacing.md,
  },
  rating: {
    color: Colors.star,
    fontSize: 16,
    fontWeight: '800',
  },
  ratingMax: { color: Colors.textLight, fontSize: 12, fontWeight: '600' },
  sectionHeading: { alignItems: 'center', flexDirection: 'row', gap: Spacing.sm },
  aboutIcon: { alignItems: 'center', backgroundColor: Colors.primaryLight, borderRadius: 10, height: 34, justifyContent: 'center', width: 34 },
  reviewCount: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  noRating: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  infoRow: {
    alignItems: 'center',
    borderTopColor: Colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  infoIcon: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: 10,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  infoText: {
    flex: 1,
  },
  infoLabel: {
    color: Colors.textLight,
    fontSize: 11,
  },
  infoValue: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  reviewCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginVertical: Spacing.lg,
    padding: Spacing.lg,
  },
  detailCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: Spacing.md,
    padding: Spacing.lg,
  },
  reasonRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  gallery: {
    marginTop: Spacing.md,
  },
  galleryImage: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 12,
    height: 130,
    marginRight: Spacing.sm,
    width: 180,
  },
  loadingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  loadErrorCard: {
    backgroundColor: '#fff2f0',
    borderColor: Colors.error,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: Spacing.md,
    padding: Spacing.md,
  },
  loadErrorText: {
    color: Colors.error,
    fontSize: 12,
  },
  retryButton: {
    alignSelf: 'flex-start',
    marginTop: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  retryText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  reviewHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  reviewTitle: {
    color: Colors.primaryDark,
    fontSize: 15,
    fontWeight: '700',
  },
  reviewBody: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: Spacing.sm,
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
});
