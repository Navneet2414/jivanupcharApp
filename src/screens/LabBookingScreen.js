import { useState } from 'react';
import DateTimeSlotPicker, { getDefaultDateAndTime } from '../components/DateTimeSlotPicker';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, Spacing } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { PageHeader, PageShell, PrimaryButton } from '../components/ui';
import { bookLabTest } from '../services/patientService';

const genders = ['Male', 'Female', 'Other'];

export default function LabBookingScreen({ navigation, route }) {
  const { session } = useAuth();
  const test = route.params?.test;
  const [patientName, setPatientName] = useState(session?.user?.name || '');
  const [patientEmail, setPatientEmail] = useState(session?.user?.email || '');
  const [patientPhone, setPatientPhone] = useState(session?.user?.phone || '');
  const [patientAge, setPatientAge] = useState('');
  const [patientGender, setPatientGender] = useState('Male');
  const [bookingFor, setBookingFor] = useState('Self');
  const [bookingType, setBookingType] = useState('Home Collection');
  const [address, setAddress] = useState(session?.user?.address || '');
  const [city, setCity] = useState(session?.user?.city || '');
  const [state, setState] = useState(session?.user?.state || '');
  const [pincode, setPincode] = useState('');
  const defaults = getDefaultDateAndTime('YYYY-MM-DD');
  const [bookingDate, setBookingDate] = useState(defaults.date);
  const [bookingTime, setBookingTime] = useState(defaults.time);
  const [submitting, setSubmitting] = useState(false);

  if (!test) {
    return (
      <PageShell>
        <PageHeader navigation={navigation} eyebrow="LAB TEST" title="Test not selected" />
        <Text style={styles.helper}>Return to the test list and choose a test or package.</Text>
      </PageShell>
    );
  }

  const submitBooking = async () => {
    if (session?.role !== 'user') {
      navigation.navigate('Login', { role: 'user', labTest: test });
      return;
    }

    const userId = session.user.id || session.user._id;
    const age = Number(patientAge);
    if (!userId || !patientName.trim() || !patientEmail.trim() || !patientPhone.trim()) {
      Alert.alert('Complete patient details', 'Enter the patient name, email, and phone number.');
      return;
    }
    if (!Number.isInteger(age) || age < 1 || age > 120) {
      Alert.alert('Check patient age', 'Enter a valid age between 1 and 120.');
      return;
    }
    if (patientPhone.replace(/\D/g, '').length !== 10) {
      Alert.alert('Check phone number', 'Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (bookingType === 'Home Collection' && (!address.trim() || !city.trim() || !pincode.trim())) {
      Alert.alert('Complete collection address', 'Home collection requires an address, city, and PIN code.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await bookLabTest({
        userId,
        labId: test.lab?._id || test.labId || undefined,
        testId: test._id && !String(test._id).startsWith('pkg-') ? test._id : undefined,
        testName: test.name || test.title || test.packageName,
        patientName: patientName.trim(),
        patientEmail: patientEmail.trim(),
        patientPhone: patientPhone.replace(/\D/g, ''),
        patientAge: age,
        patientGender,
        bookingType,
        bookingFor,
        patientRelation: bookingFor === 'Self' ? 'Self' : 'Family member',
        address: bookingType === 'Home Collection' ? address.trim() : '',
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        bookingDate,
        bookingTime,
        totalAmount: Number(test.price) || 0,
        paymentMethod: 'cash',
      });

      Alert.alert(
        'Test booked',
        result.message || 'Your lab booking request has been confirmed. Payment is due at collection.',
        [{ text: 'View booking', onPress: () => navigation.navigate('MyBookings', { filter: 'labs' }) }],
      );
    } catch (error) {
      Alert.alert('Could not book test', error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const field = (label, value, setValue, options = {}) => (
    <View style={styles.fieldGroup} key={label}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        keyboardType={options.keyboardType || 'default'}
        multiline={options.multiline}
        onChangeText={setValue}
        placeholder={label}
        placeholderTextColor={Colors.textLight}
        style={[styles.input, options.multiline && styles.multiline]}
        value={value}
      />
    </View>
  );

  return (
    <PageShell>
      <PageHeader
        navigation={navigation}
        eyebrow="LABORATORY BOOKING"
        title="Schedule your test"
        subtitle="Choose a collection method and provide the patient details."
      />
      <View style={styles.testCard}>
        <Text style={styles.testTitle}>{test.name || test.title || test.packageName}</Text>
        <Text style={styles.testMeta}>{test.lab?.name || 'Jivan Upchar partner lab'}</Text>
        <Text style={styles.price}>₹{Number(test.price) || 0}</Text>
      </View>

      {field('Full name', patientName, setPatientName)}
      {field('Email address', patientEmail, setPatientEmail, { keyboardType: 'email-address' })}
      {field('Phone number', patientPhone, setPatientPhone, { keyboardType: 'phone-pad' })}
      {field('Age', patientAge, setPatientAge, { keyboardType: 'number-pad' })}

      <Text style={styles.label}>Gender</Text>
      <View style={styles.optionsRow}>
        {genders.map((gender) => (
          <OptionChip
            key={gender}
            label={gender}
            selected={patientGender === gender}
            onPress={() => setPatientGender(gender)}
          />
        ))}
      </View>

      <Text style={styles.label}>Booking for</Text>
      <View style={styles.optionsRow}>
        {['Self', 'Other'].map((value) => (
          <OptionChip
            key={value}
            label={value === 'Self' ? 'Myself' : 'Someone else'}
            selected={bookingFor === value}
            onPress={() => setBookingFor(value)}
          />
        ))}
      </View>

      <Text style={styles.label}>Collection method</Text>
      <View style={styles.optionsRow}>
        {['Home Collection', 'Lab Visit'].map((value) => (
          <OptionChip
            key={value}
            label={value}
            selected={bookingType === value}
            onPress={() => setBookingType(value)}
          />
        ))}
      </View>

      {bookingType === 'Home Collection' ? (
        <>
          {field('Collection address', address, setAddress, { multiline: true })}
          {field('City', city, setCity)}
          {field('State', state, setState)}
          {field('PIN code', pincode, setPincode, { keyboardType: 'number-pad' })}
        </>
      ) : null}
      <DateTimeSlotPicker
        datePattern="YYYY-MM-DD"
        dateValue={bookingDate}
        onChangeDate={setBookingDate}
        onChangeTime={setBookingTime}
        timeValue={bookingTime}
      />

      <Text style={styles.paymentNote}>
        Payment is due at the lab or during home collection. No online payment is taken in this app.
      </Text>
      <PrimaryButton
        title={submitting ? 'Submitting booking…' : 'Confirm test booking'}
        onPress={submitBooking}
        disabled={submitting}
      />
    </PageShell>
  );
}

function OptionChip({ label, selected, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.option, selected && styles.selectedOption]}
    >
      <Text style={[styles.optionText, selected && styles.selectedOptionText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  helper: { color: Colors.textSecondary, fontSize: 14 },
  testCard: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 16,
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
  },
  testTitle: { color: Colors.primaryDark, fontSize: 16, fontWeight: '800' },
  testMeta: { color: Colors.textSecondary, fontSize: 12, marginTop: 4 },
  price: { color: Colors.accent, fontSize: 20, fontWeight: '800', marginTop: Spacing.sm },
  fieldGroup: { marginBottom: Spacing.md },
  label: { color: Colors.text, fontSize: 13, fontWeight: '600', marginBottom: Spacing.xs },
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
  multiline: { minHeight: 76, paddingTop: Spacing.md, textAlignVertical: 'top' },
  optionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.lg },
  option: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  selectedOption: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  optionText: { color: Colors.textSecondary, fontSize: 12 },
  selectedOptionText: { color: Colors.primaryDark, fontWeight: '700' },
  paymentNote: { color: Colors.textSecondary, fontSize: 12, lineHeight: 18, marginBottom: Spacing.md },
});
