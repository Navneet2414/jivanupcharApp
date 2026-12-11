import { Feather } from '@expo/vector-icons';
import { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Colors, Spacing } from '../constants/theme';
import indianCities from '../data/indiaCities.json';
import BottomSheetModal from './BottomSheetModal';

export default function IndiaCityPicker({
  value,
  onChange,
  placeholder = 'Choose a city in India',
  allLabel,
}) {
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState('');
  const scrollOffsetRef = useRef(0);

  const filteredCities = useMemo(() => {
    const term = query.trim().toLowerCase();
    return term
      ? indianCities.filter((city) => city.toLowerCase().includes(term))
      : indianCities;
  }, [query]);

  const close = () => {
    setVisible(false);
    setQuery('');
    scrollOffsetRef.current = 0;
  };

  const selectCity = (city) => {
    onChange(city);
    close();
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={value || placeholder}
        onPress={() => setVisible(true)}
        style={({ pressed }) => [styles.field, pressed && styles.pressed]}
      >
        <Feather name="map-pin" size={17} color={Colors.primary} />
        <Text style={[styles.fieldText, !value && styles.placeholder]}>
          {value || placeholder}
        </Text>
        <Feather name="chevron-down" size={18} color={Colors.textLight} />
      </Pressable>

      <BottomSheetModal
        visible={visible}
        onClose={close}
        title="Choose a city"
        subtitle="Cities from across India"
        closeLabel="Close city selector"
        maxHeight="85%"
        scrollOffsetRef={scrollOffsetRef}
      >
        <View style={styles.searchField}>
          <Feather name="search" size={17} color={Colors.textLight} />
          <TextInput
            accessibilityLabel="Search Indian cities"
            autoCorrect={false}
            onChangeText={setQuery}
            placeholder="Search city"
            placeholderTextColor={Colors.textLight}
            style={styles.searchInput}
            value={query}
          />
        </View>

        {allLabel ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => selectCity('')}
            style={styles.allCities}
          >
            <Feather name="globe" size={17} color={Colors.primary} />
            <Text style={styles.allCitiesText}>{allLabel}</Text>
            {!value ? (
              <Feather name="check" size={17} color={Colors.accent} />
            ) : null}
          </Pressable>
        ) : null}

        <FlatList
          data={filteredCities}
          keyboardShouldPersistTaps="handled"
          keyExtractor={(item) => item}
          onScroll={(e) => {
            scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={16}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No matching city. Try another spelling.</Text>
          }
          renderItem={({ item }) => {
            const selected = value === item;
            return (
              <Pressable
                accessibilityRole="button"
                onPress={() => selectCity(item)}
                style={[styles.cityRow, selected && styles.selectedCityRow]}
              >
                <Text style={[styles.cityText, selected && styles.selectedCityText]}>
                  {item}
                </Text>
                {selected ? (
                  <Feather name="check" size={17} color={Colors.accent} />
                ) : null}
              </Pressable>
            );
          }}
          style={styles.cityList}
        />
      </BottomSheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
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
  fieldText: {
    color: Colors.text,
    flex: 1,
    fontSize: 14,
  },
  placeholder: {
    color: Colors.textLight,
  },
  searchField: {
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderColor: Colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    marginBottom: Spacing.sm,
    minHeight: 46,
    paddingHorizontal: Spacing.md,
  },
  searchInput: {
    color: Colors.text,
    flex: 1,
    fontSize: 14,
    marginLeft: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  allCities: {
    alignItems: 'center',
    borderBottomColor: Colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    minHeight: 48,
    paddingHorizontal: Spacing.xs,
  },
  allCitiesText: {
    color: Colors.primaryDark,
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  cityList: {
    marginTop: Spacing.xs,
  },
  cityRow: {
    alignItems: 'center',
    borderBottomColor: Colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 46,
    paddingHorizontal: Spacing.xs,
  },
  selectedCityRow: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 10,
    paddingHorizontal: Spacing.sm,
  },
  cityText: {
    color: Colors.text,
    fontSize: 14,
  },
  selectedCityText: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 13,
    paddingVertical: Spacing.lg,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
