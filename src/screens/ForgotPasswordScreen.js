import { Feather } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { PageHeader, PageShell, PrimaryButton } from '../components/ui';
import { Colors, Spacing } from '../constants/theme';
import { useLanguage } from '../context/LanguageContext';
import { requestPasswordReset, resetAccountPassword } from '../services/accountService';

const roleOptions = [
  { key: 'user', en: 'Wellness Member', hi: 'स्वास्थ्य साथी' },
  { key: 'doctor', en: 'Doctor', hi: 'डॉक्टर' },
  { key: 'laboratory', en: 'Laboratory', hi: 'लैब' },
  { key: 'pharmacy', en: 'Pharmacy', hi: 'फार्मेसी' },
];

export default function ForgotPasswordScreen({ navigation, route }) {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const [role, setRole] = useState(route.params?.role || 'user');
  const [email, setEmail] = useState(route.params?.email || '');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState('request'); // 'request' | 'reset'
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (route.params?.role) {
      setRole(route.params.role);
    }
    if (route.params?.email !== undefined) {
      setEmail(route.params.email);
    }
  }, [route.params?.email, route.params?.role]);

  const selectedRoleInfo = roleOptions.find((item) => item.key === role) || roleOptions[0];

  const sendResetCode = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      Alert.alert(
        isHi ? 'ईमेल दर्ज करें' : 'Email required',
        isHi ? 'कृपया अपना पंजीकृत ईमेल पता दर्ज करें।' : 'Enter your registered email address.',
      );
      return;
    }

    setBusy(true);
    try {
      const result = await requestPasswordReset(role, cleanEmail);
      setStep('reset');
      Alert.alert(
        isHi ? 'कोड भेजा गया' : 'Reset code sent',
        result?.message || (isHi ? 'आपके ईमेल पर 6 अंकों का रीसेट कोड भेजा गया है।' : 'A 6-digit password reset code has been sent to your email.'),
      );
    } catch (error) {
      Alert.alert(isHi ? 'कोड नहीं भेजा जा सका' : 'Could not send code', error.message);
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async () => {
    const cleanEmail = email.trim();
    const cleanOtp = otp.trim();
    if (!cleanOtp || !newPassword || !confirmPassword) {
      Alert.alert(
        isHi ? 'जानकारी पूरी करें' : 'Complete the form',
        isHi ? 'कृपया OTP और नया पासवर्ड भरें।' : 'Enter the reset OTP and your new password.',
      );
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert(
        isHi ? 'पासवर्ड छोटा है' : 'Password too short',
        isHi ? 'नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।' : 'Password must be at least 6 characters.',
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert(
        isHi ? 'पासवर्ड मेल नहीं खाते' : 'Passwords do not match',
        isHi ? 'दोनों पासवर्ड एक जैसे दर्ज करें।' : 'Enter the same password in both fields.',
      );
      return;
    }

    setBusy(true);
    try {
      const result = await resetAccountPassword(role, cleanEmail, cleanOtp, newPassword);
      Alert.alert(
        isHi ? 'पासवर्ड बदल गया' : 'Password updated',
        result?.message || (isHi ? 'अब आप नए पासवर्ड से लॉग इन कर सकते हैं।' : 'Your password has been reset. You can now sign in.'),
        [
          {
            text: isHi ? 'लॉग इन करें' : 'Sign in',
            onPress: () => navigation.navigate('Login', { role }),
          },
        ],
      );
    } catch (error) {
      Alert.alert(isHi ? 'पासवर्ड रीसेट विफल' : 'Reset failed', error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageShell>
      <PageHeader
        navigation={navigation}
        eyebrow={isHi ? 'पासवर्ड सहायता' : 'ACCOUNT RECOVERY'}
        title={step === 'request'
          ? (isHi ? 'पासवर्ड भूल गए?' : 'Forgot password')
          : (isHi ? 'नया पासवर्ड सेट करें' : 'Reset password')}
        subtitle={step === 'request'
          ? (isHi ? 'अपना खाता प्रकार चुनें और रीसेट कोड के लिए ईमेल दर्ज करें।' : 'Choose your account type and enter your email to receive a reset OTP.')
          : (isHi ? 'ईमेल पर मिला OTP और अपना नया पासवर्ड दर्ज करें।' : 'Enter the OTP sent to your email and choose a new password.')}
      />

      <View style={styles.selectedRoleBanner}>
        <Feather name="shield" size={16} color={Colors.primary} />
        <Text style={styles.selectedRoleBannerText}>
          {isHi
            ? `${selectedRoleInfo.hi} खाता पासवर्ड रीसेट`
            : `${selectedRoleInfo.en} account password reset`}
        </Text>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>{isHi ? 'ईमेल पता' : 'Email address'}</Text>
        <TextInput
          autoCapitalize="none"
          autoCorrect={false}
          editable={step === 'request'}
          keyboardType="email-address"
          onChangeText={setEmail}
          placeholder="you@example.com"
          placeholderTextColor={Colors.textLight}
          style={[styles.input, step === 'reset' && styles.disabledInput]}
          value={email}
        />
      </View>

      {step === 'reset' ? (
        <>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>{isHi ? '6 अंकों का रीसेट OTP' : '6-digit reset OTP'}</Text>
            <TextInput
              keyboardType="number-pad"
              maxLength={6}
              onChangeText={setOtp}
              placeholder="000000"
              placeholderTextColor={Colors.textLight}
              style={styles.input}
              value={otp}
            />
          </View>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>{isHi ? 'नया पासवर्ड' : 'New password'}</Text>
            <TextInput
              autoCapitalize="none"
              onChangeText={setNewPassword}
              placeholder={isHi ? 'नया पासवर्ड' : 'New password'}
              placeholderTextColor={Colors.textLight}
              secureTextEntry
              style={styles.input}
              value={newPassword}
            />
          </View>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>{isHi ? 'पासवर्ड की पुष्टि करें' : 'Confirm new password'}</Text>
            <TextInput
              autoCapitalize="none"
              onChangeText={setConfirmPassword}
              placeholder={isHi ? 'पासवर्ड दोबारा लिखें' : 'Re-enter new password'}
              placeholderTextColor={Colors.textLight}
              secureTextEntry
              style={styles.input}
              value={confirmPassword}
            />
          </View>
        </>
      ) : null}

      <PrimaryButton
        title={busy
          ? (isHi ? 'कृपया प्रतीक्षा करें…' : 'Please wait…')
          : step === 'request'
            ? (isHi ? 'रीसेट कोड भेजें' : 'Send reset OTP')
            : (isHi ? 'पासवर्ड बदलें' : 'Reset password')}
        onPress={step === 'request' ? sendResetCode : handleResetPassword}
        disabled={busy}
      />

      {step === 'reset' ? (
        <Pressable accessibilityRole="button" onPress={sendResetCode} disabled={busy} style={styles.resendBtn}>
          <Feather name="refresh-cw" size={14} color={Colors.primary} />
          <Text style={styles.resendText}>{isHi ? 'कोड फिर से भेजें' : 'Resend OTP'}</Text>
        </Pressable>
      ) : null}
    </PageShell>
  );
}

const styles = StyleSheet.create({
  selectedRoleBanner: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
  },
  selectedRoleBannerText: {
    color: Colors.primaryDark,
    fontSize: 13,
    fontWeight: '700',
  },
  fieldGroup: {
    marginBottom: Spacing.md,
  },
  label: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  input: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 12,
    borderWidth: 1,
    color: Colors.text,
    fontSize: 14,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
  },
  disabledInput: {
    opacity: 0.7,
  },
  resendBtn: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    marginTop: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  resendText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
});
