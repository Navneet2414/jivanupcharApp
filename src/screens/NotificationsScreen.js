import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import BottomSheetModal from '../components/BottomSheetModal';
import { InfoCard, PageHeader, PageShell, PrimaryButton } from '../components/ui';
import { Colors, Spacing } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { fetchPatientActivity } from '../services/patientService';
import { localizeCity, localizeDoctor, localizeSpecialization } from '../utils/hindiContent';
import { saveAppointmentSlip, saveLabBookingSlip, saveMedicineOrderSlip } from '../utils/invoice';

const DISMISSED_KEY_PREFIX = 'jivanupchar.dismissedNotifications.';

function SwipeableNotificationCard({ item, onDismiss, onPress }) {
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = translateX.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: [0.25, 1, 0.25],
    extrapolate: 'clamp',
  });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.3,
      onMoveShouldSetPanResponderCapture: (_, g) =>
        Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.3,
      onPanResponderMove: (_, g) => {
        translateX.setValue(g.dx);
      },
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) > 95 || Math.abs(g.vx) > 0.6) {
          const toValue = g.dx >= 0 ? 420 : -420;
          Animated.timing(translateX, {
            toValue,
            duration: 180,
            useNativeDriver: true,
          }).start(() => onDismiss(item.id));
        } else {
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 5,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      },
    }),
  ).current;

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[styles.cardWrap, { opacity, transform: [{ translateX }] }]}
    >
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [pressed && styles.pressed]}
      >
        <InfoCard style={styles.card}>
          <View style={[styles.iconWrap, { backgroundColor: item.iconBg }]}>
            <Feather name={item.icon} size={19} color={item.iconColor} />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardSubtitle}>{item.subtitle}</Text>
            {item.meta ? <Text style={styles.cardMeta}>{item.meta}</Text> : null}
          </View>
          <Feather name="chevron-right" size={18} color={Colors.textLight} />
        </InfoCard>
      </Pressable>
    </Animated.View>
  );
}

