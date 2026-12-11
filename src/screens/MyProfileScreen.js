import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { InfoCard, PageHeader, PageShell, PrimaryButton, SectionHeader } from '../components/ui';
import { Colors, Spacing } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { updateAccountProfile, updatePatientProfileImage } from '../services/accountService';
import { resolveApiAsset } from '../services/apiClient';

const fieldsByRole = {
  user: [
    ['Full name', 'name'], ['Phone', 'phone'], ['Email', 'email'], ['Address', 'address'],
    ['City', 'city'], ['State', 'state'], ['PIN code', 'pincode'], ['Date of birth', 'dob'],
    ['Gender', 'gender'], ['Blood group', 'bloodGroup'], ['Emergency contact', 'emergencyContact'],
  ],
  doctor: [
    ['Full name', 'name'], ['Specialization', 'specialization'], ['Qualification', 'degree'],
    ['Experience (years)', 'experience'], ['Consultation fee', 'consultationFee'], ['Phone', 'phone'],
    ['Email', 'email'], ['Clinic', 'clinic'], ['Address', 'address'], ['City', 'city'], ['About', 'aboutDoctor'],
  ],
  laboratory: [
    ['Laboratory name', 'name'], ['Phone', 'phone'], ['Email', 'email'], ['Address', 'address'],
    ['City', 'city'], ['State', 'state'], ['PIN code', 'pincode'], ['Description', 'description'], ['Website', 'website'],
  ],
  pharmacy: [
    ['Pharmacy name', 'name'], ['Owner', 'ownerName'], ['Phone', 'phone'], ['Email', 'email'],
    ['Address', 'address'], ['City', 'city'], ['State', 'state'], ['PIN code', 'pincode'],
    ['Opening hours', 'operatingHours'],
  ],
};

function readProfileValue(user, key) {
  if (key === 'city') return user?.city || user?.address?.city || '';
  if (key === 'address' && typeof user?.address === 'object') return user.address.street || '';
  return user?.[key] == null ? '' : String(user[key]);
}

export default function MyProfileScreen({ navigation }) {
  const { session, updateUser } = useAuth();
  const user = session?.user;
  const [imageFailed, setImageFailed] = useState(false);
  const [photoPreview, setPhotoPreview] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editValues, setEditValues] = useState({});

  const fields = fieldsByRole[session?.role] || fieldsByRole.user;
  const rows = fields
    .map(([label, key]) => ({ label, key, value: readProfileValue(user, key) }))
    .filter(({ key, value }) => key !== 'name' && value !== undefined && value !== null && String(value).trim());

  const startEditing = () => {
    setEditValues(Object.fromEntries(fields.map(([, key]) => [key, readProfileValue(user, key)])));
    setEditing(true);
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      const updates = { ...editValues };
      if (session.role === 'doctor') {
        updates.address = { ...(typeof user.address === 'object' ? user.address : {}), street: editValues.address, city: editValues.city };
        updates.experience = editValues.experience === '' ? '' : Number(editValues.experience);
        updates.consultationFee = editValues.consultationFee === '' ? '' : Number(editValues.consultationFee);
      }
      const updatedProfile = await updateAccountProfile(session.role, user, updates, session.token);
      await updateUser(updatedProfile);
      setEditing(false);
      Alert.alert('Profile updated', 'Your profile details have been saved.');
    } catch (error) {
      Alert.alert('Could not update profile', error.message);
    } finally {
      setSaving(false);
    }
  };

  const changeProfilePhoto = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Photo access needed', 'Allow photo library access to choose a profile picture.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      const image = result.assets?.[0];
      if (result.canceled || !image) return;

      setPhotoPreview(image.uri);
      setUploadingPhoto(true);
      const updatedProfile = await updatePatientProfileImage(user, image, session.token);
      await updateUser(updatedProfile);
      setPhotoPreview('');
      setImageFailed(false);
      Alert.alert('Profile photo updated', 'Your new profile picture is saved.');
    } catch (error) {
      setPhotoPreview('');
      Alert.alert('Could not update photo', error.message);
    } finally {
      setUploadingPhoto(false);
    }
  };

  return (
    <PageShell>
      <PageHeader navigation={navigation} eyebrow="ACCOUNT" title="My profile" subtitle="Your account information." />
      {user ? (
        <>
          <InfoCard style={styles.identityCard}>
            <View style={styles.avatarWrap}>
              <View style={styles.avatar}>
                {(photoPreview || (user.profileImage && !imageFailed)) ? (
                  <Image source={{ uri: photoPreview || resolveApiAsset(user.profileImage) }} style={styles.profileImage} onError={() => setImageFailed(true)} />
                ) : <Feather name="user" size={26} color={Colors.primary} />}
              </View>
              {session.role === 'user' ? (
                <Pressable accessibilityRole="button" accessibilityLabel="Change profile photo" hitSlop={8} disabled={uploadingPhoto} onPress={changeProfilePhoto} style={({ pressed }) => [styles.photoEditButton, pressed && styles.pressed]}>
                  {uploadingPhoto ? <ActivityIndicator size="small" color={Colors.surface} /> : <Feather name="camera" size={14} color={Colors.surface} />}
                </Pressable>
              ) : null}
            </View>
            <View style={styles.identityInfo}>
              <Text numberOfLines={2} style={styles.name}>{user.name || user.ownerName || user.email}</Text>
              <View style={styles.rolePill}>
                <Feather name={session.role === 'doctor' ? 'activity' : 'user'} size={13} color={Colors.primary} />
                <Text style={styles.role}>{session.role} account</Text>
              </View>
            </View>
          </InfoCard>
          <SectionHeader
            title={editing ? 'Edit profile details' : 'Contact and details'}
            action={editing ? 'Cancel' : 'Edit'}
            onAction={() => editing ? setEditing(false) : startEditing()}
          />
          <InfoCard style={styles.detailsCard}>
            {(editing ? fields.map(([label, key]) => ({ label, key, value: editValues[key] ?? '' })) : rows).map((row) => (
              editing ? (
                <View key={row.key} style={styles.detailRow}>
                  <Text style={styles.label}>{row.label}</Text>
                  <TextInput
                    accessibilityLabel={row.label}
                    editable={row.key !== 'email'}
                    keyboardType={['phone', 'emergencyContact', 'pincode', 'experience', 'consultationFee'].includes(row.key) ? 'phone-pad' : 'default'}
                    multiline={row.key === 'address' || row.key === 'about' || row.key === 'aboutDoctor' || row.key === 'description'}
                    onChangeText={(value) => setEditValues((current) => ({ ...current, [row.key]: value }))}
                    placeholder={`Enter ${row.label.toLowerCase()}`}
                    placeholderTextColor={Colors.textLight}
                    style={[styles.input, row.key === 'address' || row.key === 'about' || row.key === 'aboutDoctor' || row.key === 'description' ? styles.multilineInput : null, row.key === 'email' ? styles.readOnlyInput : null]}
                    value={String(row.value)}
                  />
                </View>
              ) : (
              <View key={row.label} style={styles.detailRow}>
                <Text style={styles.label}>{row.label}</Text>
                <Text style={styles.value}>{String(row.value)}</Text>
              </View>
              )
            ))}
            {!editing && !rows.length ? <Text style={styles.empty}>No additional profile details are available.</Text> : null}
            {editing ? <PrimaryButton compact disabled={saving} icon="check" title={saving ? 'Saving profile…' : 'Save profile'} onPress={saveProfile} /> : null}
          </InfoCard>
        </>
      ) : (
        <InfoCard><Text style={styles.empty}>Sign in to view your profile.</Text></InfoCard>
      )}
    </PageShell>
  );
}

