import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Spacing } from '../constants/theme';
import { useLanguage } from '../context/LanguageContext';
import { PageHeader, PageShell, PrimaryButton } from '../components/ui';

export default function EmergencyCareScreen({ navigation }) {
  const { t } = useLanguage();
  const [findingLocation, setFindingLocation] = useState(false);

  const callHealthNumber = (number, label) => {
    Alert.alert(
      `Call ${number}?`,
      `This will call ${label} (${number}).`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: `Call ${number}`,
          style: 'destructive',
          onPress: async () => {
            try {
              const supported = await Linking.canOpenURL(`tel:${number}`);
              if (!supported) throw new Error('Calling is not available on this device.');
              await Linking.openURL(`tel:${number}`);
            } catch (error) {
              Alert.alert('Could not start call', error.message);
            }
          },
        },
      ],
    );
  };

  const openNearbyHospitals = async () => {
    setFindingLocation(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        throw new Error('Allow location access to search for nearby hospitals.');
      }
      const position = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = position.coords;
      const url = `https://www.google.com/maps/search/?api=1&query=hospitals&center=${latitude},${longitude}`;
      await Linking.openURL(url);
    } catch (error) {
      Alert.alert('Could not find nearby care', error.message);
    } finally {
      setFindingLocation(false);
    }
  };

  return (
    <PageShell>
      <PageHeader
        navigation={navigation}
        eyebrow={t('urgentHelpEyebrow')}
        title={t('emergencyCareTitle')}
        subtitle={t('emergencyCareSubtitle')}
      />
      <View style={styles.emergencyCard}>
        <View style={styles.emergencyIcon}>
          <Feather name="phone-call" size={27} color={Colors.error} />
        </View>
        <Text style={styles.cardTitle}>{t('medicalAmbulanceTitle')}</Text>
        <Text style={styles.body}>
          {t('medicalAmbulanceBody')}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => callHealthNumber('108', t('medicalAmbulanceTitle'))}
          style={({ pressed }) => [styles.callButton, pressed && styles.pressed]}
        >
          <Feather name="phone" size={18} color={Colors.surface} />
          <Text style={styles.callButtonText}>{t('call108')}</Text>
        </Pressable>

        <View style={styles.helplineRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => callHealthNumber('102', t('maternalAmbulance'))}
            style={({ pressed }) => [styles.helplineButton, pressed && styles.pressed]}
          >
            <Text style={styles.helplineNumber}>102</Text>
            <Text style={styles.helplineLabel}>{t('maternalAmbulance')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => callHealthNumber('104', t('healthHelpline'))}
            style={({ pressed }) => [styles.helplineButton, pressed && styles.pressed]}
          >
            <Text style={styles.helplineNumber}>104</Text>
            <Text style={styles.helplineLabel}>{t('healthHelpline')}</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.infoCard}>
        <Feather name="map-pin" size={22} color={Colors.primary} />
        <Text style={styles.cardTitle}>{t('findNearbyHospitals')}</Text>
        <Text style={styles.body}>
          {t('findNearbyHospitalsBody')}
        </Text>
        <PrimaryButton
          title={findingLocation ? t('findingLocation') : t('findNearbyHospitals')}
          icon="map"
          onPress={openNearbyHospitals}
          disabled={findingLocation}
        />
      </View>

      <View style={styles.infoCard}>
        <Feather name="user-plus" size={22} color={Colors.accent} />
        <Text style={styles.cardTitle}>{t('bookUrgentDoctorVisit')}</Text>
        <Text style={styles.body}>
          {t('bookUrgentDoctorBody')}
        </Text>
        <PrimaryButton
          title={t('findDoctorBtn')}
          onPress={() => navigation.navigate('MainTabs', { screen: 'Doctors' })}
        />
      </View>

      <Text style={styles.disclaimer}>
        {t('emergencyDisclaimer')}
      </Text>
    </PageShell>
  );
}

const styles = StyleSheet.create({
  emergencyCard: {
    alignItems: 'center',
    backgroundColor: Colors.errorLight,
    borderColor: Colors.errorBorder,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: Spacing.md,
    padding: Spacing.xl,
  },
  emergencyIcon: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 30,
    height: 58,
    justifyContent: 'center',
    marginBottom: Spacing.md,
    width: 58,
  },
  infoCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: Spacing.sm,
    marginBottom: Spacing.md,
    padding: Spacing.lg,
  },
  cardTitle: { color: Colors.text, fontSize: 16, fontWeight: '800', marginTop: Spacing.xs },
  body: { color: Colors.textSecondary, fontSize: 13, lineHeight: 19, textAlign: 'center' },
  callButton: {
    alignItems: 'center',
    backgroundColor: Colors.error,
    borderRadius: 14,
    flexDirection: 'row',
    gap: Spacing.sm,
    justifyContent: 'center',
    marginTop: Spacing.md,
    minHeight: 50,
    width: '100%',
  },
  callButtonText: { color: Colors.surface, fontSize: 16, fontWeight: '800' },
  helplineRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    width: '100%',
  },
  helplineButton: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.errorBorder,
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  helplineNumber: {
    color: Colors.error,
    fontSize: 15,
    fontWeight: '800',
  },
  helplineLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  disclaimer: { color: Colors.textLight, fontSize: 11, lineHeight: 16, marginTop: Spacing.sm },
  pressed: { opacity: 0.8 },
});
