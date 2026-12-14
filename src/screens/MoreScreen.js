import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Image, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Spacing } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { localizePersonName } from '../utils/hindiContent';
import { PageHeader, PageShell, SectionHeader } from '../components/ui';
import { resolveApiAsset } from '../services/apiClient';

const accountLinks = [
  { title: 'My profile', description: 'View your personal and account details', icon: 'user', route: 'MyProfile' },
  { title: 'My bookings', description: 'All doctor visits, lab tests, orders, and invoices', icon: 'clipboard', route: 'MyBookings' },
  { title: 'Dashboard', description: 'Your health activity and quick actions', icon: 'grid', route: 'Dashboard' },
  { title: 'Settings', description: 'Appearance and app preferences', icon: 'settings', route: 'Settings' },
];
const supportLinks = [
  { title: 'Help center', description: 'Get help with appointments, orders, and your account', icon: 'help-circle', route: 'HelpCenter' },
  { title: 'Emergency care', description: 'Call 108 ambulance or find nearby hospitals', icon: 'phone-call', route: 'EmergencyCare' },
];
const infoLinks = [
  { title: 'Health articles', description: 'Read health and wellness guidance', icon: 'book-open', route: 'HealthArticles' },
  { title: 'About Jivan Upchar', description: 'Our mission, values, and team', icon: 'heart', route: 'About' },
];

const iconTones = {
  user: [Colors.primary, Colors.primaryLight],
  clipboard: [Colors.accent, Colors.accentLight],
  grid: [Colors.primary, Colors.primaryLight],
  settings: [Colors.textSecondary, Colors.background],
  'help-circle': [Colors.primary, Colors.primaryLight],
  'phone-call': [Colors.error, Colors.accentLight],
  'book-open': [Colors.warning, Colors.starLight],
  heart: [Colors.error, Colors.accentLight],
  'user-plus': [Colors.accent, Colors.accentLight],
};

