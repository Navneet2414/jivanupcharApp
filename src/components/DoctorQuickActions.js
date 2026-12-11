import { Feather } from '@expo/vector-icons';
import { Alert, Linking, Pressable, Share, StyleSheet, View } from 'react-native';
import { Colors, Spacing } from '../constants/theme';

function doctorLocation(doctor) {
  const address = typeof doctor?.address === 'string'
    ? doctor.address
    : [doctor?.address?.street, doctor?.address?.city, doctor?.address?.state].filter(Boolean).join(', ');
  return [...new Set([
    doctor?.hospital || doctor?.clinic,
    doctor?.location || doctor?.city,
    address,
  ].filter(Boolean).map((part) => String(part).trim()).filter(Boolean))].join(', ');
}

export default function DoctorQuickActions({ doctor }) {
  const location = doctorLocation(doctor);

  const shareDoctor = async () => {
    const details = [
      doctor?.name,
      doctor?.specialization,
      doctor?.degree || doctor?.qualification,
      location ? `Location: ${location}` : null,
    ].filter(Boolean);
    try {
      await Share.share({ title: doctor?.name || 'Doctor profile', message: details.join('\n') });
    } catch (error) {
      Alert.alert('Could not share doctor profile', error.message);
    }
  };

  const openLocation = async () => {
    if (!location) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Could not open Google Maps', 'Try again when a maps app or browser is available.');
    }
  };

  return (
    <View style={styles.actions}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Share ${doctor?.name || 'doctor'} profile`} hitSlop={6} onPress={shareDoctor} style={({ pressed }) => [styles.action, styles.shareAction, pressed && styles.pressed]}>
        <Feather name="share-2" size={15} color={Colors.primary} />
      </Pressable>
      {location ? (
        <Pressable accessibilityRole="link" accessibilityLabel={`Show ${doctor?.name || 'doctor'} location in Google Maps`} hitSlop={6} onPress={openLocation} style={({ pressed }) => [styles.action, styles.mapAction, pressed && styles.pressed]}>
          <Feather name="map-pin" size={15} color={Colors.error} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { alignItems: 'center', flexDirection: 'row', gap: Spacing.xs },
  action: { alignItems: 'center', borderRadius: 11, borderWidth: 1, height: 34, justifyContent: 'center', width: 34 },
  shareAction: { backgroundColor: Colors.primaryLight, borderColor: Colors.border },
  mapAction: { backgroundColor: Colors.errorLight, borderColor: Colors.border },
  pressed: { opacity: 0.72 },
});
