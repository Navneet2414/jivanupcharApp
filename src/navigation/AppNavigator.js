import { Feather } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useRef } from 'react';
import { Animated, Dimensions, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../constants/theme';
import { useLanguage } from '../context/LanguageContext';
import AboutScreen from '../screens/AboutScreen';
import AccountScreen from '../screens/AccountScreen';
import BookAppointmentScreen from '../screens/BookAppointmentScreen';
import DashboardScreen from '../screens/DashboardScreen';
import DoctorDetailsScreen from '../screens/DoctorDetailsScreen';
import DoctorsScreen from '../screens/DoctorsScreen';
import EmergencyCareScreen from '../screens/EmergencyCareScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import HealthArticleDetailsScreen from '../screens/HealthArticleDetailsScreen';
import HealthArticlesScreen from '../screens/HealthArticlesScreen';
import HealthAssistantScreen from '../screens/HealthAssistantScreen';
import HelpCenterScreen from '../screens/HelpCenterScreen';
import HomeScreen from '../screens/HomeScreen';
import LabBookingScreen from '../screens/LabBookingScreen';
import LabDetailsScreen from '../screens/LabDetailsScreen';
import LaboratoryScreen from '../screens/LaboratoryScreen';
import MedicinesScreen from '../screens/MedicinesScreen';
import MoreScreen from '../screens/MoreScreen';
import MyBookingsScreen from '../screens/MyBookingsScreen';
import MyProfileScreen from '../screens/MyProfileScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import VerifyOTPScreen from '../screens/VerifyOTPScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const tabIcons = {
  Home: 'home',
  Doctors: 'users',
  Tests: 'activity',
  Medicines: 'shopping-bag',
  More: 'menu',
};

function MainTabs({ navigation }) {
  const insets = useSafeAreaInsets();
  const { language, t } = useLanguage();
  const bottomInset = Math.max(insets.bottom, 8);
  const tabLabels = {
    Home: t('tabHome'),
    Doctors: t('tabDoctors'),
    Tests: t('tabTests'),
    Medicines: t('tabMedicines'),
    More: t('tabMore'),
  };

  const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
  const initialX = screenWidth - 130;
  const initialY = screenHeight - (136 + bottomInset);
  const pan = useRef(new Animated.ValueXY({ x: initialX, y: initialY })).current;
  const posRef = useRef({ x: initialX, y: initialY });
  const movedRef = useRef(false);

  const fabPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        movedRef.current = false;
        pan.setOffset({ x: posRef.current.x, y: posRef.current.y });
        pan.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: (_, g) => {
        if (Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5) {
          movedRef.current = true;
        }
        pan.setValue({ x: g.dx, y: g.dy });
      },
      onPanResponderRelease: (_, g) => {
        pan.flattenOffset();
        const maxX = Math.max(12, screenWidth - 126);
        const maxY = Math.max(60, screenHeight - (78 + bottomInset));
        const clampedX = Math.min(Math.max(12, posRef.current.x + g.dx), maxX);
        const clampedY = Math.min(Math.max(52, posRef.current.y + g.dy), maxY);
        posRef.current = { x: clampedX, y: clampedY };
        pan.setValue({ x: clampedX, y: clampedY });
        if (!movedRef.current) {
          navigation.navigate('HealthAssistant');
        }
      },
    }),
  ).current;

  return (
    <View style={styles.tabsWrapper}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarHideOnKeyboard: true,
          tabBarActiveTintColor: Colors.primary,
          tabBarInactiveTintColor: Colors.textLight,
          tabBarLabelStyle: { fontSize: 11, fontWeight: '700', marginTop: 2 },
          tabBarStyle: {
            backgroundColor: Colors.surface,
            borderTopColor: Colors.border,
            borderTopWidth: 1,
            height: 64 + bottomInset,
            paddingBottom: bottomInset,
            paddingTop: 8,
            elevation: 12,
            shadowColor: '#183b32',
            shadowOpacity: 0.08,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: -3 },
          },
          tabBarIcon: ({ color }) => (
            <Feather name={tabIcons[route.name]} size={20} color={color} />
          ),
          tabBarLabel: tabLabels[route.name] || route.name,
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Doctors" component={DoctorsScreen} />
        <Tab.Screen name="Tests" component={LaboratoryScreen} />
        <Tab.Screen name="Medicines" component={MedicinesScreen} />
        <Tab.Screen name="More" component={MoreScreen} />
      </Tab.Navigator>
      <Animated.View
        {...fabPanResponder.panHandlers}
        accessibilityRole="button"
        accessibilityLabel={language === 'hi' ? 'AI स्वास्थ्य सहायक खोलें' : 'Open AI Health Assistant'}
        style={[
          styles.aiFab,
          { transform: pan.getTranslateTransform() },
        ]}
      >
        <Feather name="message-circle" size={18} color="#ffffff" />
        <Text style={styles.aiFabText}>{language === 'hi' ? 'जीवन उपचार AI' : 'JivanUpchar AI'}</Text>
      </Animated.View>
    </View>
  );
}

export default function AppNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="About" component={AboutScreen} />
      <Stack.Screen name="Dashboard" component={DashboardScreen} />
      <Stack.Screen name="DoctorDetails" component={DoctorDetailsScreen} />
      <Stack.Screen name="BookAppointment" component={BookAppointmentScreen} />
      <Stack.Screen name="LabBooking" component={LabBookingScreen} />
      <Stack.Screen name="LabDetails" component={LabDetailsScreen} />
      <Stack.Screen name="HealthArticles" component={HealthArticlesScreen} />
      <Stack.Screen name="HealthArticleDetails" component={HealthArticleDetailsScreen} />
      <Stack.Screen name="HealthAssistant" component={HealthAssistantScreen} />
      <Stack.Screen name="MyProfile" component={MyProfileScreen} />
      <Stack.Screen name="MyBookings" component={MyBookingsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="HelpCenter" component={HelpCenterScreen} />
      <Stack.Screen name="EmergencyCare" component={EmergencyCareScreen} />
      <Stack.Screen name="VerifyOTP" component={VerifyOTPScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="Login">
        {(props) => <AccountScreen {...props} mode="login" />}
      </Stack.Screen>
      <Stack.Screen name="SignUp">
        {(props) => <AccountScreen {...props} mode="signup" />}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  tabsWrapper: {
    flex: 1,
  },
  aiFab: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderColor: '#ffffff',
    borderRadius: 999,
    borderWidth: 2,
    elevation: 6,
    flexDirection: 'row',
    gap: 6,
    left: 0,
    paddingHorizontal: 14,
    paddingVertical: 11,
    position: 'absolute',
    shadowColor: '#0f766e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    top: 0,
  },
  aiFabPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  aiFabText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
