import { useEffect, useState } from 'react';
import { ActivityIndicator, Appearance, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { LanguageProvider } from './src/context/LanguageContext';
import { getAppearancePreference } from './src/services/settingsService';

export default function App() {
  const [AppNavigator, setAppNavigator] = useState(null);
  useEffect(() => {
    let active = true;
    getAppearancePreference().catch(() => 'system').then((mode) => {
      Appearance.setColorScheme(mode === 'system' ? 'auto' : mode);
      const Navigator = require('./src/navigation/AppNavigator').default;
      if (active) setAppNavigator(() => Navigator);
    });
    return () => { active = false; };
  }, []);

  if (!AppNavigator) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f8f7' }}><ActivityIndicator color="#0f766e" /></View>;

  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <AuthProvider>
          <NavigationContainer>
            <AppNavigator />
          </NavigationContainer>
        </AuthProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
