import { Feather } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors, Spacing } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import DateTimeSlotPicker, { getDefaultDateAndTime } from '../components/DateTimeSlotPicker';
import { PageHeader, PageShell, PrimaryButton } from '../components/ui';
import { bookDoctorAppointment } from '../services/accountService';
import { localizeDoctor } from '../utils/hindiContent';

const genders = [
  { key: 'Male', en: 'Male', hi: 'पुरुष' },
  { key: 'Female', en: 'Female', hi: 'महिला' },
  { key: 'Other', en: 'Other', hi: 'अन्य' },
];
const consultationTypes = [
  { labelEn: 'Clinic visit', labelHi: 'क्लिनिक विज़िट', value: 'Clinic Visit' },
  { labelEn: 'Video call', labelHi: 'वीडियो कॉल', value: 'Video Call' },
];

const TIME_SLOTS = [
  { label: '09:30 AM', hour: 9, minute: 30 },
  { label: '10:00 AM', hour: 10, minute: 0 },
  { label: '10:30 AM', hour: 10, minute: 30 },
  { label: '11:00 AM', hour: 11, minute: 0 },
  { label: '11:30 AM', hour: 11, minute: 30 },
  { label: '12:00 PM', hour: 12, minute: 0 },
  { label: '02:00 PM', hour: 14, minute: 0 },
  { label: '02:30 PM', hour: 14, minute: 30 },
  { label: '03:00 PM', hour: 15, minute: 0 },
  { label: '04:00 PM', hour: 16, minute: 0 },
  { label: '05:00 PM', hour: 17, minute: 0 },
  { label: '06:00 PM', hour: 18, minute: 0 },
];

