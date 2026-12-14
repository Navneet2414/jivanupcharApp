import { Feather } from '@expo/vector-icons';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { PageHeader, PageShell, PrimaryButton } from '../components/ui';
import { Colors, Spacing } from '../constants/theme';

export default function HelpCenterScreen({ navigation }) {
  const contactSupport = async () => {
    try {
      await Linking.openURL('mailto:jivanupcharsupport@gmail.com?subject=Jivan%20Upchar%20support');
    } catch {
      Alert.alert('Email unavailable', 'Please email jivanupcharsupport@gmail.com for help.');
    }
  };

  return (
    <PageShell>
      <PageHeader navigation={navigation} eyebrow="SUPPORT" title="Help center" subtitle="We can help you with appointments, test bookings, and medicine orders." />
      <Pressable accessibilityRole="button" onPress={contactSupport} style={({ pressed }) => [styles.contactCard, pressed && styles.pressed]}>
        <View style={styles.icon}><Feather name="mail" size={21} color={Colors.primary} /></View>
        <View style={styles.copy}>
          <Text style={styles.title}>Email our support team</Text>
          <Text style={styles.body}>jivanupcharsupport@gmail.com</Text>
        </View>
        <Feather name="chevron-right" size={19} color={Colors.textLight} />
      </Pressable>
      <View style={styles.tip}>
        <Text style={styles.tipTitle}>Need urgent medical help?</Text>
        <Text style={styles.body}>For an emergency in India, call 112. You can also find nearby hospitals.</Text>
        <PrimaryButton title="Open emergency care" icon="phone-call" onPress={() => navigation.navigate('EmergencyCare')} />
      </View>
    </PageShell>
  );
}

const styles = StyleSheet.create({
  contactCard: { alignItems: 'center', backgroundColor: Colors.surface, borderColor: Colors.border, borderRadius: 17, borderWidth: 1, flexDirection: 'row', gap: Spacing.md, minHeight: 78, padding: Spacing.md },
  icon: { alignItems: 'center', backgroundColor: Colors.primaryLight, borderRadius: 14, height: 46, justifyContent: 'center', width: 46 },
  copy: { flex: 1 },
  title: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  body: { color: Colors.textSecondary, fontSize: 13, lineHeight: 20, marginTop: 5 },
  tip: { backgroundColor: Colors.surface, borderColor: Colors.border, borderRadius: 18, borderWidth: 1, gap: Spacing.md, marginTop: Spacing.lg, padding: Spacing.lg },
  tipTitle: { color: Colors.text, fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.78 },
});
