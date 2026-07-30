import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { AppButton, FormField, LoadingScreen, uiStyles } from '@/components/ui';
import { colors } from '@/constants/colors';
import { useAuth } from '@/contexts/auth-context';
import { api } from '@/lib/api';
import { useLanguage } from '@/contexts/language-context';

export default function SellerProfileScreen() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { t } = useLanguage();
  const [form, setForm] = useState({
    farm_name: '',
    farm_location: '',
    farm_description: '',
    phone: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const seller = user?.role === 'farmer' || user?.role === 'admin';

  useEffect(() => {
    if (!seller) {
      setLoading(false);
      return;
    }
    api.farmer.profile()
      .then((profile) => setForm({
        farm_name: profile.farm_name || '',
        farm_location: profile.farm_location || '',
        farm_description: profile.farm_description || '',
        phone: profile.phone || '',
      }))
      .catch((err) => setError(err instanceof Error ? err.message : t('seller.profileLoadError')))
      .finally(() => setLoading(false));
  }, [seller, t]);

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const save = async () => {
    if (!form.farm_name.trim() || !form.phone.trim()) {
      setError(t('seller.profileRequired'));
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.farmer.updateProfile({
        ...form,
        farm_name: form.farm_name.trim(),
        phone: form.phone.trim(),
      });
      await refreshUser();
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('seller.profileSaveError'));
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) return <LoadingScreen />;
  if (!user || !seller) {
    return (
      <View style={styles.center}>
        <Text style={styles.centerTitle}>{t('seller.accountRequired')}</Text>
        <AppButton title={t('common.goBack')} onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screen}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View>
          <Text style={uiStyles.title}>{t('seller.publicContact')}</Text>
          <Text style={uiStyles.subtitle}>
            {t('seller.publicContactMessage')}
          </Text>
        </View>
        <View style={[uiStyles.card, styles.form]}>
          <FormField
            label={t('register.sellerName')}
            value={form.farm_name}
            onChangeText={set('farm_name')}
          />
          <FormField
            label={t('register.publicPhone')}
            value={form.phone}
            onChangeText={set('phone')}
            keyboardType="phone-pad"
            placeholder="+994 50 000 00 00"
          />
          <FormField
            label={t('register.location')}
            value={form.farm_location}
            onChangeText={set('farm_location')}
          />
          <FormField
            label={t('register.aboutProducts')}
            value={form.farm_description}
            onChangeText={set('farm_description')}
            multiline
          />
        </View>
        <Text style={styles.email}>
          {t('seller.contactEmail', { email: user.email })}
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <AppButton title={t('seller.saveContact')} onPress={save} loading={saving} />
        <AppButton title={t('common.cancel')} variant="ghost" onPress={() => router.back()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, paddingBottom: 40, gap: 16 },
  form: { gap: 15 },
  email: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  error: {
    color: colors.danger,
    backgroundColor: colors.dangerSoft,
    borderRadius: 12,
    padding: 12,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 20,
    backgroundColor: colors.background,
  },
  centerTitle: { color: colors.text, fontSize: 21, fontWeight: '800' },
});
