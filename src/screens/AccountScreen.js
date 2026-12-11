import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Colors, Spacing } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import IndiaCityPicker from '../components/IndiaCityPicker';
import { PageHeader, PageShell } from '../components/ui';
import { registerAccount } from '../services/accountService';

const roles = [
  { key: 'user', title: 'Wellness Member', description: 'Personal care, visits, tests, and medicines', icon: 'user' },
  { key: 'doctor', title: 'Doctor', description: 'Manage your medical practice', icon: 'plus-square' },
  { key: 'laboratory', title: 'Laboratory', description: 'Manage diagnostic services', icon: 'activity' },
  { key: 'pharmacy', title: 'Pharmacy', description: 'Manage your pharmacy and orders', icon: 'shopping-bag' },
];

const emptyForm = {
  name: '',
  ownerName: '',
  email: '',
  password: '',
  confirmPassword: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  degree: '',
  specialization: '',
  experience: '',
  consultationFee: '',
  clinic: '',
  description: '',
  website: '',
  drugLicenseNumber: '',
  panNumber: '',
  aadharNumber: '',
  gstin: '',
};

const doctorSpecializations = [
  'General',
  'Cardiology',
  'Dermatology',
  'Orthopedics',
  'Pediatrics',
  'Gynecology',
  'ENT',
];