export default function MoreScreen({ navigation }) {
  const { session, signOut, restoreError } = useAuth();
  const { language, t } = useLanguage();
  const [ratingBusy, setRatingBusy] = useState(false);
  const [profileImageFailed, setProfileImageFailed] = useState(false);

  const localizedAccountLinks = [
    { title: t('myProfileTitle'), description: t('myProfileDesc'), icon: 'user', route: 'MyProfile' },
    { title: t('myBookingsTitle'), description: t('myBookingsDesc'), icon: 'clipboard', route: 'MyBookings' },
    { title: t('dashboardTitle'), description: t('dashboardDesc'), icon: 'grid', route: 'Dashboard' },
    { title: t('settingsTitle'), description: t('settingsDesc'), icon: 'settings', route: 'Settings' },
  ];
  const localizedSupportLinks = [
    { title: language === 'hi' ? 'AI स्वास्थ्य सहायक' : 'AI Health Assistant', description: language === 'hi' ? 'लक्षण, दिनचर्या और स्वास्थ्य से जुड़े सवाल पूछें' : 'Ask about symptoms, routines, and wellness', icon: 'message-circle', route: 'HealthAssistant' },
    { title: t('helpCenterTitle'), description: t('helpCenterDesc'), icon: 'help-circle', route: 'HelpCenter' },
    { title: t('emergencyCareLinkTitle'), description: t('emergencyCareLinkDesc'), icon: 'phone-call', route: 'EmergencyCare' },
  ];
  const localizedInfoLinks = [
    { title: t('healthArticlesTitle'), description: t('healthArticlesDesc'), icon: 'book-open', route: 'HealthArticles' },
    { title: t('aboutTitle'), description: t('aboutDesc'), icon: 'heart', route: 'About' },
  ];

  const handleSignOut = async () => {
    try {
      await signOut();
      Alert.alert('Signed out', 'You have been signed out of your account.');
    } catch (error) {
      Alert.alert('Could not sign out', error.message);
    }
  };

  const openRatingPage = async () => {
    if (ratingBusy) return;
    setRatingBusy(true);
    try {
      const url = Platform.OS === 'ios'
        ? 'https://apps.apple.com/search?term=Jivan%20Upchar'
        : Platform.OS === 'android'
          ? 'market://details?id=com.healthbooster.app'
          : 'https://play.google.com/store/apps/details?id=com.healthbooster.app';
      await Linking.openURL(url);
    } catch (error) {
      Alert.alert('Could not open app store', 'Please try again later.');
    } finally {
      setRatingBusy(false);
    }
  };

  const renderLink = (item) => (
    <Pressable
      key={item.route}
      accessibilityRole="button"
      onPress={() => navigation.navigate(item.route)}
      style={({ pressed }) => [styles.linkCard, pressed && styles.pressed]}
    >
      <View style={[styles.iconWrap, { backgroundColor: iconTones[item.icon]?.[1] || Colors.primaryLight }]}>
        <Feather name={item.icon} size={20} color={iconTones[item.icon]?.[0] || Colors.primary} />
      </View>
      <View style={styles.linkText}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.description}>{item.description}</Text>
      </View>
      <Feather name="chevron-right" size={19} color={Colors.textLight} />
    </Pressable>
  );

  return (
    <PageShell showAppHeader>
      <PageHeader
        eyebrow={t('brandName')}
        title={t('moreTitle')}
        subtitle={t('moreSubtitle')}
      />
      {restoreError ? <Text style={styles.errorText}>{restoreError}</Text> : null}
      {session ? (
        <View style={styles.accountCard}>
          <Pressable accessibilityRole="button" accessibilityLabel="Edit profile" onPress={() => navigation.navigate('MyProfile')} style={({ pressed }) => [styles.profileOpen, pressed && styles.pressed]}>
            <View style={styles.profileIcon}>
              {session.user.profileImage && !profileImageFailed ? (
                <Image source={{ uri: resolveApiAsset(session.user.profileImage) }} style={styles.profileImage} onError={() => setProfileImageFailed(true)} />
              ) : <Feather name="user" size={22} color={Colors.primary} />}
            </View>
            <View style={styles.accountInfo}>
              <Text numberOfLines={1} style={styles.accountName}>
                {session.user.name ? localizePersonName(session.user.name, language) : session.user.email}
              </Text>
              <Text style={styles.accountRole}>{t('accountLabel', { role: session.role })}</Text>
            </View>
            <Feather name="edit-2" size={16} color={Colors.primary} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign out"
            hitSlop={10}
            onPress={handleSignOut}
            style={styles.signOutButton}
          >
            <Feather name="log-out" size={18} color={Colors.error} />
          </Pressable>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('Login')}
          style={({ pressed }) => [styles.guestCard, pressed && styles.pressed]}
        >
          <View style={styles.iconWrap}><Feather name="log-in" size={20} color={Colors.primary} /></View>
          <View style={styles.linkText}>
            <Text style={styles.title}>{t('signInOrCreate')}</Text>
            <Text style={styles.description}>{t('signInSubtitle')}</Text>
          </View>
          <Feather name="chevron-right" size={19} color={Colors.textLight} />
        </Pressable>
      )}

      <SectionHeader title={t('accountSection')} />
      {localizedAccountLinks
        .filter((item) => (item.route !== 'MyProfile' || !session) && (session || !['MyProfile', 'MyBookings'].includes(item.route)) && (session?.role === 'user' || item.route !== 'Dashboard') && (session?.role === 'user' || item.route !== 'MyBookings'))
        .map(renderLink)}
      {!session ? renderLink({
        title: t('signInOrCreate'),
        description: t('signInSubtitle'),
        icon: 'user-plus',
        route: 'SignUp',
      }) : null}

      <SectionHeader title={t('supportSection')} />
      {localizedSupportLinks.map(renderLink)}
      <Pressable
        accessibilityRole="button"
        onPress={openRatingPage}
        style={({ pressed }) => [styles.linkCard, pressed && styles.pressed]}
      >
        <View style={styles.ratingIcon}>
          <Feather name="star" size={20} color={Colors.star} />
        </View>
        <View style={styles.linkText}>
          <Text style={styles.title}>{ratingBusy ? 'Opening app store…' : 'Rate the app'}</Text>
          <Text style={styles.description}>Share your feedback in the app store</Text>
        </View>
        <Feather name="external-link" size={17} color={Colors.textLight} />
      </Pressable>

      <SectionHeader title={t('informationSection')} />
      {localizedInfoLinks.map(renderLink)}
      <View style={styles.brandCard}>
        <Text style={styles.brand}>Jivan Upchar</Text>
        <Text style={styles.tagline}>Simple steps to a healthier life.</Text>
      </View>
    </PageShell>
  );
}

const styles = StyleSheet.create({
  linkCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
    minHeight: 68,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  guestCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    minHeight: 68,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  iconWrap: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: 12,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  ratingIcon: {
    alignItems: 'center',
    backgroundColor: Colors.starLight,
    borderRadius: 12,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  linkText: { flex: 1 },
  title: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  description: { color: Colors.textSecondary, fontSize: 11, lineHeight: 15, marginTop: 3 },
  brandCard: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: 18,
    marginTop: Spacing.lg,
    padding: Spacing.xl,
  },
  brand: { color: Colors.primary, fontSize: 19, fontWeight: '700' },
  tagline: { color: Colors.textSecondary, fontSize: 12, marginTop: Spacing.xs },
  accountCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
    padding: Spacing.md,
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 1,
  },
  profileIcon: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.profileBorder,
    borderWidth: 2,
    borderRadius: 24,
    height: 48,
    justifyContent: 'center',
    width: 48,
    overflow: 'hidden',
  },
  profileImage: { height: 44, width: 44 },
  accountInfo: { flex: 1 },
  profileOpen: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: Spacing.md },
  accountName: { color: Colors.primaryDark, fontSize: 16, fontWeight: '700' },
  accountRole: { color: Colors.textSecondary, fontSize: 12, marginTop: 4, textTransform: 'capitalize' },
  signOutButton: {
    alignItems: 'center',
    backgroundColor: Colors.accentLight,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 13,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  errorText: { color: Colors.error, fontSize: 12, marginBottom: Spacing.md },
  pressed: { opacity: 0.75 },
});
