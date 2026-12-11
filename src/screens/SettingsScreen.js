import { Feather } from '@expo/vector-icons';
import { Appearance, Pressable, StyleSheet, Text, View } from 'react-native';
import { useEffect, useState } from 'react';
import * as Updates from 'expo-updates';
import { DevSettings } from 'react-native';
import { PageHeader, PageShell, SectionHeader } from '../components/ui';
import { Colors, Spacing } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getAppearancePreference, saveAppearancePreference } from '../services/settingsService';

const appearanceOptions = [
  { key: 'light', title: 'Light', description: 'Use the light appearance' },
  { key: 'dark', title: 'Dark', description: 'Use the dark system appearance' },
  { key: 'system', title: 'Use device setting', description: 'Follow your phone’s appearance setting' },
];

export default function SettingsScreen({ navigation }) {
  const { session } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [selected, setSelected] = useState('system');

  const localizedAppearanceOptions = [
    { key: 'light', title: t('lightTitle'), description: t('lightDesc') },
    { key: 'dark', title: t('darkTitle'), description: t('darkDesc') },
    { key: 'system', title: t('systemTitle'), description: t('systemDesc') },
  ];

  const languageOptions = [
    { key: 'en', title: t('englishTitle'), description: t('englishDesc') },
    { key: 'hi', title: t('hindiTitle'), description: t('hindiDesc') },
  ];

  useEffect(() => {
    getAppearancePreference().then(setSelected).catch(() => {});
  }, []);

  const setAppearance = async (mode) => {
    setSelected(mode);
    Appearance.setColorScheme(mode === 'system' ? 'auto' : mode);
    try {
      await saveAppearancePreference(mode);
    } catch {
      // Keep the selected appearance for this session if secure storage is unavailable.
    }
    try {
      await Updates.reloadAsync();
    } catch {
      if (__DEV__) DevSettings.reload();
    }
  };

  return (
    <PageShell>
      <PageHeader navigation={navigation} eyebrow={t('preferencesEyebrow')} title={t('settingsTitle')} subtitle={t('settingsSubtitle')} />

      <SectionHeader title={t('languageSection')} />
      <View style={styles.options}>
        {languageOptions.map((option) => {
          const isSelected = language === option.key;
          return (
            <Pressable
              key={option.key}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              onPress={() => setLanguage(option.key)}
              style={({ pressed }) => [styles.option, isSelected && styles.selectedOption, pressed && styles.pressed]}
            >
              <View style={styles.optionText}>
                <Text style={styles.title}>{option.title}</Text>
                <Text style={styles.description}>{option.description}</Text>
              </View>
              <Feather
                name={isSelected ? 'check-circle' : 'circle'}
                size={21}
                color={isSelected ? Colors.primary : Colors.textLight}
              />
            </Pressable>
          );
        })}
      </View>

      <SectionHeader title={t('appearanceSection')} />
      <View style={styles.options}>
        {localizedAppearanceOptions.map((option) => {
          const isSelected = selected === option.key;
          return (
            <Pressable
              key={option.key}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              onPress={() => setAppearance(option.key)}
              style={({ pressed }) => [styles.option, isSelected && styles.selectedOption, pressed && styles.pressed]}
            >
              <View style={styles.optionText}>
                <Text style={styles.title}>{option.title}</Text>
                <Text style={styles.description}>{option.description}</Text>
              </View>
              <Feather
                name={isSelected ? 'check-circle' : 'circle'}
                size={21}
                color={isSelected ? Colors.primary : Colors.textLight}
              />
            </Pressable>
          );
        })}
      </View>
      <SectionHeader title={t('securitySection')} />
      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.navigate('ForgotPassword', {
          role: session?.role || 'user',
          email: session?.user?.email || '',
        })}
        style={({ pressed }) => [styles.option, pressed && styles.pressed]}
      >
        <View style={styles.optionText}>
          <Text style={styles.title}>{t('resetPasswordTitle')}</Text>
          <Text style={styles.description}>{t('resetPasswordDesc')}</Text>
        </View>
        <Feather name="chevron-right" size={20} color={Colors.primary} />
      </Pressable>

      <View style={styles.note}>
        <Feather name="info" size={17} color={Colors.primary} />
        <Text style={styles.noteText}>{t('settingsNote')}</Text>
      </View>
    </PageShell>
  );
}

const styles = StyleSheet.create({
  options: { gap: Spacing.sm },
  option: { alignItems: 'center', backgroundColor: Colors.surface, borderColor: Colors.border, borderRadius: 16, borderWidth: 1, flexDirection: 'row', gap: Spacing.md, minHeight: 76, padding: Spacing.lg },
  selectedOption: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  optionText: { flex: 1 },
  title: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  description: { color: Colors.textSecondary, fontSize: 12, lineHeight: 17, marginTop: 4 },
  note: { alignItems: 'flex-start', backgroundColor: Colors.primaryLight, borderRadius: 14, flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.lg, padding: Spacing.md },
  noteText: { color: Colors.textSecondary, flex: 1, fontSize: 12, lineHeight: 18 },
  pressed: { opacity: 0.78 },
});