export default function NotificationsScreen({ navigation }) {
  const { session } = useAuth();
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const user = session?.role === 'user' ? session.user : null;
  const userId = user?.id || user?._id;
  const storageKey = userId ? `${DISMISSED_KEY_PREFIX}${userId}` : '';

  const [activity, setActivity] = useState(null);
  const [dismissedIds, setDismissedIds] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [downloadingSlip, setDownloadingSlip] = useState(false);
  const [loading, setLoading] = useState(Boolean(user));
  const [error, setError] = useState('');
  const detailScrollRef = useRef(0);

  const loadNotifications = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [data, storedDismissed] = await Promise.all([
        fetchPatientActivity(user),
        storageKey ? SecureStore.getItemAsync(storageKey).catch(() => null) : null,
      ]);
      setActivity(data);
      if (storedDismissed) {
        try {
          const parsed = JSON.parse(storedDismissed);
          if (Array.isArray(parsed)) setDismissedIds(parsed);
        } catch {
          // Ignore malformed stored array.
        }
      }
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [storageKey, user]);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications]),
  );

  const notifications = useMemo(() => {
    if (!activity) return [];
    const list = [];

    (activity.appointments || []).forEach((appt) => {
      const id = `appt-${appt._id}`;
      const displayDoc = localizeDoctor(
        { name: appt.doctorName || appt.doctorId?.name || 'Doctor', specialization: appt.specialization },
        language,
      );
      const fee = Number(appt.consultationFee ?? appt.paidAmount ?? 0);
      list.push({
        id,
        type: 'appointments',
        icon: 'calendar',
        iconColor: Colors.primary,
        iconBg: Colors.primaryLight,
        title: isHi ? `डॉक्टर अपॉइंटमेंट बुक: ${displayDoc.name}` : `Appointment Booked: ${displayDoc.name}`,
        subtitle: isHi
          ? `तारीख: ${appt.appointmentDate || '—'} · स्थिति: पुष्ट`
          : `Date: ${appt.appointmentDate || '—'} · Status: ${appt.status || 'Confirmed'}`,
        meta: appt.consultationType || 'Clinic Visit',
        sortTime: new Date(appt.createdAt || 0).getTime(),
        raw: appt,
        details: [
          [isHi ? 'डॉक्टर' : 'Doctor', displayDoc.name],
          ...(appt.specialization && appt.specialization !== 'N/A'
            ? [[isHi ? 'विशेषज्ञता' : 'Specialization', localizeSpecialization(appt.specialization, language)]]
            : []),
          [isHi ? 'तारीख' : 'Date', appt.appointmentDate || '—'],
          [isHi ? 'सदस्य' : 'Member', appt.patientName || user?.name || '—'],
          ...(appt.patientAge ? [[isHi ? 'उम्र' : 'Age', `${appt.patientAge} ${isHi ? 'वर्ष' : 'yrs'}`]] : []),
          [isHi ? 'परामर्श प्रकार' : 'Consultation', appt.consultationType || 'Clinic Visit'],
          [isHi ? 'शुल्क' : 'Fee', fee > 0 ? `₹${fee}` : (isHi ? 'क्लिनिक पर देय' : 'Pay at clinic')],
          [isHi ? 'स्थिति' : 'Status', appt.status || 'Confirmed'],
          ...(appt.symptoms ? [[isHi ? 'लक्षण' : 'Symptoms', appt.symptoms]] : []),
        ],
      });
    });

    (activity.labBookings || []).forEach((lab) => {
      const id = `lab-${lab._id}`;
      const addr = [lab.address, lab.city, lab.state, lab.pincode].filter(Boolean).join(', ');
      list.push({
        id,
        type: 'labs',
        icon: 'activity',
        iconColor: Colors.accent,
        iconBg: Colors.accentLight,
        title: isHi ? `लैब जांच बुक: ${lab.testName}` : `Lab Test Booked: ${lab.testName}`,
        subtitle: `${lab.bookingDate || '—'} · ${lab.bookingTime || ''} · ₹${lab.totalAmount || 0}`,
        meta: lab.bookingType || 'Home Collection',
        sortTime: new Date(lab.createdAt || 0).getTime(),
        raw: lab,
        details: [
          [isHi ? 'जांच / पैकेज' : 'Test / Package', lab.testName || '—'],
          [isHi ? 'तारीख और समय' : 'Date & Time', [lab.bookingDate, lab.bookingTime].filter(Boolean).join(' · ')],
          [isHi ? 'कलेक्शन तरीका' : 'Collection', lab.bookingType || 'Home Collection'],
          [isHi ? 'सदस्य' : 'Member', lab.patientName || user?.name || '—'],
          ...(addr ? [[isHi ? 'पता' : 'Address', addr]] : []),
          [isHi ? 'कुल राशि' : 'Total Amount', `₹${lab.totalAmount || 0}`],
          [isHi ? 'स्थिति' : 'Status', lab.status || 'Confirmed'],
        ],
      });
    });

    (activity.medicineOrders || []).forEach((order) => {
      const id = `med-${order._id}`;
      const itemSummary = order.items?.map((i) => `${i.name} × ${i.quantity || 1}`).join(', ') || order.storeName || 'Medicines';
      const customer = order.customer || {};
      const addr = [customer.address, customer.city, customer.state, customer.pincode].filter(Boolean).join(', ');
      list.push({
        id,
        type: 'medicines',
        icon: 'package',
        iconColor: Colors.warning,
        iconBg: Colors.starLight,
        title: isHi
          ? `दवाई ऑर्डर: ${order.orderId || 'ऑर्डर'}`
          : `Medicine Ordered: ${order.orderId || 'Order'}`,
        subtitle: `${itemSummary} · ₹${order.totalAmount || 0}`,
        meta: order.orderStatus || 'Placed',
        sortTime: new Date(order.createdAt || 0).getTime(),
        raw: order,
        details: [
          [isHi ? 'ऑर्डर नंबर' : 'Order ID', order.orderId || '—'],
          [isHi ? 'फार्मेसी' : 'Store', order.storeName || 'Jivan Upchar Pharmacy'],
          [isHi ? 'दवाइयां' : 'Medicines', itemSummary],
          [isHi ? 'ग्राहक' : 'Customer', customer.name || user?.name || '—'],
          ...(addr ? [[isHi ? 'पता' : 'Address', addr]] : []),
          [isHi ? 'कुल राशि' : 'Total Amount', `₹${order.totalAmount || 0}`],
          [isHi ? 'भुगतान' : 'Payment', order.paymentMethod || 'Cash on Delivery'],
          ...(order.deliveryAgent?.trackingId ? [[isHi ? 'ट्रैकिंग आईडी' : 'Tracking ID', order.deliveryAgent.trackingId]] : []),
          [isHi ? 'स्थिति' : 'Status', order.orderStatus || 'Placed'],
        ],
      });
    });

    return list
      .filter((item) => !dismissedIds.includes(item.id))
      .sort((a, b) => b.sortTime - a.sortTime);
  }, [activity, dismissedIds, isHi, language, user?.name]);

  const dismissNotification = (id) => {
    setDismissedIds((prev) => {
      const next = prev.includes(id) ? prev : [...prev, id];
      if (storageKey) {
        SecureStore.setItemAsync(storageKey, JSON.stringify(next)).catch(() => {});
      }
      return next;
    });
  };

  const clearAll = () => {
    const allIds = [...new Set([...dismissedIds, ...notifications.map((n) => n.id)])];
    setDismissedIds(allIds);
    if (storageKey) {
      SecureStore.setItemAsync(storageKey, JSON.stringify(allIds)).catch(() => {});
    }
  };

  const downloadSlipForSelected = async () => {
    if (!selectedItem || downloadingSlip) return;
    const item = selectedItem;
    detailScrollRef.current = 0;
    setSelectedItem(null);
    await new Promise((resolve) => setTimeout(resolve, 220));
    setDownloadingSlip(true);
    try {
      if (item.type === 'appointments') {
        const displayDoc = localizeDoctor({ name: item.raw.doctorName, specialization: item.raw.specialization }, language);
        await saveAppointmentSlip(
          {
            ...item.raw,
            doctorName: displayDoc.name || item.raw.doctorName,
            specialization: displayDoc.specialization || item.raw.specialization,
            doctorCity: localizeCity(item.raw.doctorCity, language),
          },
          user,
          language,
        );
      } else if (item.type === 'labs') {
        await saveLabBookingSlip(item.raw, user, language);
      } else if (item.type === 'medicines') {
        await saveMedicineOrderSlip(item.raw, user, language);
      }
    } catch (err) {
      Alert.alert(
        isHi ? 'पर्ची डाउनलोड नहीं हो सकी' : 'Could not create PDF slip',
        err?.message || 'Unable to generate PDF.',
      );
    } finally {
      setDownloadingSlip(false);
    }
  };

  return (
    <PageShell>
      <PageHeader
        navigation={navigation}
        eyebrow={isHi ? 'सूचनाएं' : 'NOTIFICATIONS'}
        title={isHi ? 'आपकी सूचनाएं' : 'Notifications'}
        subtitle={isHi
          ? 'हटाने के लिए किसी भी सूचना को बाएं या दाएं स्लाइड करें।'
          : 'Tap to view details, or swipe left/right to remove.'}
      />

      {loading ? (
        <InfoCard style={styles.stateCard}>
          <ActivityIndicator color={Colors.primary} />
          <Text style={styles.stateText}>{isHi ? 'सूचनाएं लोड हो रही हैं…' : 'Loading notifications…'}</Text>
        </InfoCard>
      ) : !user ? (
        <InfoCard style={styles.stateCard}>
          <Feather name="bell" size={26} color={Colors.primary} />
          <Text style={styles.stateTitle}>{isHi ? 'सूचनाएं देखने के लिए लॉग इन करें' : 'Sign in to view notifications'}</Text>
          <PrimaryButton
            title={isHi ? 'लॉग इन करें' : 'Sign in'}
            onPress={() => navigation.navigate('Login', { role: 'user' })}
          />
        </InfoCard>
      ) : error ? (
        <InfoCard style={styles.stateCard}>
          <Text style={styles.errorText}>{error}</Text>
          <PrimaryButton title={isHi ? 'पुनः प्रयास करें' : 'Try again'} compact onPress={loadNotifications} />
        </InfoCard>
      ) : notifications.length === 0 ? (
        <InfoCard style={styles.stateCard}>
          <Feather name="bell-off" size={26} color={Colors.textLight} />
          <Text style={styles.stateTitle}>{isHi ? 'कोई नई सूचना नहीं है' : 'No new notifications'}</Text>
          <Text style={styles.stateText}>
            {isHi
              ? 'आपके नए डॉक्टर अपॉइंटमेंट, लैब जांच और दवाई ऑर्डर की जानकारी यहां दिखेगी।'
              : 'Your doctor appointments, lab bookings, and medicine orders will appear here.'}
          </Text>
        </InfoCard>
      ) : (
        <>
          <View style={styles.topRow}>
            <Text style={styles.countText}>
              {isHi ? `${notifications.length} सूचनाएं` : `${notifications.length} notifications`}
            </Text>
            <Pressable accessibilityRole="button" onPress={clearAll}>
              <Text style={styles.clearAllText}>{isHi ? 'सभी हटाएं' : 'Clear all'}</Text>
            </Pressable>
          </View>
          {notifications.map((item) => (
            <SwipeableNotificationCard
              key={item.id}
              item={item}
              onDismiss={dismissNotification}
              onPress={() => setSelectedItem(item)}
            />
          ))}
        </>
      )}

      <BottomSheetModal
        visible={Boolean(selectedItem)}
        onClose={() => {
          detailScrollRef.current = 0;
          setSelectedItem(null);
        }}
        title={selectedItem?.title || ''}
        subtitle={selectedItem?.meta || ''}
        maxHeight="82%"
        scrollOffsetRef={detailScrollRef}
      >
        {selectedItem ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.modalScroll}
            onScroll={(e) => {
              detailScrollRef.current = e.nativeEvent.contentOffset.y;
            }}
            scrollEventThrottle={16}
          >
            <View style={styles.detailBox}>
              {selectedItem.details.map(([label, value]) => (
                <View key={label} style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{label}</Text>
                  <Text style={styles.detailValue}>{value}</Text>
                </View>
              ))}
            </View>
            <PrimaryButton
              title={downloadingSlip
                ? (isHi ? 'पर्ची बन रही है…' : 'Generating PDF slip…')
                : (isHi ? 'पर्ची डाउनलोड करें (PDF)' : 'Download Slip (PDF)')}
              icon="download"
              onPress={downloadSlipForSelected}
              disabled={downloadingSlip}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                const targetType = selectedItem.type;
                detailScrollRef.current = 0;
                setSelectedItem(null);
                navigation.navigate('MyBookings', { filter: targetType });
              }}
              style={styles.viewBookingsBtn}
            >
              <Text style={styles.viewBookingsText}>
                {isHi ? 'मेरी बुकिंग में देखें' : 'View in My Bookings'}
              </Text>
            </Pressable>
          </ScrollView>
        ) : null}
      </BottomSheetModal>
    </PageShell>
  );
}

const styles = StyleSheet.create({
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  countText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  clearAllText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  cardWrap: {
    marginBottom: Spacing.sm,
  },
  card: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.md,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 13,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  cardBody: {
    flex: 1,
  },
  cardTitle: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  cardSubtitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  cardMeta: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
  },
  stateCard: {
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.xl,
  },
  stateTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateText: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  errorText: {
    color: Colors.error,
    fontSize: 13,
    textAlign: 'center',
  },
  modalScroll: {
    maxHeight: 440,
  },
  detailBox: {
    backgroundColor: Colors.background,
    borderColor: Colors.border,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: Spacing.lg,
    overflow: 'hidden',
  },
  detailRow: {
    borderBottomColor: Colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
  },
  detailLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  detailValue: {
    color: Colors.text,
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
  },
  viewBookingsBtn: {
    alignItems: 'center',
    marginTop: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  viewBookingsText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
});
