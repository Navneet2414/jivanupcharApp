import { Feather } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as SecureStore from 'expo-secure-store';
import { Colors, Spacing } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  InfoCard,
  PageHeader,
  PageShell,
  PrimaryButton,
  SearchField,
  SectionHeader,
} from '../components/ui';
import {
  clearMedicineCartInDb,
  createMedicineOrder,
  fetchMedicineCart,
  fetchMedicines,
  saveMedicineCartToDb,
  uploadMedicinePrescription,
} from '../services/patientService';
import { localizeMedicineCategory, localizeMedicineForm, localizeMedicineName } from '../utils/hindiContent';
import { matchesSearch } from '../utils/search';

export default function MedicinesScreen({ navigation }) {
  const scrollRef = useRef(null);
  const { session } = useAuth();
  const { language, t } = useLanguage();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [prescription, setPrescription] = useState(null);
  const [medicines, setMedicines] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [customerName, setCustomerName] = useState(String(session?.user?.name ?? ''));
  const [customerPhone, setCustomerPhone] = useState(String(session?.user?.phone ?? ''));
  const [address, setAddress] = useState(() => {
    const savedAddress = session?.user?.address;
    return typeof savedAddress === 'string'
      ? savedAddress
      : [savedAddress?.street, savedAddress?.line1].filter(Boolean).join(', ');
  });
  const [city, setCity] = useState(String(session?.user?.city || session?.user?.address?.city || ''));
  const [pincode, setPincode] = useState(String(session?.user?.pincode || session?.user?.address?.pincode || ''));

  const userId = session?.user?.id || session?.user?._id;
  const CART_STORAGE_KEY = 'jivanupchar.medicineCart';

  useEffect(() => {
    const u = session?.user;
    if (!u) return;
    setCustomerName((prev) => (String(prev ?? '').trim() ? prev : String(u.name ?? '')));
    setCustomerPhone((prev) => (String(prev ?? '').trim() ? prev : String(u.phone ?? '')));
    setCity((prev) => (String(prev ?? '').trim() ? prev : String(u.city || u.address?.city || '')));
    setPincode((prev) => (String(prev ?? '').trim() ? prev : String(u.pincode || u.address?.pincode || '')));
    setAddress((prev) => {
      if (String(prev ?? '').trim()) return prev;
      const savedAddress = u.address;
      return typeof savedAddress === 'string'
        ? savedAddress
        : [savedAddress?.street, savedAddress?.line1].filter(Boolean).join(', ');
    });
  }, [session?.user]);

  useEffect(() => {
    let active = true;
    const loadSavedCart = async () => {
      try {
        if (userId) {
          const dbItems = await fetchMedicineCart(userId);
          if (active && dbItems.length) {
            setCart(dbItems);
            return;
          }
        }
        const raw = await SecureStore.getItemAsync(CART_STORAGE_KEY);
        if (active && raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length) {
            setCart(parsed);
            if (userId) {
              saveMedicineCartToDb(userId, parsed).catch(() => {});
            }
          }
        }
      } catch {
        // Ignore storage/network errors on initial cart restore.
      }
    };
    loadSavedCart();
    return () => { active = false; };
  }, [userId]);

  const persistCart = useCallback((nextCart) => {
    SecureStore.setItemAsync(CART_STORAGE_KEY, JSON.stringify(nextCart)).catch(() => {});
    if (userId) {
      saveMedicineCartToDb(userId, nextCart).catch(() => {});
    }
  }, [userId]);

  const scrollToCheckout = () => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 150);
  };

  const loadMedicines = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      setMedicines(await fetchMedicines());
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMedicines();
  }, [loadMedicines]);

  const visibleMedicines = useMemo(() => {
    return medicines.filter((medicine) =>
      (selectedCategory === 'All' || medicine.category === selectedCategory)
      &&
      matchesSearch(
        query,
        medicine.name,
        medicine.brand,
        medicine.category,
        medicine.packSize,
        medicine.form,
        medicine.description,
      ),
    );
  }, [medicines, query, selectedCategory]);
  const categories = useMemo(
    () => ['All', ...new Set(medicines.map((item) => item.category).filter(Boolean))],
    [medicines],
  );

  const cartTotal = cart.reduce((total, item) => total + Number(item.price || 0) * item.quantity, 0);
  const prescriptionRequired = cart.some((item) => item.requiresPrescription);

  const addToCart = (medicine) => {
    const stock = Number(medicine.quantity);
    const availableStock = Number.isFinite(stock) ? stock : 1;
    const existing = cart.find((item) => item._id === medicine._id);
    if (medicine.inStock === false || availableStock <= 0 || existing?.quantity >= availableStock) {
      return;
    }

    setCart((items) => {
      const existingItem = items.find((item) => item._id === medicine._id);
      const nextCart = existingItem
        ? items.map((item) => item._id === medicine._id
          ? { ...item, quantity: item.quantity + 1, availableStock }
          : item)
        : [...items, { ...medicine, quantity: 1, availableStock }];
      persistCart(nextCart);
      return nextCart;
    });
  };

  const updateQuantity = (medicineId, delta) => {
    setCart((items) => {
      const nextCart = items
        .map((item) => item._id === medicineId
          ? {
            ...item,
            quantity: Math.min(item.availableStock, item.quantity + delta),
          }
          : item)
        .filter((item) => item.quantity > 0);
      persistCart(nextCart);
      return nextCart;
    });
  };

  const choosePrescription = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Photo access needed', 'Allow photo library access to choose a prescription image.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.9,
      });
      if (!result.canceled && result.assets?.[0]) {
        setPrescription(result.assets[0]);
      }
    } catch (error) {
      Alert.alert('Could not choose prescription', error.message);
    }
  };

  const placeOrder = async () => {
    if (session?.role !== 'user') {
      navigation.navigate('Login', { role: 'user' });
      return;
    }
    const user = session.user;
    const resolvedUserId = user?.id || user?._id;
    if (!resolvedUserId) {
      navigation.navigate('Login', { role: 'user' });
      return;
    }
    if (!cart.length) {
      Alert.alert(
        language === 'hi' ? 'कार्ट खाली है' : 'Your cart is empty',
        language === 'hi' ? 'ऑर्डर करने से पहले कम से कम एक दवाई जोड़ें।' : 'Add at least one medicine before placing an order.',
      );
      return;
    }
    const cleanName = String(customerName ?? '').trim();
    const cleanPhone = String(customerPhone ?? '').trim();
    const cleanAddress = String(address ?? '').trim();
    const cleanCity = String(city ?? '').trim();
    const cleanPincode = String(pincode ?? '').trim();
    if (!cleanName || !cleanPhone || !cleanAddress || !cleanCity || !cleanPincode) {
      Alert.alert(
        language === 'hi' ? 'डिलीवरी विवरण पूरा करें' : 'Complete delivery details',
        language === 'hi'
          ? 'कृपया नाम, फ़ोन नंबर, पूरा पता, शहर और पिन कोड भरें।'
          : 'Add your name, phone, street address, city, and PIN code before placing the order.',
      );
      return;
    }
    if (prescriptionRequired && !prescription) {
      Alert.alert(
        language === 'hi' ? 'पर्चा आवश्यक है' : 'Prescription required',
        language === 'hi'
          ? 'कुछ दवाइयों के लिए डॉक्टर के पर्चे की फोटो जोड़ें।'
          : 'Add a prescription image for medicines that require one.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const prescriptionUrl = prescription
        ? await uploadMedicinePrescription(prescription)
        : '';
      const result = await createMedicineOrder({
        userId: resolvedUserId,
        customer: {
          name: cleanName,
          phone: cleanPhone,
          email: user.email || '',
          address: cleanAddress,
          city: cleanCity,
          state: user.state || '',
          pincode: cleanPincode,
        },
        items: cart.map((item) => ({
          medicineId: item._id,
          name: item.name,
          price: Number(item.price),
          quantity: item.quantity,
          packSize: item.packSize,
          image: item.image,
          pharmacyId: item.pharmacy?._id || item.pharmacy,
        })),
        totalAmount: cartTotal,
        paymentMethod: 'Cash on Delivery',
        paymentStatus: 'Pending',
        prescriptionUrl,
      });
      Alert.alert(
        'Order placed',
        result.message || 'Your medicine order was placed. Payment is due on delivery.',
        [{ text: 'View order', onPress: () => navigation.navigate('MyBookings', { filter: 'medicines' }) }],
      );
      setCart([]);
      setPrescription(null);
      SecureStore.deleteItemAsync(CART_STORAGE_KEY).catch(() => {});
      clearMedicineCartInDb(resolvedUserId).catch(() => {});
    } catch (error) {
      Alert.alert('Could not place order', error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell
      showAppHeader
      scrollRef={scrollRef}
      footer={cart.length ? (
        <Pressable accessibilityRole="button" accessibilityLabel="View cart and checkout" onPress={() => scrollRef.current?.scrollToEnd({ animated: true })} style={({ pressed }) => [styles.viewCartButton, pressed && styles.pressed]}>
          <View style={styles.viewCartCount}><Feather name="shopping-bag" size={16} color={Colors.surface} /><Text style={styles.viewCartCountText}>{cart.reduce((count, item) => count + item.quantity, 0)}</Text></View>
          <Text style={styles.viewCartLabel}>{t('viewCart')}</Text>
          <Text style={styles.viewCartTotal}>₹{cartTotal.toFixed(2)}</Text>
          <Feather name="chevron-right" size={19} color={Colors.surface} />
        </Pressable>
      ) : null}
    >
      <PageHeader
        eyebrow={t('pharmacyEyebrow')}
        title={t('orderMedicinesTitle')}
        subtitle={t('orderMedicinesSubtitle')}
      />

      <InfoCard style={styles.searchCard}>
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder={t('searchMedicines')}
        />
        <Text style={styles.searchHint}>{language === 'hi' ? 'दवाई, ब्रांड या श्रेणी के नाम से खोजें।' : 'Search by medicine, brand, or category.'}</Text>
      </InfoCard>

      <InfoCard style={styles.prescriptionCard}>
        <View style={styles.prescriptionIcon}>
          <Feather name="upload-cloud" size={23} color={Colors.primary} />
        </View>
        <View style={styles.prescriptionCopy}>
          <Text style={styles.cardHeading}>{language === 'hi' ? 'डॉक्टर का पर्चा (प्रिस्क्रिप्शन)' : 'Prescription'}</Text>
          <Text style={styles.description}>
            {prescription?.fileName || (prescription
              ? (language === 'hi' ? 'पर्चे की फोटो जोड़ दी गई है' : 'Prescription image attached')
              : (language === 'hi' ? 'कुछ दवाइयों के लिए डॉक्टर का पर्चा जरूरी है।' : 'Some medicines need a valid prescription.'))}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={prescription ? 'Remove prescription image' : 'Add prescription image'}
          onPress={prescription ? () => setPrescription(null) : choosePrescription}
          style={({ pressed }) => [styles.uploadButton, pressed && styles.pressed]}
        >
          <Feather name={prescription ? 'x' : 'plus'} size={18} color={Colors.primary} />
        </Pressable>
        {prescription?.uri ? <Image source={{ uri: prescription.uri }} style={styles.prescriptionPreview} /> : null}
      </InfoCard>

      <SectionHeader title={language === 'hi' ? 'श्रेणियां' : 'Categories'} />
      <View style={styles.categories}>
        {categories.map((item) => {
          const active = selectedCategory === item;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setSelectedCategory(item)}
              style={[styles.categoryChip, active && styles.categoryChipSelected]}
            >
              <Text style={[styles.categoryText, active && styles.categoryTextSelected]}>
                {localizeMedicineCategory(item, language)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <SectionHeader
        title={language === 'hi' ? 'दवाइयां' : 'Medicines'}
        action={t('foundCount', { count: visibleMedicines.length })}
      />
      {loading ? (
        <InfoCard style={styles.stateCard}>
          <ActivityIndicator color={Colors.primary} />
          <Text style={styles.description}>{language === 'hi' ? 'दवाइयों की सूची लोड हो रही है…' : 'Loading pharmacy catalogue…'}</Text>
        </InfoCard>
      ) : loadError ? (
        <InfoCard style={styles.stateCard}>
          <Text style={styles.errorText}>{loadError}</Text>
          <Pressable onPress={loadMedicines} style={styles.retryButton}>
            <Text style={styles.uploadText}>{t('tryAgain')}</Text>
          </Pressable>
        </InfoCard>
      ) : visibleMedicines.length ? (
        visibleMedicines.map((medicine) => {
          const cartItem = cart.find((item) => item._id === medicine._id);
          const outOfStock = medicine.inStock === false || Number(medicine.quantity) === 0;
          const atStockLimit = cartItem && cartItem.quantity >= cartItem.availableStock;
          const addDisabled = outOfStock || atStockLimit;

          return (
          <InfoCard key={medicine._id || medicine.name} style={styles.medicineCard}>
            <View style={styles.medicineTopRow}>
              {medicine.image ? (
                <Image
                  accessibilityLabel={`${medicine.name} product image`}
                  source={{ uri: medicine.image }}
                  style={styles.medicineImage}
                />
              ) : (
                <View style={styles.medicineIcon}>
                  <Feather name="plus-square" size={20} color={Colors.primary} />
                </View>
              )}
              <View style={styles.medicineInfo}>
                <Text style={styles.medicineName}>{localizeMedicineName(medicine.name, language)}</Text>
                {medicine.brand ? <Text style={styles.description}>{localizeMedicineName(medicine.brand, language)}</Text> : null}
                {medicine.packSize || medicine.form ? (
                  <Text style={styles.description}>
                    {[medicine.packSize, localizeMedicineForm(medicine.form, language)].filter(Boolean).join(' · ')}
                  </Text>
                ) : null}
                {medicine.requiresPrescription ? (
                  <Text style={styles.prescriptionRequired}>{language === 'hi' ? 'पर्चा आवश्यक है' : 'Prescription required'}</Text>
                ) : null}
              </View>
            </View>
            <View style={styles.medicineFooter}>
              <View>
                <Text style={styles.medicinePrice}>₹{Number(medicine.price || 0).toFixed(2)}</Text>
                {outOfStock ? (
                  <Text style={styles.stockLabel}>{language === 'hi' ? 'स्टॉक में उपलब्ध नहीं' : 'Currently unavailable'}</Text>
                ) : null}
              </View>
              {cartItem ? (
                <View style={styles.productQuantityControls}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Remove one ${medicine.name}`} onPress={() => updateQuantity(medicine._id, -1)} style={styles.productQuantityButton}>
                    <Feather name="minus" size={15} color={Colors.primary} />
                  </Pressable>
                  <Text style={styles.productQuantity}>{cartItem.quantity}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Add one ${medicine.name}`} accessibilityState={{ disabled: atStockLimit }} disabled={atStockLimit} onPress={() => updateQuantity(medicine._id, 1)} style={[styles.productQuantityButton, atStockLimit && styles.disabledButton]}>
                    <Feather name="plus" size={15} color={Colors.primary} />
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: addDisabled }}
                  disabled={addDisabled}
                  onPress={() => addToCart(medicine)}
                  style={[styles.addButton, addDisabled && styles.disabledButton]}
                >
                  <Feather name={outOfStock ? 'slash' : 'shopping-cart'} size={15} color={Colors.surface} />
                  <Text style={styles.addButtonText}>{outOfStock ? (language === 'hi' ? 'स्टॉक समाप्त' : 'Out of stock') : (language === 'hi' ? 'जोड़ें' : 'Add')}</Text>
                </Pressable>
              )}
            </View>
          </InfoCard>
          );
        })
      ) : (
        <Text style={styles.noResults}>
          {query.trim()
            ? (language === 'hi' ? `“${query}” से कोई दवाई नहीं मिली।` : `No medicines match “${query}”.`)
            : (language === 'hi' ? 'इस श्रेणी में अभी कोई दवाई उपलब्ध नहीं है।' : 'No medicines are available in this category yet.')}
        </Text>
      )}

      {cart.length ? (
        <InfoCard style={styles.cartCard}>
          <View style={styles.cartHeader}>
            <View>
              <Text style={styles.cartTitle}>{language === 'hi' ? 'आपका कार्ट' : 'Your cart'}</Text>
              <Text style={styles.cartHint}>
                {cart.reduce((count, item) => count + item.quantity, 0)} {language === 'hi' ? 'दवाइयां' : 'items'}
              </Text>
            </View>
            <Text style={styles.cartTotal}>₹{cartTotal.toFixed(2)}</Text>
          </View>
          {cart.map((item) => (
            <View key={item._id} style={styles.cartRow}>
              <View style={styles.cartItemInfo}>
                <Text style={styles.cartName}>{localizeMedicineName(item.name, language)}</Text>
                <Text style={styles.cartLineTotal}>₹{(Number(item.price || 0) * item.quantity).toFixed(2)}</Text>
              </View>
              <View style={styles.quantityControls}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Remove one ${item.name}`} onPress={() => updateQuantity(item._id, -1)} style={styles.quantityButton}>
                  <Feather name="minus" size={15} color={Colors.primaryDark} />
                </Pressable>
                <Text style={styles.quantityText}>{item.quantity}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={`Add one ${item.name}`} disabled={item.quantity >= item.availableStock} onPress={() => updateQuantity(item._id, 1)} style={[styles.quantityButton, item.quantity >= item.availableStock && styles.disabledButton]}>
                  <Feather name="plus" size={15} color={Colors.primaryDark} />
                </Pressable>
              </View>
            </View>
          ))}
          <View style={styles.subtotalRow}>
            <Text style={styles.paymentNote}>{language === 'hi' ? 'कुल राशि' : 'Subtotal'}</Text>
            <Text style={styles.cartTotal}>₹{cartTotal.toFixed(2)}</Text>
          </View>
          <Text style={styles.checkoutHeading}>{language === 'hi' ? 'डिलीवरी का पता' : 'Delivery address'}</Text>
          <View style={styles.deliveryRow}>
            <TextInput
              accessibilityLabel="Full name"
              autoCapitalize="words"
              autoCorrect={false}
              onChangeText={setCustomerName}
              onFocus={scrollToCheckout}
              placeholder={language === 'hi' ? 'पूरा नाम' : 'Full name'}
              placeholderTextColor={Colors.textLight}
              selectionColor={Colors.primary}
              style={[styles.checkoutInput, styles.halfInput]}
              underlineColorAndroid="transparent"
              value={String(customerName ?? '')}
            />
            <TextInput
              accessibilityLabel="Phone number"
              autoCorrect={false}
              keyboardType="phone-pad"
              onChangeText={setCustomerPhone}
              onFocus={scrollToCheckout}
              placeholder={language === 'hi' ? 'फ़ोन नंबर' : 'Phone number'}
              placeholderTextColor={Colors.textLight}
              selectionColor={Colors.primary}
              style={[styles.checkoutInput, styles.halfInput]}
              underlineColorAndroid="transparent"
              value={String(customerPhone ?? '')}
            />
          </View>
          <TextInput
            accessibilityLabel="Street address"
            autoCapitalize="words"
            autoCorrect={false}
            onChangeText={setAddress}
            onFocus={scrollToCheckout}
            placeholder={language === 'hi' ? 'घर / गली / गांव का पता' : 'Street address'}
            placeholderTextColor={Colors.textLight}
            selectionColor={Colors.primary}
            style={[styles.checkoutInput, styles.addressInput]}
            textAlignVertical="center"
            underlineColorAndroid="transparent"
            value={String(address ?? '')}
          />
          <View style={styles.deliveryRow}>
            <TextInput
              accessibilityLabel="City"
              autoCapitalize="words"
              autoCorrect={false}
              onChangeText={setCity}
              onFocus={scrollToCheckout}
              placeholder={language === 'hi' ? 'शहर / कस्बा' : 'City'}
              placeholderTextColor={Colors.textLight}
              selectionColor={Colors.primary}
              style={[styles.checkoutInput, styles.halfInput]}
              underlineColorAndroid="transparent"
              value={String(city ?? '')}
            />
            <TextInput
              accessibilityLabel="PIN code"
              autoCorrect={false}
              keyboardType="number-pad"
              onChangeText={setPincode}
              onFocus={scrollToCheckout}
              placeholder={language === 'hi' ? 'पिन कोड' : 'PIN code'}
              placeholderTextColor={Colors.textLight}
              selectionColor={Colors.primary}
              style={[styles.checkoutInput, styles.halfInput]}
              underlineColorAndroid="transparent"
              value={String(pincode ?? '')}
            />
          </View>
          <Text style={styles.paymentNote}>
            {language === 'hi' ? 'कैश ऑन डिलीवरी: दवाई मिलने पर भुगतान करें।' : 'Cash on delivery. Payment is due when your order arrives.'}
          </Text>
          <PrimaryButton
            title={submitting
              ? (language === 'hi' ? 'ऑर्डर हो रहा है…' : 'Placing order…')
              : `${language === 'hi' ? 'ऑर्डर करें' : 'Place order'} · ₹${cartTotal}`}
            onPress={placeOrder}
            disabled={submitting}
          />
        </InfoCard>
      ) : null}

    </PageShell>
  );
}

const styles = StyleSheet.create({
  searchCard: {
    gap: Spacing.md,
  },
  cardHeading: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  searchHint: {
    color: Colors.textLight,
    fontSize: 11,
    marginTop: -Spacing.sm,
  },
  prescriptionCard: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    marginTop: Spacing.md,
    padding: Spacing.md,
  },
  prescriptionCopy: {
    flex: 1,
    minWidth: 130,
  },
  prescriptionIcon: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: 16,
    height: 50,
    justifyContent: 'center',
    marginBottom: 0,
    width: 50,
  },
  description: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  uploadButton: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.borderStrong,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    height: 42,
    justifyContent: 'center',
    marginTop: 0,
    width: 42,
  },
  uploadText: {
    color: Colors.primary,
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  prescriptionPreview: {
    borderRadius: 12,
    height: 170,
    resizeMode: 'cover',
    width: '100%',
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  categoryChip: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  categoryChipSelected: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  categoryText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  categoryTextSelected: { color: Colors.primaryDark },
  medicineCard: {
    gap: 6,
    marginBottom: 6,
    padding: 9,
  },
  medicineTopRow: { alignItems: 'center', flexDirection: 'row', gap: 9 },
  medicineImage: { backgroundColor: Colors.background, borderRadius: 10, height: 46, width: 46 },
  medicineIcon: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: 10,
    height: 46,
    justifyContent: 'center',
    width: 46,
  },
  medicineInfo: {
    flex: 1,
    minWidth: 0,
  },
  medicinePrice: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  stockLabel: {
    color: Colors.error,
    fontSize: 10,
    marginTop: 3,
  },
  prescriptionRequired: {
    color: Colors.error,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 3,
  },
  addButton: {
    backgroundColor: Colors.primary,
    borderRadius: 11,
    flexDirection: 'row',
    gap: Spacing.xs,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
  },
  addButtonText: {
    color: Colors.surface,
    fontSize: 13,
    fontWeight: '700',
  },
  productQuantityControls: { alignItems: 'center', backgroundColor: Colors.primaryLight, borderColor: Colors.borderStrong, borderRadius: 12, borderWidth: 1, flexDirection: 'row', minHeight: 42, paddingHorizontal: 4 },
  productQuantityButton: { alignItems: 'center', borderRadius: 9, height: 34, justifyContent: 'center', width: 34 },
  productQuantity: { color: Colors.primaryDark, fontSize: 14, fontWeight: '800', minWidth: 25, textAlign: 'center' },
  disabledButton: {
    opacity: 0.5,
  },
  medicineFooter: {
    alignItems: 'center',
    borderTopColor: Colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 6,
  },
  medicineName: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  noResults: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
  stateCard: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  errorText: {
    color: Colors.error,
    fontSize: 12,
    textAlign: 'center',
  },
  retryButton: {
    padding: Spacing.sm,
  },
  cartCard: {
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  cartHeader: {
    alignItems: 'center',
    borderBottomColor: Colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: Spacing.md,
  },
  cartTitle: { color: Colors.text, fontSize: 18, fontWeight: '700' },
  cartHint: { color: Colors.textLight, fontSize: 12, marginTop: 3 },
  cartTotal: { color: Colors.primaryDark, fontSize: 16, fontWeight: '800' },
  viewCartButton: { alignItems: 'center', backgroundColor: Colors.primary, borderRadius: 14, flexDirection: 'row', gap: Spacing.md, minHeight: 52, paddingHorizontal: Spacing.md },
  viewCartCount: { alignItems: 'center', backgroundColor: Colors.primaryDark, borderRadius: 9, flexDirection: 'row', gap: 5, height: 32, justifyContent: 'center', minWidth: 42, paddingHorizontal: 6 },
  viewCartCountText: { color: Colors.surface, fontSize: 12, fontWeight: '800' },
  viewCartLabel: { color: Colors.surface, flex: 1, fontSize: 14, fontWeight: '700' },
  viewCartTotal: { color: Colors.surface, fontSize: 14, fontWeight: '800' },
  cartItemInfo: { flex: 1, gap: 3 },
  cartLineTotal: { color: Colors.textSecondary, fontSize: 12 },
  subtotalRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  checkoutHeading: { color: Colors.text, fontSize: 14, fontWeight: '700', marginTop: Spacing.sm },
  cartRow: {
    alignItems: 'center',
    borderBottomColor: Colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: Spacing.sm,
  },
  cartName: {
    color: Colors.text,
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  quantityControls: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  quantityButton: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: 8,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  quantityText: {
    color: Colors.primaryDark,
    fontSize: 14,
    fontWeight: '700',
  },
  checkoutInput: {
    backgroundColor: Colors.surface,
    borderColor: Colors.borderStrong,
    borderRadius: 10,
    borderWidth: 1,
    color: Colors.text,
    fontSize: 15,
    minHeight: 48,
    includeFontPadding: false,
    paddingHorizontal: Spacing.md,
    textAlignVertical: 'center',
  },
  addressInput: {
    borderColor: Colors.borderStrong,
    fontSize: 15,
    includeFontPadding: false,
    minHeight: 54,
    paddingVertical: Spacing.md,
    textAlignVertical: 'center',
  },
  deliveryRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  halfInput: {
    flex: 1,
  },
  paymentNote: {
    color: Colors.textSecondary,
    fontSize: 11,
    lineHeight: 17,
  },
  pressed: {
    opacity: 0.75,
  },
});
