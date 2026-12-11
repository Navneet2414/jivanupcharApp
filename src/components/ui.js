import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export function PageShell({ children, contentStyle, showAppHeader = false, footer, scrollRef }) {
  const navigation = useNavigation();
  const { session } = useAuth();
  const { language, toggleLanguage, t } = useLanguage();
  const colorScheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const isTabScreen = navigation.getState()?.type === 'tab';

  const roleKey = session?.role
    ? `role${session.role.charAt(0).toUpperCase()}${session.role.slice(1)}`
    : '';
  const localizedRole = roleKey ? t(roleKey) : session?.role;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      {showAppHeader ? <View style={styles.appHeader}>
        <Image
          source={require('../../assets/logo.png')}
          style={styles.appLogo}
          resizeMode="contain"
        />
        <View style={styles.appBrand}>
          <Text style={styles.appBrandName}>{t('brandName')}</Text>
          <Text style={styles.appTagline}>
            {session ? t('signedInAs', { role: localizedRole }) : t('tagline')}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={language === 'hi' ? 'Switch to English' : 'हिन्दी में बदलें'}
          onPress={toggleLanguage}
          style={({ pressed }) => [styles.langButton, pressed && styles.pressed]}
        >
          <Text style={styles.langButtonText}>{language === 'hi' ? 'EN' : 'हिं'}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open notifications and booking updates"
          onPress={() => navigation.navigate('Notifications')}
          style={({ pressed }) => [styles.notificationButton, pressed && styles.pressed]}
        >
          <Feather name="bell" size={19} color={Colors.warning} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={session ? 'Open account and support' : 'Open login'}
          onPress={() => session
            ? navigation.navigate('MainTabs', { screen: 'More' })
            : navigation.navigate('Login')}
          style={({ pressed }) => [styles.accountButton, pressed && styles.pressed]}
        >
          <Feather name="user" size={19} color={Colors.primary} />
        </Pressable>
      </View> : null}
      <KeyboardAvoidingView
        style={styles.keyboardWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          ref={scrollRef}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingBottom: footer ? Spacing.md : Math.max(56, insets.bottom + 32) }, contentStyle]}
        >
          {children}
        </ScrollView>
        {footer ? <View style={[styles.stickyFooter, { paddingBottom: isTabScreen ? Spacing.sm : Math.max(insets.bottom, Spacing.sm) }]}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function PageHeader({ title, subtitle, eyebrow, navigation: screenNavigation }) {
  const currentNavigation = useNavigation();
  const navigation = screenNavigation || currentNavigation;
  const isTabScreen = navigation?.getState?.()?.type === 'tab';

  return (
    <View style={styles.pageHeader}>
      <View style={styles.headerTopRow}>
        {!isTabScreen && navigation?.canGoBack() ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={6}
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        >
          <Feather name="arrow-left" size={19} color={Colors.primaryDark} />
        </Pressable>
        ) : null}
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      </View>
      <Text style={styles.pageTitle}>{title}</Text>
      {subtitle ? <Text style={styles.pageSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function SectionHeader({ title, action, onAction }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${action} for ${title}`}
          hitSlop={8}
          onPress={onAction}
          style={styles.sectionAction}
        >
          <Text style={styles.actionText}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function SearchField({ value, onChangeText, placeholder, onSubmitEditing, accessibilityLabel }) {
  return (
    <View style={styles.searchField}>
      <Feather name="search" size={18} color={Colors.textLight} />
      <TextInput
        accessibilityLabel={accessibilityLabel || placeholder}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder={placeholder}
        placeholderTextColor={Colors.textLight}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmitEditing}
        style={styles.searchInput}
        returnKeyType="search"
      />
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={8}
          onPress={() => onChangeText('')}
          style={styles.clearSearchButton}
        >
          <Feather name="x-circle" size={18} color={Colors.textLight} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function PrimaryButton({ title, onPress, icon, compact = false, disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        compact && styles.compactButton,
        pressed && styles.pressed,
        disabled && styles.disabledButton,
      ]}
    >
      {icon ? <Feather name={icon} size={16} color="#ffffff" /> : null}
      <Text style={styles.primaryButtonText}>{title}</Text>
    </Pressable>
  );
}

export function OutlineButton({ title, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.outlineButton, pressed && styles.pressed]}
    >
      <Text style={styles.outlineButtonText}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.selectedChip]}
    >
      <Text style={[styles.chipText, selected && styles.selectedChipText]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function InfoCard({ children, style }) {
  return <View style={[styles.infoCard, style]}>{children}</View>;
}

export const commonTextStyles = StyleSheet.create({
  title: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  body: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
  },
  muted: {
    color: Colors.textLight,
    fontSize: 12,
  },
});

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardWrap: {
    flex: 1,
  },
  appHeader: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderBottomColor: Colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    minHeight: 68,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  appLogo: {
    backgroundColor: 'transparent',
    height: 50,
    marginRight: Spacing.sm,
    width: 50,
  },
  appBrand: {
    flex: 1,
  },
  appBrandName: {
    color: Colors.primaryDark,
    fontSize: 18,
    fontWeight: '700',
  },
  appTagline: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  accountButton: {
    alignItems: 'center',
    backgroundColor: Colors.accentLight,
    borderRadius: 15,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  notificationButton: {
    alignItems: 'center',
    backgroundColor: Colors.starLight,
    borderColor: Colors.border,
    borderRadius: 14,
    borderWidth: 1,
    height: 42,
    justifyContent: 'center',
    marginRight: Spacing.sm,
    width: 42,
  },
  langButton: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
    borderRadius: 12,
    borderWidth: 1,
    height: 40,
    justifyContent: 'center',
    marginRight: Spacing.sm,
    minWidth: 42,
    paddingHorizontal: 8,
  },
  langButtonText: {
    color: Colors.primaryDark,
    fontSize: 12,
    fontWeight: '800',
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: 36,
  },
  stickyFooter: {
    backgroundColor: Colors.surface,
    borderTopColor: Colors.border,
    borderTopWidth: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.06,
    shadowRadius: 7,
    elevation: 10,
  },
  pageHeader: {
    marginBottom: Spacing.lg,
  },
  headerTopRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: 2,
    minHeight: 38,
  },
  backButton: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.borderStrong,
    borderRadius: 14,
    borderWidth: 1,
    height: 38,
    justifyContent: 'center',
    width: 38,
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 1,
  },
  eyebrow: {
    color: Colors.accent,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: Spacing.xs,
    textTransform: 'uppercase',
  },
  pageTitle: {
    color: Colors.text,
    fontSize: 29,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    color: Colors.textSecondary,
    fontSize: 15,
    lineHeight: 23,
    marginTop: Spacing.sm,
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
    marginTop: Spacing.xl,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 19,
    fontWeight: '700',
  },
  sectionAction: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
    paddingLeft: Spacing.sm,
  },
  actionText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  searchField: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 54,
    paddingHorizontal: Spacing.md,
  },
  searchInput: {
    color: Colors.text,
    flex: 1,
    fontSize: 14,
    marginLeft: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  clearSearchButton: {
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: Spacing.xs,
    padding: Spacing.xs,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 14,
    flexDirection: 'row',
    gap: Spacing.sm,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: Spacing.lg,
  },
  compactButton: {
    minHeight: 44,
    paddingHorizontal: Spacing.md,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'center',
  },
  disabledButton: {
    opacity: 0.55,
  },
  outlineButton: {
    alignItems: 'center',
    borderColor: Colors.primary,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 42,
    paddingHorizontal: Spacing.md,
  },
  outlineButtonText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.78,
  },
  chip: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  selectedChip: {
    backgroundColor: Colors.accentLight,
    borderColor: Colors.accent,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  selectedChipText: {
    color: Colors.accent,
  },
  infoCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 18,
    borderWidth: 1,
    padding: Spacing.lg,
    shadowColor: '#183b32',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.045,
    shadowRadius: 9,
    elevation: 1,
  },
});
