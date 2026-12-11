import { Feather } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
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

function MainTabs() {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const bottomInset = Math.max(insets.bottom, 8);
  const tabLabels = {
    Home: t('tabHome'),
    Doctors: t('tabDoctors'),
    Tests: t('tabTests'),
    Medicines: t('tabMedicines'),
    More: t('tabMore'),
  };

  return (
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
