import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton, LoadingScreen, uiStyles } from '@/components/ui';
import { colors } from '@/constants/colors';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage, type AppLanguage } from '@/contexts/language-context';
import { API_URL } from '@/lib/api';

function LanguageSelector() {
  const { language, setLanguage, t } = useLanguage();
  const options: { value: AppLanguage; label: string }[] = [
    { value: 'az', label: t('language.azerbaijani') },
    { value: 'en', label: t('language.english') },
  ];

  return (
    <View style={[uiStyles.card, styles.languageSection]}>
      <Text style={uiStyles.sectionTitle}>{t('language.title')}</Text>
      <View style={styles.languageRow}>
        {options.map((option) => (
          <Pressable
            accessibilityRole="button"
            key={option.value}
            onPress={() => setLanguage(option.value)}
            style={[
              styles.languageButton,
              language === option.value && styles.languageButtonActive,
            ]}>
            <Text style={[
              styles.languageText,
              language === option.value && styles.languageTextActive,
            ]}>
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function AccountScreen() {
  const { user, loading, logout } = useAuth();
  const { t } = useLanguage();

  if (loading) return <LoadingScreen />;

  if (!user) {
    return (
      <SafeAreaView edges={['left', 'right']} style={styles.screen}>
        <ScrollView contentContainerStyle={styles.guest}>
          <Text style={styles.logo}>Bağımdan</Text>
          <Text style={uiStyles.title}>{t('account.guestTitle')}</Text>
          <Text style={uiStyles.subtitle}>{t('account.guestSubtitle')}</Text>
          <LanguageSelector />
          <AppButton title={t('account.signInEmail')} onPress={() => router.push('/auth/login')} />
          <AppButton
            title={t('account.create')}
            variant="secondary"
            onPress={() => router.push('/auth/register')}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }

  const seller = user.role === 'farmer' || user.role === 'admin';

  const signOut = () => Alert.alert(t('account.signOutQuestion'), t('account.signOutMessage'), [
    { text: t('common.cancel'), style: 'cancel' },
    {
      text: t('account.signOut'),
      style: 'destructive',
      onPress: async () => {
        await logout();
        router.replace('/(tabs)');
      },
    },
  ]);

  return (
    <SafeAreaView edges={['left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.profile}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user.first_name?.[0]}{user.last_name?.[0]}</Text>
          </View>
          <View style={styles.profileText}>
            <Text style={styles.name}>{user.first_name} {user.last_name}</Text>
            <Text style={styles.email}>{user.email}</Text>
            <Text style={styles.role}>
              {seller ? t('account.sellerAccount') : t('account.buyerAccount')}
            </Text>
          </View>
        </View>

        {seller ? (
          <View style={[uiStyles.card, styles.section]}>
            <Text style={uiStyles.sectionTitle}>{t('account.sellerTools')}</Text>
            <Text style={uiStyles.subtitle}>{t('account.sellerToolsMessage')}</Text>
            <AppButton
              title={t('account.manageListings')}
              onPress={() => router.push('/seller/listings')}
            />
            <AppButton
              title={t('account.publishListing')}
              variant="secondary"
              onPress={() => router.push('/seller/listings/new')}
            />
            <AppButton
              title={t('account.editContact')}
              variant="ghost"
              onPress={() => router.push('/seller/profile')}
            />
          </View>
        ) : (
          <View style={[uiStyles.card, styles.section]}>
            <Text style={uiStyles.sectionTitle}>{t('account.advertiseTitle')}</Text>
            <Text style={uiStyles.subtitle}>{t('account.advertiseMessage')}</Text>
          </View>
        )}

        <LanguageSelector />

        <View style={[uiStyles.card, styles.section]}>
          <Text style={uiStyles.sectionTitle}>{t('account.connection')}</Text>
          <Text selectable style={styles.connection}>{API_URL}</Text>
          <Text style={styles.hint}>{t('account.connectionHint')}</Text>
        </View>

        <AppButton title={t('account.signOut')} variant="danger" onPress={signOut} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, gap: 16 },
  guest: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 16 },
  logo: { color: colors.primary, fontSize: 21, fontWeight: '800', letterSpacing: 0.3 },
  profile: {
    backgroundColor: colors.primaryDark,
    borderRadius: 22,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.primaryDark, fontSize: 20, fontWeight: '800' },
  profileText: { flex: 1 },
  name: { color: colors.white, fontSize: 20, fontWeight: '800' },
  email: { color: '#DCE7DF', fontSize: 14, marginTop: 3 },
  role: { color: '#F2C56F', fontSize: 12, fontWeight: '700', marginTop: 7 },
  section: { gap: 12 },
  languageSection: { gap: 12 },
  languageRow: { flexDirection: 'row', gap: 8 },
  languageButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
  },
  languageButtonActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  languageText: { color: colors.text, fontSize: 13, fontWeight: '700' },
  languageTextActive: { color: colors.white },
  connection: { color: colors.primaryDark, fontSize: 14, fontWeight: '600' },
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
});