function formatDateValue(date) {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatDateDisplay(date, language) {
  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthsHi = ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'];
  const month = (language === 'hi' ? monthsHi : monthsEn)[date.getMonth()];
  return `${date.getDate()} ${month}`;
}

export default function BookAppointmentScreen({ navigation, route }) {
  const { session } = useAuth();
  const { language } = useLanguage();
  const doctor = route.params?.doctor;
  const displayDoctor = localizeDoctor(doctor, language);

  const dateOptions = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    return [
      {
        key: 'today',
        title: language === 'hi' ? 'आज' : 'Today',
        subtitle: formatDateDisplay(today, language),
        value: formatDateValue(today),
        isToday: true,
      },
      {
        key: 'tomorrow',
        title: language === 'hi' ? 'कल' : 'Tomorrow',
        subtitle: formatDateDisplay(tomorrow, language),
        value: formatDateValue(tomorrow),
        isToday: false,
      },
    ];
  }, [language]);

  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
  const hasTodaySlots = TIME_SLOTS.some((slot) => slot.hour * 60 + slot.minute > nowMinutes + 15);

  const [patientName, setPatientName] = useState(String(session?.user?.name ?? ''));
  const [patientAge, setPatientAge] = useState('');
  const [patientNumber, setPatientNumber] = useState(String(session?.user?.phone ?? ''));
  const [patientGender, setPatientGender] = useState('Male');
  const [consultationType, setConsultationType] = useState('Clinic Visit');
  const defaultSchedule = getDefaultDateAndTime('DD/MM/YYYY');
  const [appointmentDate, setAppointmentDate] = useState(defaultSchedule.date);
  const [symptoms, setSymptoms] = useState('');
  const [formError, setFormError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedIsToday = appointmentDate === dateOptions[0].value;

  const isSlotDisabled = (slot) => {
    if (!selectedIsToday) return false;
    const current = new Date();
    const currentMins = current.getHours() * 60 + current.getMinutes();
    return slot.hour * 60 + slot.minute <= currentMins + 15;
  };

  const handleSelectDate = (option) => {
    setAppointmentDate(option.value);
    if (option.isToday) {
      const current = new Date();
      const currentMins = current.getHours() * 60 + current.getMinutes();
      const currentSlot = TIME_SLOTS.find((s) => s.label === appointmentTime);
      if (currentSlot && currentSlot.hour * 60 + currentSlot.minute <= currentMins + 15) {
        const nextValid = TIME_SLOTS.find((s) => s.hour * 60 + s.minute > currentMins + 15);
        setAppointmentTime(nextValid ? nextValid.label : '');
      }
    } else if (!appointmentTime) {
      setAppointmentTime(TIME_SLOTS[0].label);
    }
  };

  if (!doctor) {
    return (
      <PageShell>
        <PageHeader
          navigation={navigation}
          eyebrow={language === 'hi' ? 'अपॉइंटमेंट' : 'APPOINTMENT'}
          title={language === 'hi' ? 'डॉक्टर नहीं चुना गया' : 'Doctor not selected'}
        />
        <Text style={styles.helper}>
          {language === 'hi' ? 'अपॉइंटमेंट बुक करने से पहले डॉक्टर चुनें।' : 'Choose a doctor before booking an appointment.'}
        </Text>
      </PageShell>
    );
  }

  const submitBooking = async () => {
    if (!session || session.role !== 'user') {
      navigation.navigate('Login', { role: 'user', doctor });
      return;
    }

    const userId = session.user.id || session.user._id;
    if (!userId) {
      Alert.alert(
        language === 'hi' ? 'खाते की जानकारी उपलब्ध नहीं' : 'Account details missing',
        language === 'hi' ? 'अपॉइंटमेंट बुक करने से पहले फिर से लॉग इन करें।' : 'Sign in again before booking an appointment.',
      );
      return;
    }

    const cleanName = String(patientName ?? '').trim();
    const cleanAge = String(patientAge ?? '').trim();
    const cleanPhone = String(patientNumber ?? '').trim();

    const missing = [];
    if (!cleanName) missing.push(language === 'hi' ? 'पूरा नाम' : 'Full name');
    if (!cleanAge) missing.push(language === 'hi' ? 'उम्र' : 'Age');
    if (!cleanPhone) missing.push(language === 'hi' ? 'मोबाइल नंबर' : 'Phone number');
    if (!appointmentDate) missing.push(language === 'hi' ? 'अपॉइंटमेंट की तारीख' : 'Appointment date');

    if (missing.length > 0) {
      const message = language === 'hi'
        ? `कृपया यह जानकारी भरें: ${missing.join(', ')}`
        : `Please fill in: ${missing.join(', ')}`;
      setFormError(message);
      Alert.alert(
        language === 'hi' ? 'फ़ॉर्म पूरा करें' : 'Complete the form',
        message,
        [{ text: language === 'hi' ? 'ठीक है' : 'OK' }],
      );
      return;
    }
    setFormError('');

    const age = Number(cleanAge);
    if (!Number.isInteger(age) || age < 1 || age > 120) {
      Alert.alert(
        language === 'hi' ? 'उम्र जांचें' : 'Check patient age',
        language === 'hi' ? '1 से 120 के बीच सही उम्र दर्ज करें।' : 'Enter a valid age between 1 and 120.',
      );
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length !== 10) {
      Alert.alert(
        language === 'hi' ? 'फ़ोन नंबर जांचें' : 'Check phone number',
        language === 'hi' ? '10 अंकों का सही मोबाइल नंबर दर्ज करें।' : 'Enter a valid 10-digit Indian mobile number.',
      );
      return;
    }

    setSubmitting(true);
    try {
      await bookDoctorAppointment({
        doctorId: doctor._id || doctor.id,
        userId,
        patientName: cleanName,
        patientAge: age,
        consultationType,
        countryCode: '+91',
        patientNumber: cleanPhone.replace(/\D/g, ''),
        symptoms: symptoms.trim(),
        appointmentDate,
        appointmentTime: 'Walk-in',
        patientGender,
        status: 'confirmed',
        paymentStatus: 'unpaid',
        paymentMethod: 'cash',
        paymentAmount: doctor.fee || 0,
      }, session.token);

      setConfirmation({
        doctorName: displayDoctor.name,
        specialization: displayDoctor.specialization,
        date: appointmentDate,
        patientName: cleanName,
      });
    } catch (error) {
      Alert.alert(language === 'hi' ? 'बुकिंग विफल रही' : 'Booking failed', error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const field = (label, value, onChangeText, options = {}) => (
    <View style={styles.fieldGroup} key={label}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        keyboardType={options.keyboardType || 'default'}
        multiline={options.multiline}
        onChangeText={onChangeText}
        placeholder={options.placeholder || label}
        placeholderTextColor={Colors.textLight}
        style={[styles.input, options.multiline && styles.multiline]}
        value={value}
      />
    </View>
  );

  return (
    <PageShell footer={(
      <PrimaryButton
        title={submitting
          ? (language === 'hi' ? 'बुकिंग हो रही है…' : 'Confirming booking…')
          : (language === 'hi' ? 'अपॉइंटमेंट बुक करें' : 'Confirm appointment')}
        onPress={submitBooking}
        disabled={submitting}
      />
    )}>
      <PageHeader
        navigation={navigation}
        eyebrow={language === 'hi' ? 'अपॉइंटमेंट बुक करें' : 'BOOK APPOINTMENT'}
        title={language === 'hi' ? 'डॉक्टर से मिलने की तारीख चुनें' : 'Book a visit'}
        subtitle={language === 'hi' ? 'केवल आज या कल की तारीख चुन सकते हैं।' : 'Select today or tomorrow for your appointment.'}
      />
      <View style={styles.doctorSummary}>
        <Text style={styles.doctorName}>{displayDoctor.name}</Text>
        <Text style={styles.doctorSpecialty}>{displayDoctor.specialization}</Text>
        <Text style={styles.doctorFee}>
          {language === 'hi' ? 'परामर्श शुल्क' : 'Consultation fee'} · {doctor.fee > 0 ? `₹${doctor.fee}` : (language === 'hi' ? 'पुष्टि की जाएगी' : 'To be confirmed')}
        </Text>
      </View>

      {formError ? (
        <View style={styles.errorBanner}>
          <Feather name="alert-circle" size={16} color={Colors.error} />
          <Text style={styles.errorBannerText}>{formError}</Text>
        </View>
      ) : null}

      {field(language === 'hi' ? 'पूरा नाम' : 'Full name', patientName, (val) => { setPatientName(val); if (formError) setFormError(''); })}
      {field(language === 'hi' ? 'उम्र' : 'Age', patientAge, (val) => { setPatientAge(val); if (formError) setFormError(''); }, { keyboardType: 'number-pad' })}
      {field(language === 'hi' ? 'मोबाइल नंबर' : 'Phone number', patientNumber, (val) => { setPatientNumber(val); if (formError) setFormError(''); }, { keyboardType: 'phone-pad' })}

      <DateTimeSlotPicker
        datePattern="DD/MM/YYYY"
        dateValue={appointmentDate}
        onChangeDate={setAppointmentDate}
        onChangeTime={() => {}}
        showTime={false}
      />

      {field(language === 'hi' ? 'लक्षण या आने का कारण' : 'Symptoms or reason for visit', symptoms, setSymptoms, { multiline: true })}

      <Text style={styles.fieldLabel}>{language === 'hi' ? 'लिंग' : 'Patient gender'}</Text>
      <View style={styles.optionsRow}>
        {genders.map((gender) => (
          <OptionChip
            key={gender.key}
            label={language === 'hi' ? gender.hi : gender.en}
            selected={patientGender === gender.key}
            onPress={() => setPatientGender(gender.key)}
          />
        ))}
      </View>

      <Text style={styles.fieldLabel}>{language === 'hi' ? 'परामर्श का तरीका' : 'Consultation type'}</Text>
      <View style={styles.optionsRow}>
        {consultationTypes.map((type) => (
          <OptionChip
            key={type.value}
            label={language === 'hi' ? type.labelHi : type.labelEn}
            selected={consultationType === type.value}
            onPress={() => setConsultationType(type.value)}
          />
        ))}
      </View>

      <Text style={styles.paymentNote}>
        {language === 'hi'
          ? 'परामर्श शुल्क क्लिनिक में या विज़िट के समय देय होगा।'
          : 'Consultation fee is payable at the clinic or during your visit.'}
      </Text>

      <Modal
        animationType="fade"
        transparent
        visible={Boolean(confirmation)}
        onRequestClose={() => setConfirmation(null)}
      >
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmCard}>
            <View style={styles.confirmBadge}>
              <Feather name="check-circle" size={34} color={Colors.accent} />
            </View>
            <Text style={styles.confirmTitle}>
              {language === 'hi' ? 'अपॉइंटमेंट कन्फर्म हो गया!' : 'Appointment Confirmed!'}
            </Text>
            <Text style={styles.confirmMessage}>
              {language === 'hi'
                ? `${confirmation?.doctorName} के साथ आपका अपॉइंटमेंट सफलतापूर्वक बुक हो गया है।`
                : `Your appointment with ${confirmation?.doctorName} has been successfully confirmed.`}
            </Text>
            <View style={styles.confirmDetails}>
              <View style={styles.confirmRow}>
                <Text style={styles.confirmLabel}>{language === 'hi' ? 'डॉक्टर' : 'Doctor'}</Text>
                <Text style={styles.confirmValue}>{confirmation?.doctorName}</Text>
              </View>
              {confirmation?.specialization ? (
                <View style={styles.confirmRow}>
                  <Text style={styles.confirmLabel}>{language === 'hi' ? 'विशेषज्ञता' : 'Specialty'}</Text>
                  <Text style={styles.confirmValue}>{confirmation.specialization}</Text>
                </View>
              ) : null}
              <View style={styles.confirmRow}>
                <Text style={styles.confirmLabel}>{language === 'hi' ? 'तारीख' : 'Date'}</Text>
                <Text style={styles.confirmValue}>{confirmation?.date}</Text>
              </View>
              <View style={styles.confirmRow}>
                <Text style={styles.confirmLabel}>{language === 'hi' ? 'सदस्य' : 'Member'}</Text>
                <Text style={styles.confirmValue}>{confirmation?.patientName}</Text>
              </View>
            </View>
            <PrimaryButton
              title={language === 'hi' ? 'मेरी बुकिंग देखें' : 'View My Bookings'}
              onPress={() => {
                setConfirmation(null);
                navigation.navigate('MyBookings', { filter: 'appointments' });
              }}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setConfirmation(null);
                navigation.goBack();
              }}
              style={styles.confirmDoneBtn}
            >
              <Text style={styles.confirmDoneText}>{language === 'hi' ? 'ठीक है' : 'Done'}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
  doctorSummary: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 15,
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
  },
  doctorName: {
    color: Colors.primaryDark,
    fontSize: 16,
    fontWeight: '800',
  },
  doctorSpecialty: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 3,
  },
  doctorFee: {
    color: Colors.accent,
    fontSize: 13,
    fontWeight: '700',
    marginTop: Spacing.sm,
  },
  fieldGroup: {
    marginBottom: Spacing.md,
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
  multiline: {
    minHeight: 78,
    paddingTop: Spacing.md,
    textAlignVertical: 'top',
  },
  dateRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  dateCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    padding: Spacing.md,
  },
  selectedDateCard: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  dateHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  dateTitle: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  selectedDateText: {
    color: Colors.primaryDark,
  },
  dateSubtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  selectedDateSub: {
    color: Colors.primary,
  },
  dateRaw: {
    color: Colors.textLight,
    fontSize: 11,
    marginTop: 2,
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
    marginTop: Spacing.xs,
  },
  timeChip: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  disabledChip: {
    backgroundColor: Colors.background,
    opacity: 0.45,
  },
  disabledChipText: {
    color: Colors.textLight,
    textDecorationLine: 'line-through',
  },
  option: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  selectedOption: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  optionText: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  selectedOptionText: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  paymentNote: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: Spacing.md,
  },
  helper: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  errorBanner: {
    alignItems: 'center',
    backgroundColor: Colors.errorLight,
    borderColor: Colors.errorBorder,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
    padding: Spacing.md,
  },
  errorBannerText: {
    color: Colors.error,
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  confirmOverlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(17, 24, 39, 0.5)',
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  confirmCard: {
    backgroundColor: Colors.surface,
    borderRadius: 22,
    padding: Spacing.xl,
    width: '100%',
  },
  confirmBadge: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: Colors.accentLight,
    borderRadius: 32,
    height: 64,
    justifyContent: 'center',
    marginBottom: Spacing.md,
    width: 64,
  },
  confirmTitle: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  confirmMessage: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    marginTop: Spacing.xs,
    textAlign: 'center',
  },
  confirmDetails: {
    backgroundColor: Colors.background,
    borderColor: Colors.border,
    borderRadius: 14,
    borderWidth: 1,
    gap: Spacing.sm,
    marginVertical: Spacing.lg,
    padding: Spacing.md,
  },
  confirmRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  confirmLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  confirmValue: {
    color: Colors.text,
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
  },
  confirmDoneBtn: {
    alignItems: 'center',
    marginTop: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  confirmDoneText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
});
