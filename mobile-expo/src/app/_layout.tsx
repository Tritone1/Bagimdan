import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@/contexts/auth-context';
import { LanguageProvider, useLanguage } from '@/contexts/language-context';
import { colors } from '@/constants/colors';

function AppStack() {
  const { t } = useLanguage();

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.primaryDark,
          headerTitleStyle: { fontWeight: '700' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="auth/login" options={{ title: t('nav.signIn'), presentation: 'modal' }} />
        <Stack.Screen name="auth/register" options={{ title: t('nav.createAccount'), presentation: 'modal' }} />
        <Stack.Screen name="products/[id]" options={{ title: t('nav.listingDetails') }} />
        <Stack.Screen name="buy-requests/new" options={{ title: t('nav.newListing') }} />
        <Stack.Screen name="seller/profile" options={{ title: t('nav.sellerContact') }} />
        <Stack.Screen name="seller/listings/index" options={{ title: t('nav.myListings') }} />
        <Stack.Screen name="seller/listings/new" options={{ title: t('nav.newListing') }} />
        <Stack.Screen name="seller/listings/[id]" options={{ title: t('nav.editListing') }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <AuthProvider>
          <AppStack />
        </AuthProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