const styles = StyleSheet.create({
  identityCard: { alignItems: 'center', backgroundColor: Colors.primaryLight, flexDirection: 'row', gap: Spacing.lg, padding: Spacing.lg },
  avatarWrap: { height: 76, justifyContent: 'center', width: 76 },
  avatar: { alignItems: 'center', backgroundColor: Colors.primaryLight, borderColor: Colors.profileBorder, borderRadius: 34, borderWidth: 2, height: 68, justifyContent: 'center', overflow: 'hidden', width: 68 },
  photoEditButton: { alignItems: 'center', backgroundColor: Colors.primary, borderColor: Colors.surface, borderRadius: 14, borderWidth: 2, bottom: 0, height: 29, justifyContent: 'center', position: 'absolute', right: 0, width: 29 },
  profileImage: { height: 64, width: 64 },
  identityInfo: { flex: 1 },
  name: { color: Colors.text, fontSize: 18, fontWeight: '700' },
  rolePill: { alignSelf: 'flex-start', alignItems: 'center', backgroundColor: Colors.surface, borderColor: Colors.border, borderRadius: 99, borderWidth: 1, flexDirection: 'row', gap: 5, marginTop: Spacing.sm, paddingHorizontal: Spacing.sm, paddingVertical: 5 },
  role: { color: Colors.primary, fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  email: { color: Colors.textSecondary, fontSize: 12, marginTop: Spacing.sm },
  detailsCard: { gap: 0 },
  input: { backgroundColor: Colors.background, borderColor: Colors.border, borderRadius: 12, borderWidth: 1, color: Colors.text, fontSize: 14, minHeight: 46, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  multilineInput: { minHeight: 78, textAlignVertical: 'top' },
  readOnlyInput: { opacity: 0.65 },
  detailRow: { borderBottomColor: Colors.border, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: Spacing.md },
  label: { color: Colors.textLight, fontSize: 12, marginBottom: 4 },
  value: { color: Colors.text, fontSize: 14, fontWeight: '600' },
  empty: { color: Colors.textSecondary, fontSize: 14, lineHeight: 21 },
});
