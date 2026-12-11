import { Feather } from '@expo/vector-icons';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, Spacing } from '../constants/theme';
import { useLanguage } from '../context/LanguageContext';
import BottomSheetModal from './BottomSheetModal';

export const APPOINTMENT_TIME_SLOTS = [
  { label: '09:00 AM', hour: 9, minute: 0 },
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

export function formatDateByPattern(date, pattern = 'DD/MM/YYYY') {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return pattern === 'YYYY-MM-DD' ? `${yyyy}-${mm}-${dd}` : `${dd}/${mm}/${yyyy}`;
}

function formatReadableDate(date, language) {
  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthsHi = ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'];
  const daysEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const daysHi = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
  const m = (language === 'hi' ? monthsHi : monthsEn)[date.getMonth()];
  const d = (language === 'hi' ? daysHi : daysEn)[date.getDay()];
  return `${d}, ${date.getDate()} ${m} ${date.getFullYear()}`;
}

export function getAllowedDateOptions(pattern = 'DD/MM/YYYY', language = 'en') {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  return [
    {
      key: 'today',
      title: language === 'hi' ? 'आज (Today)' : 'Today',
      readable: formatReadableDate(today, language),
      value: formatDateByPattern(today, pattern),
      isToday: true,
    },
    {
      key: 'tomorrow',
      title: language === 'hi' ? 'कल (Tomorrow)' : 'Tomorrow',
      readable: formatReadableDate(tomorrow, language),
      value: formatDateByPattern(tomorrow, pattern),
      isToday: false,
    },
  ];
}

export function getDefaultDateAndTime(pattern = 'DD/MM/YYYY') {
  const options = getAllowedDateOptions(pattern, 'en');
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const firstTodaySlot = APPOINTMENT_TIME_SLOTS.find((s) => s.hour * 60 + s.minute > nowMins + 15);
  if (firstTodaySlot) {
    return { date: options[0].value, time: firstTodaySlot.label };
  }
  return { date: options[1].value, time: APPOINTMENT_TIME_SLOTS[0].label };
}

export default function DateTimeSlotPicker({
  dateValue,
  timeValue,
  onChangeDate,
  onChangeTime,
  datePattern = 'DD/MM/YYYY',
  dateLabel,
  timeLabel,
  showTime = true,
}) {
  const { language } = useLanguage();
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [timeModalOpen, setTimeModalOpen] = useState(false);
  const timeScrollOffsetRef = useRef(0);

  const dateOptions = useMemo(
    () => getAllowedDateOptions(datePattern, language),
    [datePattern, language],
  );

  const selectedDateOption = dateOptions.find((opt) => opt.value === dateValue);
  const selectedIsToday = selectedDateOption?.isToday ?? false;

  const isSlotDisabled = (slot) => {
    if (!selectedIsToday) return false;
    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();
    return slot.hour * 60 + slot.minute <= currentMins + 15;
  };

  const handlePickDate = (option) => {
    onChangeDate(option.value);
    if (option.isToday) {
      const now = new Date();
      const currentMins = now.getHours() * 60 + now.getMinutes();
      const chosenSlot = APPOINTMENT_TIME_SLOTS.find((s) => s.label === timeValue);
      if (chosenSlot && chosenSlot.hour * 60 + chosenSlot.minute <= currentMins + 15) {
        const nextValid = APPOINTMENT_TIME_SLOTS.find((s) => s.hour * 60 + s.minute > currentMins + 15);
        onChangeTime(nextValid ? nextValid.label : '');
      }
    } else if (!timeValue) {
      onChangeTime(APPOINTMENT_TIME_SLOTS[0].label);
    }
    setDateModalOpen(false);
  };

  const handlePickTime = (slot) => {
    onChangeTime(slot.label);
    setTimeModalOpen(false);
  };

  return (
    <>
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>
          {dateLabel || (language === 'hi' ? 'अपॉइंटमेंट की तारीख' : 'Appointment date')}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setDateModalOpen(true)}
          style={({ pressed }) => [styles.pickerField, pressed && styles.pressed]}
        >
          <Feather name="calendar" size={17} color={Colors.primary} />
          <Text style={[styles.pickerText, !dateValue && styles.placeholder]}>
            {selectedDateOption
              ? `${selectedDateOption.title} · ${selectedDateOption.readable}`
              : (dateValue || (language === 'hi' ? 'तारीख चुनें' : 'Select date'))}
          </Text>
          <Feather name="chevron-down" size={18} color={Colors.textLight} />
        </Pressable>
      </View>

      {showTime ? (
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>
            {timeLabel || (language === 'hi' ? 'पसंदीदा समय' : 'Preferred time')}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setTimeModalOpen(true)}
            style={({ pressed }) => [styles.pickerField, pressed && styles.pressed]}
          >
            <Feather name="clock" size={17} color={Colors.primary} />
            <Text style={[styles.pickerText, !timeValue && styles.placeholder]}>
              {timeValue || (language === 'hi' ? 'समय चुनें' : 'Select time')}
            </Text>
            <Feather name="chevron-down" size={18} color={Colors.textLight} />
          </Pressable>
        </View>
      ) : null}

      <BottomSheetModal
        visible={dateModalOpen}
        onClose={() => setDateModalOpen(false)}
        title={language === 'hi' ? 'तारीख चुनें' : 'Select appointment date'}
        subtitle={language === 'hi'
          ? 'केवल आज या कल की तारीख चुनी जा सकती है'
          : 'Only today and tomorrow are available for booking'}
        maxHeight="75%"
      >
        <View style={styles.modalBody}>
          {dateOptions.map((option) => {
            const selected = option.value === dateValue;
            return (
              <Pressable
                key={option.key}
                accessibilityRole="button"
                onPress={() => handlePickDate(option)}
                style={[styles.modalRow, selected && styles.selectedModalRow]}
              >
                <View>
                  <Text style={[styles.rowTitle, selected && styles.selectedRowTitle]}>{option.title}</Text>
                  <Text style={styles.rowSub}>{option.readable} ({option.value})</Text>
                </View>
                {selected ? <Feather name="check-circle" size={20} color={Colors.primary} /> : null}
              </Pressable>
            );
          })}
        </View>
      </BottomSheetModal>

      <BottomSheetModal
        visible={timeModalOpen}
        onClose={() => {
          timeScrollOffsetRef.current = 0;
          setTimeModalOpen(false);
        }}
        title={language === 'hi' ? 'समय चुनें' : 'Select preferred time'}
        subtitle={selectedDateOption ? `${selectedDateOption.title} · ${selectedDateOption.readable}` : ''}
        maxHeight="75%"
        scrollOffsetRef={timeScrollOffsetRef}
      >
        <ScrollView
          style={styles.timeList}
          showsVerticalScrollIndicator={false}
          onScroll={(e) => {
            timeScrollOffsetRef.current = e.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={16}
        >
          <View style={styles.timeGrid}>
            {APPOINTMENT_TIME_SLOTS.map((slot) => {
              const disabled = isSlotDisabled(slot);
              const selected = timeValue === slot.label && !disabled;
              return (
                <Pressable
                  key={slot.label}
                  accessibilityRole="button"
                  disabled={disabled}
                  onPress={() => handlePickTime(slot)}
                  style={[
                    styles.timeItem,
                    selected && styles.selectedTimeItem,
                    disabled && styles.disabledTimeItem,
                  ]}
                >
                  <Feather
                    name="clock"
                    size={14}
                    color={disabled ? Colors.textLight : selected ? Colors.primaryDark : Colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.timeText,
                      selected && styles.selectedTimeText,
                      disabled && styles.disabledTimeText,
                    ]}
                  >
                    {slot.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </BottomSheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  fieldGroup: { marginBottom: Spacing.md },
  label: { color: Colors.text, fontSize: 13, fontWeight: '600', marginBottom: Spacing.xs },
  pickerField: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
  },
  pickerText: { color: Colors.text, flex: 1, fontSize: 14, fontWeight: '500' },
  placeholder: { color: Colors.textLight },
  pressed: { opacity: 0.78 },
  overlay: { backgroundColor: 'rgba(17, 24, 39, 0.45)', flex: 1, justifyContent: 'flex-end' },
  backdrop: { flex: 1 },
  modalCard: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '75%',
    padding: Spacing.lg,
  },
  modalHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.md },
  modalTitle: { color: Colors.text, fontSize: 18, fontWeight: '700' },
  modalSubtitle: { color: Colors.textSecondary, fontSize: 12, marginTop: 2 },
  closeBtn: { alignItems: 'center', backgroundColor: Colors.background, borderRadius: 12, height: 36, justifyContent: 'center', width: 36 },
  modalBody: { gap: Spacing.sm, paddingBottom: Spacing.md },
  modalRow: {
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderColor: Colors.border,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: Spacing.md,
  },
  selectedModalRow: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  rowTitle: { color: Colors.text, fontSize: 15, fontWeight: '700' },
  selectedRowTitle: { color: Colors.primaryDark },
  rowSub: { color: Colors.textSecondary, fontSize: 12, marginTop: 3 },
  timeList: { maxHeight: 320 },
  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, paddingBottom: Spacing.md },
  timeItem: {
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderColor: Colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    minWidth: '47%',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  selectedTimeItem: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  disabledTimeItem: { opacity: 0.4 },
  timeText: { color: Colors.text, fontSize: 13, fontWeight: '600' },
  selectedTimeText: { color: Colors.primaryDark, fontWeight: '700' },
  disabledTimeText: { color: Colors.textLight, textDecorationLine: 'line-through' },
});
