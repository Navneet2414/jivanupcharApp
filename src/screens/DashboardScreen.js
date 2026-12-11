import { Feather } from '@expo/vector-icons';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Colors, Spacing } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { InfoCard, PageHeader, PageShell, PrimaryButton, SectionHeader } from '../components/ui';
import { cancelMedicineOrder, fetchPatientActivity } from '../services/patientService';
import { savePaymentInvoice } from '../utils/invoice';
import { openRemoteDocument } from '../utils/documents';

const actions = [
  { title: 'Book appointment', icon: 'user-plus', tab: 'Doctors', color: Colors.primaryLight },
  { title: 'Book lab test', icon: 'activity', tab: 'Tests', color: Colors.accentLight },
  { title: 'Order medicine', icon: 'package', tab: 'Medicines', color: Colors.primaryLight },
  { title: 'Health articles', icon: 'book-open', tab: 'HealthArticles', color: Colors.accentLight },
];

export default function DashboardScreen({ navigation }) {
  const { session } = useAuth();
  const user = session?.role === 'user' ? session.user : null;
  const userId = user?.id || user?._id;
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(Boolean(userId));
  const [loadError, setLoadError] = useState('');

  const loadActivity = useCallback(async () => {
    if (!userId || !user) {
      setActivity(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError('');
    try {
      setActivity(await fetchPatientActivity(user));
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }, [user, userId]);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  const openTab = (tab) => navigation.navigate('MainTabs', { screen: tab });

  const cancelOrder = (order) => {
    Alert.alert('Cancel this order?', 'The pharmacy will be notified that you want to cancel.', [
      { text: 'Keep order', style: 'cancel' },
      {
        text: 'Cancel order',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelMedicineOrder(order._id);
            await loadActivity();
            Alert.alert('Order cancelled', 'The order cancellation was submitted.');
          } catch (error) {
            Alert.alert('Could not cancel order', error.message);
          }
        },
      },
    ]);
  };

  const openReport = async (url) => {
    try {
      if (!url) throw new Error('No report has been uploaded for this test yet.');
      await openRemoteDocument(url, 'Open lab report', session?.token);
    } catch (error) {
      Alert.alert('Could not open report', error.message);
    }
  };

  const downloadInvoice = async (payment) => {
    try {
      await savePaymentInvoice(payment, user);
    } catch (error) {
      Alert.alert('Could not create invoice', error.message);
    }
  };

  return (
    <PageShell>
      <PageHeader
        navigation={navigation}
        eyebrow={user ? 'YOUR ACCOUNT' : 'JIVAN UPCHAR'}
        title={user ? `Hello, ${user.name || 'Patient'}` : 'Patient dashboard'}
        subtitle="Appointments, tests, orders, and payment history."
      />

      <SectionHeader
        title="Quick actions"
        action={user ? 'My bookings' : undefined}
        onAction={() => navigation.navigate('MyBookings')}
      />
      {actions.map((action) => (
        <Pressable
          key={action.tab}
          accessibilityRole="button"
          onPress={() => openTab(action.tab)}
          style={({ pressed }) => [styles.actionCard, pressed && styles.pressed]}
        >
          <View style={[styles.iconWrap, { backgroundColor: action.color }]}>
            <Feather name={action.icon} size={20} color={Colors.primary} />
          </View>
          <Text style={styles.actionTitle}>{action.title}</Text>
          <Feather name="arrow-up-right" size={18} color={Colors.textLight} />
        </Pressable>
      ))}

      {!user ? (
        <InfoCard style={styles.emptyCard}>
          <Feather name="user" size={24} color={Colors.primary} />
          <Text style={styles.cardTitle}>Sign in to see your activity</Text>
          <Text style={styles.body}>Your appointments, lab reports, medicine orders, and payments appear here.</Text>
          <PrimaryButton title="Sign in as patient" onPress={() => navigation.navigate('Login', { role: 'user' })} />
        </InfoCard>
      ) : loading ? (
        <InfoCard style={styles.emptyCard}>
          <ActivityIndicator color={Colors.primary} />
          <Text style={styles.body}>Loading your account activity…</Text>
        </InfoCard>
      ) : loadError ? (
        <InfoCard style={styles.emptyCard}>
          <Text style={styles.errorText}>{loadError}</Text>
          <PrimaryButton title="Retry" onPress={loadActivity} compact />
        </InfoCard>
      ) : (
        <>
          <SectionHeader title="Doctor appointments" action={`${activity.appointments.length} total`} />
          {activity.appointments.length ? activity.appointments.slice(0, 3).map((appointment) => (
            <InfoCard key={appointment._id} style={styles.activityCard}>
              <View style={styles.activityIcon}><Feather name="user" size={17} color={Colors.primary} /></View>
              <View style={styles.activityInfo}>
                <Text style={styles.cardTitle}>{appointment.doctorName || 'Doctor appointment'}</Text>
                <Text style={styles.body}>{appointment.appointmentDate} · {appointment.appointmentTime}</Text>
                <Text style={styles.status}>{appointment.status || 'Requested'}</Text>
              </View>
            </InfoCard>
          )) : <InfoCard><Text style={styles.body}>No doctor appointments yet.</Text></InfoCard>}

          <SectionHeader title="Lab tests and reports" action={`${activity.labBookings.length} total`} />
          {activity.labBookings.length ? activity.labBookings.slice(0, 3).map((booking) => (
            <InfoCard key={booking._id} style={styles.activityCard}>
              <View style={styles.activityIcon}><Feather name="activity" size={17} color={Colors.accent} /></View>
              <View style={styles.activityInfo}>
                <Text style={styles.cardTitle}>{booking.testName}</Text>
                <Text style={styles.body}>{booking.bookingDate} · {booking.bookingTime}</Text>
                <Text style={styles.status}>{booking.status} · ₹{booking.totalAmount}</Text>
              </View>
              {booking.reportUrl ? (
                <Pressable accessibilityRole="button" onPress={() => openReport(booking.reportUrl)} style={styles.smallAction}>
                  <Text style={styles.smallActionText}>Report</Text>
                </Pressable>
              ) : null}
            </InfoCard>
          )) : <InfoCard><Text style={styles.body}>No lab tests booked yet.</Text></InfoCard>}

          <SectionHeader title="Medicine orders" action={`${activity.medicineOrders.length} total`} />
          {activity.medicineOrders.length ? activity.medicineOrders.slice(0, 3).map((order) => (
            <InfoCard key={order._id} style={styles.orderCard}>
              <View style={styles.activityCard}>
                <View style={styles.activityIcon}><Feather name="package" size={17} color={Colors.primary} /></View>
                <View style={styles.activityInfo}>
                  <Text style={styles.cardTitle}>{order.orderId || 'Medicine order'}</Text>
                  <Text style={styles.body}>{order.items?.map((item) => item.name).join(', ') || order.storeName}</Text>
                  <Text style={styles.status}>{order.orderStatus} · {order.paymentStatus} · ₹{order.totalAmount}</Text>
                  {order.deliveryAgent?.trackingId ? (
                    <Text style={styles.body}>Tracking: {order.deliveryAgent.trackingId} · {order.deliveryAgent.estimatedTime}</Text>
                  ) : null}
                </View>
              </View>
              {['placed', 'confirmed'].includes(order.orderStatus) ? (
                <Pressable accessibilityRole="button" onPress={() => cancelOrder(order)} style={styles.cancelButton}>
                  <Text style={styles.cancelText}>Cancel order</Text>
                </Pressable>
              ) : null}
            </InfoCard>
          )) : <InfoCard><Text style={styles.body}>No medicine orders yet.</Text></InfoCard>}

          <SectionHeader title="Recent payments" action={`${activity.payments.length} total`} />
          {activity.payments.length ? activity.payments.slice(0, 3).map((payment) => (
            <InfoCard key={payment._id} style={styles.paymentCard}>
              {String(payment.status || '').toLowerCase() === 'paid' ? (
                <Pressable accessibilityRole="button" accessibilityLabel="Download invoice PDF" onPress={() => downloadInvoice(payment)} style={styles.invoiceTopButton}>
                  <Feather name="download" size={17} color={Colors.primary} />
                </Pressable>
              ) : null}
              <View style={styles.activityCard}>
                <View style={styles.activityIcon}><Feather name="credit-card" size={17} color={Colors.star} /></View>
                <View style={styles.activityInfo}>
                  <Text style={styles.cardTitle}>{payment.serviceType || 'Healthcare service'}</Text>
                  <Text style={styles.body}>₹{payment.amount} · {payment.status}</Text>
                  <Text style={styles.body}>{payment.createdAt ? new Date(payment.createdAt).toLocaleDateString() : ''}</Text>
                </View>
              </View>
            </InfoCard>
          )) : <InfoCard><Text style={styles.body}>No payments recorded yet.</Text></InfoCard>}
        </>
      )}
    </PageShell>
  );
}

const styles = StyleSheet.create({
  actionCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
    minHeight: 65,
    padding: Spacing.md,
  },
  iconWrap: { alignItems: 'center', borderRadius: 12, height: 42, justifyContent: 'center', width: 42 },
  actionTitle: { color: Colors.text, flex: 1, fontSize: 14, fontWeight: '600' },
  emptyCard: { alignItems: 'center', gap: Spacing.sm, padding: Spacing.xl },
  cardTitle: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  body: { color: Colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 4 },
  errorText: { color: Colors.error, fontSize: 12, textAlign: 'center' },
  activityCard: { alignItems: 'center', flexDirection: 'row', gap: Spacing.md },
  activityIcon: { alignItems: 'center', backgroundColor: Colors.primaryLight, borderRadius: 12, height: 40, justifyContent: 'center', width: 40 },
  activityInfo: { flex: 1 },
  status: { color: Colors.primary, fontSize: 11, fontWeight: '700', marginTop: 5, textTransform: 'capitalize' },
  orderCard: { marginBottom: Spacing.sm },
  paymentCard: { gap: Spacing.sm, marginBottom: Spacing.sm, paddingTop: 32, position: 'relative' },
  invoiceTopButton: { alignItems: 'center', alignSelf: 'flex-end', backgroundColor: Colors.primaryLight, borderRadius: 10, height: 36, justifyContent: 'center', position: 'absolute', right: Spacing.md, top: Spacing.md, width: 36, zIndex: 1 },
  invoiceButton: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: Colors.primaryLight, borderRadius: 10, flexDirection: 'row', gap: Spacing.sm, minHeight: 40, paddingHorizontal: Spacing.md },
  invoiceText: { color: Colors.primaryDark, fontSize: 12, fontWeight: '700' },
  smallAction: { backgroundColor: Colors.primaryLight, borderRadius: 9, paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs },
  smallActionText: { color: Colors.primary, fontSize: 11, fontWeight: '700' },
  cancelButton: { alignSelf: 'flex-end', marginTop: Spacing.sm, padding: Spacing.xs },
  cancelText: { color: Colors.error, fontSize: 12, fontWeight: '700' },
  pressed: { opacity: 0.78 },
});
