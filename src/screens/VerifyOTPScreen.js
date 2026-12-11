import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, Spacing } from '../constants/theme';
import { PageHeader, PageShell } from '../components/ui';
import {
  resendRegistrationOtp,
  verifyRegistrationOtp,
} from '../services/accountService';

export default function VerifyOTPScreen({ navigation, route }) {
  const { role, email, doctor, labTest } = route.params || {};
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);

  const verify = async () => {
    if (!/^\d{6}$/.test(otp)) {
      Alert.alert('Enter verification code', 'Enter the 6-digit code sent to your email.');
      return;
    }

    setBusy(true);
    try {
      const result = await verifyRegistrationOtp(role, email, otp);
      Alert.alert(
        'Email verified',
        result.message || 'Your email has been verified. You can now sign in.',
        [{
          text: 'Continue',
          onPress: () => navigation.navigate('Login', { role, doctor, labTest }),
        }],
      );
    } catch (error) {
      Alert.alert('Verification failed', error.message);
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setBusy(true);
    try {
      const result = await resendRegistrationOtp(role, email);
      Alert.alert('Code sent', result.message || 'A new verification code was sent to your email.');
    } catch (error) {
      Alert.alert('Could not send code', error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageShell>
      <PageHeader
        navigation={navigation}
        eyebrow="EMAIL VERIFICATION"
        title="Verify your email"
        subtitle={`Enter the 6-digit code sent to ${email || 'your email address'}.`}
      />
      <View style={styles.card}>
        <Text style={styles.label}>Verification code</Text>
        <TextInput
          accessibilityLabel="6-digit verification code"
          autoComplete="sms-otp"
          autoCorrect={false}
          keyboardType="number-pad"
          maxLength={6}
          onChangeText={(value) => setOtp(value.replace(/\D/g, ''))}
          placeholder="000000"
          placeholderTextColor={Colors.textLight}
          style={styles.input}
          textContentType="oneTimeCode"
          value={otp}
        />
        <ActionButton title={busy ? 'Please wait…' : 'Verify email'} disabled={busy} onPress={verify} />
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={resend}
          style={styles.resendButton}
        >
          <Text style={styles.resendText}>Resend verification code</Text>
        </Pressable>
      </View>
    </PageShell>
  );
}

function ActionButton({ title, onPress, disabled }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.actionButton, disabled && styles.disabledButton]}
    >
      <Text style={styles.actionButtonText}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 18,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  label: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  input: {
    backgroundColor: Colors.background,
    borderColor: Colors.border,
    borderRadius: 12,
    borderWidth: 1,
    color: Colors.text,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 8,
    minHeight: 56,
    textAlign: 'center',
  },
  actionButton: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 12,
    justifyContent: 'center',
    marginTop: Spacing.lg,
    minHeight: 48,
  },
  disabledButton: {
    opacity: 0.6,
  },
  actionButtonText: {
    color: Colors.surface,
    fontSize: 14,
    fontWeight: '700',
  },
  resendButton: {
    alignItems: 'center',
    padding: Spacing.lg,
  },
  resendText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
});
