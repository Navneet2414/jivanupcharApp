import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import BottomSheetModal from '../components/BottomSheetModal';
import { InfoCard, PageHeader, PageShell, PrimaryButton, SectionHeader } from '../components/ui';
import { Colors, Spacing } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { fetchPatientActivity } from '../services/patientService';
import { localizeCity, localizeDoctor, localizeSpecialization } from '../utils/hindiContent';
import { saveAppointmentSlip, saveLabBookingSlip, saveMedicineOrderSlip } from '../utils/invoice';
import { openRemoteDocument } from '../utils/documents';

const filters = [
  { key: 'all', title: 'All' },
  { key: 'appointments', title: 'Doctors' },
  { key: 'labs', title: 'Lab tests' },
  { key: 'medicines', title: 'Medicines' },
];

export default function MyBookingsScreen({ navigation, route }) {
  const { session } = useAuth();
  const { language } = useLanguage();
  const user = session?.role === 'user' ? session.user : null;
  const [activity, setActivity] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState(route.params?.filter || 'all');
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [downloadingSlip, setDownloadingSlip] = useState(false);
  const detailsScrollOffsetRef = useRef(0);
  const [loading, setLoading] = useState(Boolean(user));
  const [error, setError] = useState('');

  const loadBookings = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      setActivity(await fetchPatientActivity(user));
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadBookings();
    }, [loadBookings]),
  );
  useEffect(() => {
    const requestedFilter = route.params?.filter;
    if (filters.some((filter) => filter.key === requestedFilter)) {
      setSelectedFilter(requestedFilter);
    }
  }, [route.params?.filter]);

  const totalCount = useMemo(() => activity
    ? activity.appointments.length + activity.labBookings.length + activity.medicineOrders.length
    : 0, [activity]);

  const runSlipDownload = async (task, closeModalFirst = false) => {
    if (downloadingSlip) return;
    if (closeModalFirst) {
      setSelectedAppointment(null);
      await new Promise((resolve) => setTimeout(resolve, 220));
    }
    setDownloadingSlip(true);
    try {
      await task();
    } catch (slipError) {
      Alert.alert(
        language === 'hi' ? 'पर्ची डाउनलोड नहीं हो सकी' : 'Could not create PDF slip',
        slipError?.message || 'Unable to generate PDF.',
      );
    } finally {
      setDownloadingSlip(false);
    }
  };

  const downloadAppointmentSlip = (appointment, closeModalFirst = false) => {
    if (!appointment) return;
    const displayDoc = localizeDoctor({ name: appointment.doctorName, specialization: appointment.specialization }, language);
    return runSlipDownload(
      () => saveAppointmentSlip(
        {
          ...appointment,
          doctorName: displayDoc.name || appointment.doctorName,
          specialization: displayDoc.specialization || appointment.specialization,
          doctorCity: localizeCity(appointment.doctorCity, language),
        },
        user,
        language,
      ),
      closeModalFirst,
    );
  };

  const downloadLabSlip = (booking) => {
    if (!booking) return;
    return runSlipDownload(() => saveLabBookingSlip(booking, user, language));
  };

  const downloadMedicineSlip = (order) => {
    if (!order) return;
    return runSlipDownload(() => saveMedicineOrderSlip(order, user, language));
  };

  const openReport = async (url) => {
    try {
      await openRemoteDocument(url, 'Open lab report', session?.token);
    } catch (error) {
      Alert.alert('Could not open report', error.message);
    }
  };

  const showSection = (key) => selectedFilter === 'all' || selectedFilter === key;

  return (
    <PageShell>
      <PageHeader
        navigation={navigation}
        eyebrow="YOUR ACTIVITY"
        title="My bookings"
        subtitle="All your doctor visits, lab tests, medicine orders, and payment receipts."
      />

      {user ? (
        <View style={styles.filterRow}>
          {filters.map((filter) => {
            const selected = selectedFilter === filter.key;
            return (
              <Pressable
                key={filter.key}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setSelectedFilter(filter.key)}
                style={[styles.filterChip, selected && styles.filterChipSelected]}
              >
                <Text style={[styles.filterText, selected && styles.filterTextSelected]}>{filter.title}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {loading ? (
        <InfoCard style={styles.stateCard}><ActivityIndicator color={Colors.primary} /><Text style={styles.body}>Loading your bookings…</Text></InfoCard>
      ) : !user ? (
        <InfoCard style={styles.stateCard}>
          <Feather name="user" size={25} color={Colors.primary} />
          <Text style={styles.cardTitle}>Sign in to see your bookings</Text>
          <Text style={styles.body}>Your appointments, tests, orders, and payment invoices will be listed here.</Text>
          <PrimaryButton title="Sign in as member" onPress={() => navigation.navigate('Login', { role: 'user' })} />
        </InfoCard>
      ) : error ? (
        <InfoCard style={styles.stateCard}>
          <Text style={styles.error}>{error}</Text>
          <PrimaryButton title="Try again" compact onPress={loadBookings} />
        </InfoCard>
      ) : (
        <>
          <Text style={styles.resultCount}>{totalCount} records</Text>
          {showSection('appointments') ? (
            <>
              <SectionHeader title={language === 'hi' ? 'डॉक्टर अपॉइंटमेंट' : 'Doctor appointments'} action={`${activity.appointments.length}`} />
              {activity.appointments.length ? activity.appointments.map((appointment) => {
                const rawDocName = appointment.doctorName || appointment.doctorId?.name || 'Doctor appointment';
                const displayDocName = localizeDoctor({ name: rawDocName }, language).name;
                const displaySpec = appointment.specialization && appointment.specialization !== 'N/A'
                  ? localizeSpecialization(appointment.specialization, language)
                  : '';
                const statusKey = String(appointment.status || 'confirmed').toLowerCase();
                const statusLabel = statusKey === 'cancelled'
                  ? (language === 'hi' ? 'रद्द' : 'Cancelled')
                  : statusKey === 'completed'
                    ? (language === 'hi' ? 'पूर्ण' : 'Completed')
                    : (language === 'hi' ? 'पुष्ट (कन्फर्म)' : 'Confirmed');
                return (
                <Pressable
                  key={appointment._id}
                  accessibilityRole="button"
                  accessibilityLabel={`View details for ${displayDocName}`}
                  onPress={() => setSelectedAppointment(appointment)}
                  style={({ pressed }) => [styles.appointmentPressable, pressed && styles.pressed]}
                >
                  <InfoCard style={styles.appointmentCard}>
                    <View style={styles.recordIcon}><Feather name="user" size={18} color={Colors.primary} /></View>
                    <View style={styles.recordInfo}>
                      <Text style={styles.cardTitle}>{displayDocName}</Text>
                      {displaySpec ? <Text style={styles.specText}>{displaySpec}</Text> : null}
                      {appointment.appointmentDate ? (
                        <Text style={styles.body}>
                          {appointment.appointmentDate}
                          {appointment.consultationType ? ` · ${appointment.consultationType}` : ''}
                        </Text>
                      ) : null}
                      <View style={styles.statusRow}>
                        <View style={styles.statusBadge}>
                          <Text style={styles.statusBadgeText}>{statusLabel}</Text>
                        </View>
                        {appointment.consultationFee > 0 ? (
                          <Text style={styles.feeTag}>₹{appointment.consultationFee}</Text>
                        ) : null}
                      </View>
                    </View>
                    <View style={styles.cardActions}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={language === 'hi' ? 'अपॉइंटमेंट पर्ची डाउनलोड करें' : 'Download appointment slip'}
                        hitSlop={8}
                        onPress={(e) => {
                          e.stopPropagation?.();
                          downloadAppointmentSlip(appointment);
                        }}
                        style={styles.slipIconButton}
                      >
                        <Feather name="download" size={16} color={Colors.primary} />
                      </Pressable>
                      <Feather name="chevron-right" size={18} color={Colors.textLight} />
                    </View>
                  </InfoCard>
                </Pressable>
                );
              }) : <EmptyRecord text={language === 'hi' ? 'अभी कोई डॉक्टर अपॉइंटमेंट नहीं है।' : 'No doctor appointments yet.'} />}
            </>
          ) : null}

          {showSection('labs') ? (
            <>
              <SectionHeader title={language === 'hi' ? 'लैब जांच' : 'Lab tests'} action={`${activity.labBookings.length}`} />
              {activity.labBookings.length ? activity.labBookings.map((booking) => (
                <InfoCard key={booking._id} style={styles.recordCard}>
                  <View style={[styles.recordIcon, styles.labIcon]}><Feather name="activity" size={18} color={Colors.accent} /></View>
                  <View style={styles.recordInfo}>
                    <Text style={styles.cardTitle}>{booking.testName}</Text>
                    <Text style={styles.body}>{[booking.bookingDate, booking.bookingTime].filter(Boolean).join(' · ')}</Text>
                    <Text style={styles.body}>{booking.status} · {booking.paymentStatus} · ₹{booking.totalAmount}</Text>
                    {booking.reportUrl ? (
                      <Pressable accessibilityRole="link" onPress={() => openReport(booking.reportUrl)}>
                        <Text style={styles.inlineAction}>{language === 'hi' ? 'रिपोर्ट खोलें' : 'Open report'}</Text>
                      </Pressable>
                    ) : null}
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={language === 'hi' ? 'लैब पर्ची डाउनलोड करें' : 'Download lab slip PDF'}
                    hitSlop={8}
                    onPress={() => downloadLabSlip(booking)}
                    style={styles.slipIconButton}
                  >
                    <Feather name="download" size={16} color={Colors.primary} />
                  </Pressable>
                </InfoCard>
              )) : <EmptyRecord text={language === 'hi' ? 'अभी कोई लैब जांच बुक नहीं है।' : 'No lab tests booked yet.'} />}
            </>
          ) : null}

          {showSection('medicines') ? (
            <>
              <SectionHeader title={language === 'hi' ? 'दवाई ऑर्डर' : 'Medicine orders'} action={`${activity.medicineOrders.length}`} />
              {activity.medicineOrders.length ? activity.medicineOrders.map((order) => (
                <InfoCard key={order._id} style={styles.recordCard}>
                  <View style={styles.recordIcon}><Feather name="package" size={18} color={Colors.primary} /></View>
                  <View style={styles.recordInfo}>
                    <Text style={styles.cardTitle}>{order.orderId || (language === 'hi' ? 'दवाई ऑर्डर' : 'Medicine order')}</Text>
                    <Text style={styles.body}>{order.items?.map((item) => item.name).join(', ') || order.storeName}</Text>
                    <Text style={styles.body}>{order.orderStatus} · {order.paymentStatus} · ₹{order.totalAmount}</Text>
                    {order.deliveryAgent?.trackingId ? <Text style={styles.body}>Tracking: {order.deliveryAgent.trackingId}</Text> : null}
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={language === 'hi' ? 'ऑर्डर पर्ची डाउनलोड करें' : 'Download medicine slip PDF'}
                    hitSlop={8}
                    onPress={() => downloadMedicineSlip(order)}
                    style={styles.slipIconButton}
                  >
                    <Feather name="download" size={16} color={Colors.primary} />
                  </Pressable>
                </InfoCard>
              )) : <EmptyRecord text={language === 'hi' ? 'अभी कोई दवाई ऑर्डर नहीं है।' : 'No medicine orders yet.'} />}
            </>
          ) : null}


        </>
      )}

      <BottomSheetModal
        visible={Boolean(selectedAppointment)}
        onClose={() => {
          detailsScrollOffsetRef.current = 0;
          setSelectedAppointment(null);
        }}
        title={language === 'hi' ? 'अपॉइंटमेंट विवरण' : 'Appointment Details'}
        subtitle={selectedAppointment ? localizeDoctor({ name: selectedAppointment.doctorName }, language).name : ''}
        maxHeight="82%"
        scrollOffsetRef={detailsScrollOffsetRef}
      >
        {selectedAppointment ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.modalScroll}
            onScroll={(e) => {
              detailsScrollOffsetRef.current = e.nativeEvent.contentOffset.y;
            }}
            scrollEventThrottle={16}
          >
            <View style={styles.detailBox}>
              <DetailRow
                label={language === 'hi' ? 'डॉक्टर' : 'Doctor'}
                value={localizeDoctor({ name: selectedAppointment.doctorName }, language).name}
              />
              {selectedAppointment.specialization && selectedAppointment.specialization !== 'N/A' ? (
                <DetailRow
                  label={language === 'hi' ? 'विशेषज्ञता' : 'Specialization'}
                  value={localizeSpecialization(selectedAppointment.specialization, language)}
                />
              ) : null}
              <DetailRow
                label={language === 'hi' ? 'तारीख' : 'Date'}
                value={selectedAppointment.appointmentDate || '—'}
              />
              <DetailRow
                label={language === 'hi' ? 'सदस्य' : 'Member'}
                value={selectedAppointment.patientName || user?.name || '—'}
              />
              {selectedAppointment.patientAge ? (
                <DetailRow
                  label={language === 'hi' ? 'उम्र' : 'Age'}
                  value={`${selectedAppointment.patientAge} ${language === 'hi' ? 'वर्ष' : 'yrs'}`}
                />
              ) : null}
              <DetailRow
                label={language === 'hi' ? 'परामर्श प्रकार' : 'Consultation'}
                value={selectedAppointment.consultationType || 'Clinic Visit'}
              />
              <DetailRow
                label={language === 'hi' ? 'शुल्क' : 'Fee'}
                value={selectedAppointment.consultationFee > 0 ? `₹${selectedAppointment.consultationFee}` : (language === 'hi' ? 'क्लिनिक पर देय' : 'Pay at clinic')}
              />
              <DetailRow
                label={language === 'hi' ? 'स्थिति' : 'Status'}
                value={String(selectedAppointment.status || 'confirmed').toLowerCase() === 'cancelled'
                  ? (language === 'hi' ? 'रद्द' : 'Cancelled')
                  : String(selectedAppointment.status || 'confirmed').toLowerCase() === 'completed'
                    ? (language === 'hi' ? 'पूर्ण' : 'Completed')
                    : (language === 'hi' ? 'पुष्ट (Confirmed)' : 'Confirmed')}
              />
              {selectedAppointment.symptoms ? (
                <DetailRow
                  label={language === 'hi' ? 'लक्षण' : 'Symptoms'}
                  value={selectedAppointment.symptoms}
                />
              ) : null}
            </View>
            <PrimaryButton
              title={downloadingSlip
                ? (language === 'hi' ? 'पर्ची बन रही है…' : 'Generating slip PDF…')
                : (language === 'hi' ? 'अपॉइंटमेंट पर्ची डाउनलोड करें (PDF)' : 'Download Appointment Slip (PDF)')}
              icon="download"
              onPress={() => downloadAppointmentSlip(selectedAppointment, true)}
              disabled={downloadingSlip}
            />
          </ScrollView>
        ) : null}
      </BottomSheetModal>
    </PageShell>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function EmptyRecord({ text }) {
  return <InfoCard style={styles.emptyRecord}><Text style={styles.body}>{text}</Text></InfoCard>;
}

const styles = StyleSheet.create({
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.sm },
  filterChip: { backgroundColor: Colors.surface, borderColor: Colors.border, borderRadius: 99, borderWidth: 1, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  filterChipSelected: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  filterText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600' },
  filterTextSelected: { color: Colors.primaryDark },
  resultCount: { color: Colors.textLight, fontSize: 12, marginTop: Spacing.xs },
  stateCard: { alignItems: 'center', gap: Spacing.md },
  appointmentPressable: { marginBottom: Spacing.sm },
  appointmentCard: { alignItems: 'center', flexDirection: 'row', gap: Spacing.md },
  recordCard: { alignItems: 'flex-start', flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.sm },
  specText: { color: Colors.primary, fontSize: 12, fontWeight: '600', marginTop: 2 },
  statusRow: { alignItems: 'center', flexDirection: 'row', gap: Spacing.sm, marginTop: 6 },
  statusBadge: { backgroundColor: Colors.accentLight, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  statusBadgeText: { color: Colors.accent, fontSize: 11, fontWeight: '700' },
  feeTag: { color: Colors.textSecondary, fontSize: 12, fontWeight: '700' },
  cardActions: { alignItems: 'center', flexDirection: 'row', gap: Spacing.xs },
  slipIconButton: { alignItems: 'center', backgroundColor: Colors.primaryLight, borderRadius: 10, height: 34, justifyContent: 'center', width: 34 },
  modalScroll: { maxHeight: 420 },
  detailBox: { backgroundColor: Colors.background, borderColor: Colors.border, borderRadius: 14, borderWidth: 1, marginBottom: Spacing.lg, overflow: 'hidden' },
  detailRow: { borderBottomColor: Colors.border, borderBottomWidth: 1, flexDirection: 'row', gap: Spacing.md, justifyContent: 'space-between', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm + 2 },
  detailLabel: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600' },
  detailValue: { color: Colors.text, flex: 1, fontSize: 13, fontWeight: '700', textAlign: 'right' },
  pressed: { opacity: 0.78 },
  recordIcon: { alignItems: 'center', backgroundColor: Colors.primaryLight, borderRadius: 13, height: 42, justifyContent: 'center', width: 42 },
  labIcon: { backgroundColor: Colors.accentLight },
  paymentIcon: { backgroundColor: Colors.starLight },
  recordInfo: { flex: 1 },
  cardTitle: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  body: { color: Colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 4 },
  status: { color: Colors.primary, fontSize: 11, fontWeight: '700', marginTop: 5, textTransform: 'capitalize' },
  paymentCard: { gap: Spacing.md, marginBottom: Spacing.sm, paddingTop: 32, position: 'relative' },
  invoiceTopButton: { alignItems: 'center', backgroundColor: Colors.primaryLight, borderRadius: 10, height: 36, justifyContent: 'center', position: 'absolute', right: Spacing.md, top: Spacing.md, width: 36, zIndex: 1 },
  paymentAmount: { color: Colors.primaryDark, fontSize: 13, fontWeight: '700', marginTop: 4 },
  invoiceButton: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: Colors.primaryLight, borderRadius: 11, flexDirection: 'row', gap: Spacing.sm, minHeight: 42, paddingHorizontal: Spacing.md },
  invoiceText: { color: Colors.primaryDark, fontSize: 12, fontWeight: '700' },
  inlineAction: { color: Colors.primary, fontSize: 12, fontWeight: '700', marginTop: 7 },
  emptyRecord: { paddingVertical: Spacing.md },
  error: { color: Colors.error, fontSize: 13, textAlign: 'center' },
});
