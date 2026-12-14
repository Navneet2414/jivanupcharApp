import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, Spacing } from '../constants/theme';
import { InfoCard, PageHeader, PageShell, SectionHeader } from '../components/ui';

const stats = [
  { value: '50,000+', label: 'Happy patients', icon: 'users' },
  { value: '500+', label: 'Expert doctors', icon: 'user-plus' },
  { value: '10+', label: 'Years of trust', icon: 'shield' },
  { value: '98%', label: 'Success rate', icon: 'heart' },
];

const values = [
  {
    title: 'Patient-centred care',
    description: 'Compassionate, personalized healthcare puts patients first.',
    icon: 'heart',
  },
  {
    title: 'Trust and safety',
    description: 'We respect your privacy and work to keep health information safe.',
    icon: 'shield',
  },
  {
    title: 'Here when you need us',
    description: 'Healthcare support should be accessible when it matters.',
    icon: 'clock',
  },
  {
    title: 'Service excellence',
    description: 'We continuously improve the care experience for every patient.',
    icon: 'award',
  },
];

const team = [
  { name: 'Dr. Sarah Johnson', role: 'Chief Medical Officer', detail: '20+ years in patient care and health technology.' },
  { name: 'Raj Patel', role: 'Founder', detail: 'Focused on making quality healthcare easier to access.' },
  { name: 'Dr. Michael Chen', role: 'Quality Assurance', detail: 'Dedicated to high standards of care and safety.' },
];

export default function AboutScreen({ navigation }) {
  return (
    <PageShell>
      <PageHeader
        navigation={navigation}
        eyebrow="About us"
        title="Healthcare with care"
        subtitle="Jivan Upchar brings patients and healthcare services closer through technology and compassion."
      />

      <View style={styles.stats}>
        {stats.map((stat) => (
          <InfoCard key={stat.label} style={styles.statCard}>
            <Feather name={stat.icon} size={19} color={Colors.primary} />
            <Text style={styles.statValue}>{stat.value}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </InfoCard>
        ))}
      </View>

      <SectionHeader title="Our mission" />
      <InfoCard>
        <Text style={styles.body}>
          Quality healthcare should be accessible, affordable, and convenient. Jivan Upchar helps
          bridge the gap between patients and healthcare providers.
        </Text>
        <Text style={[styles.body, styles.missionSecond]}>
          We aim to reduce barriers and wait times while making every care interaction more useful
          and personal.
        </Text>
      </InfoCard>

      <View style={styles.quote}>
        <Text style={styles.quoteEyebrow}>HEALTHCARE INNOVATION</Text>
        <Text style={styles.quoteText}>
          “Technology should enhance the human touch in healthcare, not replace it.”
        </Text>
      </View>

      <SectionHeader title="Our values" />
      {values.map((item) => (
        <InfoCard key={item.title} style={styles.valueCard}>
          <View style={styles.valueIcon}>
            <Feather name={item.icon} size={18} color={Colors.accent} />
          </View>
          <View style={styles.valueText}>
            <Text style={styles.valueTitle}>{item.title}</Text>
            <Text style={styles.body}>{item.description}</Text>
          </View>
        </InfoCard>
      ))}

      <SectionHeader title="Meet our team" />
      {team.map((member) => (
        <InfoCard key={member.name} style={styles.teamCard}>
          <View style={styles.teamAvatar}>
            <Feather name="user" size={22} color={Colors.primary} />
          </View>
          <View style={styles.valueText}>
            <Text style={styles.valueTitle}>{member.name}</Text>
            <Text style={styles.teamRole}>{member.role}</Text>
            <Text style={styles.body}>{member.detail}</Text>
          </View>
        </InfoCard>
      ))}

      <SectionHeader title="Get in touch" />
      <InfoCard style={styles.contactCard}>
        <ContactRow icon="phone" label="Call us" value="+91 98765 43210" />
        <ContactRow icon="mail" label="Email us" value="jivanupcharsupport@gmail.com" />
        <ContactRow icon="map-pin" label="Visit us" value="Mumbai · Delhi · Bangalore" />
      </InfoCard>
    </PageShell>
  );
}

function ContactRow({ icon, label, value }) {
  return (
    <View style={styles.contactRow}>
      <Feather name={icon} size={18} color={Colors.accent} />
      <View>
        <Text style={styles.contactLabel}>{label}</Text>
        <Text style={styles.body}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  statCard: {
    alignItems: 'center',
    flexGrow: 1,
    minWidth: '47%',
    padding: Spacing.md,
  },
  statValue: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: '800',
    marginTop: Spacing.sm,
  },
  statLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  body: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  missionSecond: {
    marginTop: Spacing.md,
  },
  quote: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    marginTop: Spacing.md,
    padding: Spacing.lg,
  },
  quoteEyebrow: {
    color: '#cde4ff',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  quoteText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 26,
    marginTop: Spacing.sm,
  },
  valueCard: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  valueIcon: {
    alignItems: 'center',
    backgroundColor: Colors.accentLight,
    borderRadius: 12,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  valueText: {
    flex: 1,
  },
  valueTitle: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  teamCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  teamAvatar: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: 24,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  teamRole: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  contactCard: {
    gap: Spacing.lg,
  },
  contactRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.md,
  },
  contactLabel: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
});
