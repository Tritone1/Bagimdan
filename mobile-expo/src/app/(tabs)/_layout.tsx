import { Tabs } from 'expo-router';
import { StyleSheet, Text, type ColorValue } from 'react-native';
import { colors } from '@/constants/colors';
import { useLanguage } from '@/contexts/language-context';

const icon = (symbol: string, color: ColorValue) => (
  <Text style={[styles.icon, { color }]}>{symbol}</Text>
);

export default function TabsLayout() {
  const { t } = useLanguage();

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.primaryDark,
        headerTitleStyle: { fontWeight: '800' },
        headerShadowVisible: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 64,
          paddingTop: 6,
          paddingBottom: 8,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}>
      <Tabs.Screen
        name="index"
        options={{ title: t('nav.discover'), tabBarIcon: ({ color }) => icon('⌂', color) }}
      />
      <Tabs.Screen
        name="saved"
        options={{ title: t('nav.saved'), tabBarIcon: ({ color }) => icon('♡', color) }}
      />
      <Tabs.Screen
        name="account"
        options={{ title: t('nav.account'), tabBarIcon: ({ color }) => icon('●', color) }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  icon: { fontSize: 23, lineHeight: 25, fontWeight: '700' },
});