export default function AccountScreen({ navigation, route, mode }) {
  const { signIn } = useAuth();
  const [selectedRole, setSelectedRole] = useState(route.params?.role || 'user');
  const [step, setStep] = useState(route.params?.role ? 'form' : 'roles');
  const [form, setForm] = useState(emptyForm);
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSignup = mode === 'signup';
  const selectedRoleInfo = roles.find((role) => role.key === selectedRole);
  const targetDoctor = route.params?.doctor;
  const targetLabTest = route.params?.labTest;

  useEffect(() => {
    if (route.params?.role && roles.some((role) => role.key === route.params.role)) {
      setSelectedRole(route.params.role);
      setStep('form');
    }
  }, [route.params?.role]);

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const chooseDoctorPhoto = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Photo access needed', 'Allow photo library access to add a profile picture.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.[0]) {
        updateForm('profileImage', result.assets[0]);
      }
    } catch (error) {
      Alert.alert('Could not choose photo', error.message);
    }
  };

  const handleLogin = async () => {
    if ((targetDoctor || targetLabTest) && selectedRole !== 'user') {
      Alert.alert('Patient account required', 'Sign in with a patient account to book an appointment.');
      return;
    }

    setIsSubmitting(true);
    try {
      await signIn(selectedRole, {
        email: form.email.trim(),
        password: form.password,
      });

      if (targetDoctor) {
        navigation.replace('BookAppointment', { doctor: targetDoctor });
      } else if (targetLabTest) {
        navigation.replace('LabBooking', { test: targetLabTest });
      } else {
        Alert.alert('Signed in', `You are now signed in as ${selectedRoleInfo.title}.`);
        navigation.navigate('MainTabs');
      }
    } catch (error) {
      Alert.alert('Sign-in failed', error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegistration = async () => {
    if (form.password !== form.confirmPassword) {
      Alert.alert('Check your details', 'The passwords do not match.');
      return;
    }

    const requiredFields = {
      user: ['name', 'email', 'phone', 'address', 'city'],
      doctor: ['name', 'email', 'phone', 'degree', 'specialization', 'experience', 'consultationFee', 'clinic', 'address', 'city', 'state'],
      laboratory: ['name', 'email', 'phone', 'address', 'city', 'state'],
      pharmacy: ['name', 'ownerName', 'email', 'phone', 'address', 'city', 'state', 'pincode', 'drugLicenseNumber', 'panNumber', 'aadharNumber'],
    }[selectedRole];

    if (!form.password || requiredFields.some((field) => !form[field].trim())) {
      Alert.alert('Complete the form', 'Fill in all required fields before continuing.');
      return;
    }

    const registrationData = {
      user: {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city,
        state: form.state.trim(),
      },
      doctor: {
        name: form.name.trim(),
        profileImage: form.profileImage,
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        degree: form.degree.trim(),
        specialization: form.specialization,
        experience: form.experience,
        consultationFee: form.consultationFee,
        clinic: form.clinic.trim(),
        street: form.address.trim(),
        city: form.city,
        state: form.state.trim(),
        pincode: form.pincode.trim(),
      },
      laboratory: {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city,
        state: form.state.trim(),
        description: form.description.trim(),
        website: form.website.trim(),
      },
      pharmacy: {
        name: form.name.trim(),
        ownerName: form.ownerName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city,
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        drugLicenseNumber: form.drugLicenseNumber.trim(),
        panNumber: form.panNumber.trim(),
        aadharNumber: form.aadharNumber.trim(),
        gstin: form.gstin.trim(),
      },
    }[selectedRole];

    setIsSubmitting(true);
    try {
      const result = await registerAccount(selectedRole, registrationData);
      navigation.navigate('VerifyOTP', {
        role: selectedRole,
        email: result.email || form.email.trim(),
        doctor: targetDoctor,
        labTest: targetLabTest,
      });
    } catch (error) {
      Alert.alert('Registration failed', error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderField = (label, field, options = {}) => {
    const passwordVisible = Boolean(visiblePasswords[field]);
    const passwordToggleLabel = `${passwordVisible ? 'Hide' : 'Show'} ${label.toLowerCase()}`;

    return (
      <View key={field} style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>{label}{options.required === false ? ' (optional)' : ''}</Text>
        <View style={options.secure ? styles.passwordInputWrapper : undefined}>
          <TextInput
            accessibilityLabel={label}
            autoCapitalize={options.autoCapitalize || 'sentences'}
            keyboardType={options.keyboardType || 'default'}
            multiline={options.multiline}
            numberOfLines={options.multiline ? 3 : 1}
            onChangeText={(value) => updateForm(field, value)}
            placeholder={options.placeholder || label}
            placeholderTextColor={Colors.textLight}
            secureTextEntry={options.secure && !passwordVisible}
            style={[
              styles.input,
              options.multiline && styles.multilineInput,
              options.secure && styles.passwordInput,
            ]}
            value={form[field]}
          />
          {options.secure ? (
            <Pressable
              accessibilityLabel={passwordToggleLabel}
              accessibilityRole="button"
              accessibilityState={{ expanded: passwordVisible }}
              hitSlop={8}
              onPress={() => setVisiblePasswords((current) => ({
                ...current,
                [field]: !current[field],
              }))}
              style={styles.passwordVisibilityToggle}
            >
              <Feather
                name={passwordVisible ? 'eye-off' : 'eye'}
                size={18}
                color={Colors.textSecondary}
              />
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  };

  const renderCity = () => (
    <View style={styles.fieldGroup} key="city">
      <Text style={styles.fieldLabel}>City</Text>
      <IndiaCityPicker
        onChange={(city) => updateForm('city', city)}
        placeholder="Choose a city in India"
        value={form.city}
      />
    </View>
  );

  return (
    <PageShell>
      <PageHeader
        navigation={navigation}
        eyebrow={isSignup ? 'CREATE ACCOUNT' : 'LOGIN'}
        title={isSignup ? 'Create your account' : 'Welcome back'}
        subtitle={
          isSignup
            ? 'Choose your role and register through the Jivan Upchar account service.'
            : 'Sign in to your Jivan Upchar account with your role-specific credentials.'
        }
      />

      {step === 'roles' ? (
        <>
          {roles.map((role) => {
            const selected = selectedRole === role.key;
            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                key={role.key}
                onPress={() => setSelectedRole(role.key)}
                style={[styles.roleCard, selected && styles.selectedRoleCard]}
              >
                <View style={[styles.roleIcon, selected && styles.selectedRoleIcon]}>
                  <Feather
                    name={role.icon}
                    size={21}
                    color={selected ? Colors.surface : Colors.primary}
                  />
                </View>
                <View style={styles.roleText}>
                  <Text style={styles.roleTitle}>{role.title}</Text>
                  <Text style={styles.roleDescription}>{role.description}</Text>
                </View>
                <Feather
                  name={selected ? 'check-circle' : 'circle'}
                  size={20}
                  color={selected ? Colors.accent : Colors.textLight}
                />
              </Pressable>
            );
          })}
          <ActionButton
            title={isSignup ? 'Continue to registration' : 'Continue to sign in'}
            onPress={() => setStep('form')}
          />
        </>
      ) : (
        <>
          <Pressable
            accessibilityRole="button"
            onPress={() => setStep('roles')}
            style={styles.changeRole}
          >
            <Feather name={selectedRoleInfo.icon} size={16} color={Colors.primary} />
            <Text style={styles.changeRoleText}>{selectedRoleInfo.title} account · Change</Text>
          </Pressable>

          {isSignup ? (
            <>
              {selectedRole === 'user' ? (
                <>
                  {renderField('Full name', 'name')}
                  {renderField('Phone number', 'phone', { keyboardType: 'phone-pad' })}
                  {renderField('Address', 'address', { multiline: true })}
                  {renderCity()}
                </>
              ) : null}

              {selectedRole === 'doctor' ? (
                <>
                  {renderField('Full name', 'name')}
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Profile photo (optional)</Text>
                    <View style={styles.photoPickerRow}>
                      {form.profileImage?.uri ? (
                        <Image source={{ uri: form.profileImage.uri }} style={styles.doctorPhoto} />
                      ) : (
                        <View style={styles.doctorPhotoPlaceholder}>
                          <Feather name="user" size={22} color={Colors.primary} />
                        </View>
                      )}
                      <Pressable
                        accessibilityRole="button"
                        onPress={chooseDoctorPhoto}
                        style={styles.photoPickerButton}
                      >
                        <Feather name="upload-cloud" size={16} color={Colors.primary} />
                        <Text style={styles.photoPickerText}>
                          {form.profileImage ? 'Change photo' : 'Choose photo'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                  {renderField('Phone number', 'phone', { keyboardType: 'phone-pad' })}
                  {renderField('Medical degree / qualification', 'degree', { placeholder: 'e.g. MBBS, MD (Cardiology)' })}
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Specialization</Text>
                    <View style={styles.specializations}>
                      {doctorSpecializations.map((specialization) => (
                        <Pressable
                          key={specialization}
                          onPress={() => updateForm('specialization', specialization)}
                          style={[
                            styles.specializationOption,
                            form.specialization === specialization && styles.selectedSpecialization,
                          ]}
                        >
                          <Text
                            style={[
                              styles.specializationText,
                              form.specialization === specialization && styles.selectedSpecializationText,
                            ]}
                          >
                            {specialization}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                  {renderField('Experience (years)', 'experience', { keyboardType: 'numeric' })}
                  {renderField('Consultation fee (₹)', 'consultationFee', { keyboardType: 'numeric' })}
                  {renderField('Clinic name', 'clinic')}
                  {renderField('Street address', 'address')}
                  {renderCity()}
                  {renderField('State / Union Territory', 'state')}
                  {renderField('PIN code', 'pincode', { keyboardType: 'number-pad', required: false })}
                </>
              ) : null}

              {selectedRole === 'laboratory' ? (
                <>
                  {renderField('Laboratory name', 'name')}
                  {renderField('Phone number', 'phone', { keyboardType: 'phone-pad' })}
                  {renderField('Address', 'address', { multiline: true })}
                  {renderCity()}
                  {renderField('State / Union Territory', 'state')}
                  {renderField('Description', 'description', { multiline: true, required: false })}
                  {renderField('Website', 'website', { keyboardType: 'url', required: false })}
                </>
              ) : null}

              {selectedRole === 'pharmacy' ? (
                <>
                  {renderField('Pharmacy name', 'name')}
                  {renderField('Owner name', 'ownerName')}
                  {renderField('Phone number', 'phone', { keyboardType: 'phone-pad' })}
                  {renderField('Address', 'address', { multiline: true })}
                  {renderCity()}
                  {renderField('State / Union Territory', 'state')}
                  {renderField('PIN code', 'pincode', { keyboardType: 'number-pad' })}
                  {renderField('Drug license number', 'drugLicenseNumber', { autoCapitalize: 'characters' })}
                  {renderField('PAN number', 'panNumber', { autoCapitalize: 'characters' })}
                  {renderField('Aadhaar number', 'aadharNumber', { keyboardType: 'number-pad' })}
                  {renderField('GSTIN', 'gstin', { autoCapitalize: 'characters', required: false })}
                </>
              ) : null}

              {renderField('Email address', 'email', { keyboardType: 'email-address', autoCapitalize: 'none' })}
              {renderField('Password', 'password', { secure: true, autoCapitalize: 'none' })}
              {renderField('Confirm password', 'confirmPassword', { secure: true, autoCapitalize: 'none' })}
            </>
          ) : (
            <>
              {renderField('Email address', 'email', { keyboardType: 'email-address', autoCapitalize: 'none' })}
              {renderField('Password', 'password', { secure: true, autoCapitalize: 'none' })}
              <Pressable
                accessibilityRole="button"
                onPress={() => navigation.navigate('ForgotPassword', { role: selectedRole, email: form.email.trim() })}
                style={styles.forgotLink}
              >
                <Text style={styles.forgotText}>Forgot password?</Text>
              </Pressable>
            </>
          )}

          <ActionButton
            disabled={isSubmitting}
            title={
              isSubmitting
                ? (isSignup ? 'Submitting registration…' : 'Signing in…')
                : (isSignup ? 'Register and verify email' : 'Sign in')
            }
            onPress={isSignup ? handleRegistration : handleLogin}
          />
          {isSubmitting ? <ActivityIndicator color={Colors.primary} style={styles.loader} /> : null}
        </>
      )}

      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.navigate(isSignup ? 'Login' : 'SignUp', {
          role: selectedRole,
          doctor: targetDoctor,
          labTest: targetLabTest,
        })}
        style={styles.switchLink}
      >
        <Text style={styles.switchText}>
          {isSignup ? 'Already registered? Sign in' : 'New to Jivan Upchar? Create an account'}
        </Text>
      </Pressable>
    </PageShell>
  );
}

function ActionButton({ title, onPress, disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.actionButton, (pressed || disabled) && styles.actionButtonPressed]}
    >
      <Text style={styles.actionButtonText}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  roleCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
    padding: Spacing.lg,
  },
  selectedRoleCard: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  roleIcon: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: 13,
    height: 46,
    justifyContent: 'center',
    width: 46,
  },
  selectedRoleIcon: {
    backgroundColor: Colors.primary,
  },
  roleText: {
    flex: 1,
  },
  roleTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  roleDescription: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  changeRole: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: Colors.primaryLight,
    borderRadius: 20,
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  changeRoleText: {
    color: Colors.primaryDark,
    fontSize: 12,
    fontWeight: '600',
  },
  fieldGroup: {
    marginBottom: Spacing.md,
  },
  photoPickerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.md,
  },
  doctorPhoto: {
    borderColor: Colors.profileBorder,
    borderRadius: 30,
    borderWidth: 2,
    height: 56,
    width: 56,
  },
  doctorPhotoPlaceholder: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.profileBorder,
    borderRadius: 30,
    borderWidth: 2,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  photoPickerButton: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: 12,
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  photoPickerText: {
    color: Colors.primaryDark,
    fontSize: 13,
    fontWeight: '700',
  },
  fieldLabel: {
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
  passwordInputWrapper: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
  },
  passwordInput: {
    borderWidth: 0,
    flex: 1,
    minHeight: 46,
  },
  passwordVisibilityToggle: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
    width: 48,
  },
  multilineInput: {
    minHeight: 80,
    paddingTop: Spacing.md,
    textAlignVertical: 'top',
  },
  specializations: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  specializationOption: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  selectedSpecialization: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  specializationText: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  selectedSpecializationText: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  actionButton: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 13,
    justifyContent: 'center',
    marginTop: Spacing.md,
    minHeight: 48,
    paddingHorizontal: Spacing.lg,
  },
  actionButtonPressed: {
    opacity: 0.65,
  },
  actionButtonText: {
    color: Colors.surface,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  loader: {
    marginTop: Spacing.md,
  },
  switchLink: {
    alignItems: 'center',
    padding: Spacing.lg,
  },
  switchText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: Spacing.md,
    marginTop: -Spacing.xs,
    paddingVertical: 4,
  },
  forgotText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
});
