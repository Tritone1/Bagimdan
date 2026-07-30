import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { AppButton, FormField, uiStyles } from '@/components/ui';
import { colors } from '@/constants/colors';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import type { UserRole } from '@/lib/types';

export default function RegisterScreen() {
  const { register } = useAuth();
  const { t } = useLanguage();
  const [role, setRole] = useState<Extract<UserRole, 'buyer' | 'farmer'>>('buyer');
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    phone: '',
    farm_name: '',
    farm_location: '',
    farm_description: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async () => {
    if (!form.first_name.trim() || !form.last_name.trim() || !form.email.trim()) {
      setError(t('register.required'));
      return;
    }
    if (form.password.length < 8) {
      setError(t('register.passwordError'));
      return;
    }
    if (role === 'farmer' && (!form.phone.trim() || !form.farm_name.trim())) {
      setError(t('register.sellerRequired'));
      return;
    }

    setLoading(true);
    setError('');
    try {
      await register({
        ...form,
        email: form.email.trim().toLowerCase(),
        role,
      });
      router.replace('/(tabs)/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('register.failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screen}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.intro}>
          <Text style={uiStyles.title}>{t('register.title')}</Text>
          <Text style={uiStyles.subtitle}>
            {t('register.subtitle')}
          </Text>
        </View>

        <View style={styles.roleRow}>
          {[
            { value: 'buyer' as const, label: t('register.buyer'), hint: t('register.buyerHint') },
            { value: 'farmer' as const, label: t('register.seller'), hint: t('register.sellerHint') },
          ].map((option) => (
            <Pressable
              key={option.value}
              onPress={() => setRole(option.value)}
              style={[styles.role, role === option.value && styles.roleActive]}>
              <Text style={[styles.roleTitle, role === option.value && styles.roleTitleActive]}>
                {option.label}
              </Text>
              <Text style={[
                styles.roleHint,
                role === option.value && styles.roleHintActive,
              ]}>
                {option.hint}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.form}>
          <View style={styles.nameRow}>
            <View style={styles.flex}>
              <FormField label={t('register.firstName')} value={form.first_name} onChangeText={set('first_name')} />
            </View>
            <View style={styles.flex}>
              <FormField label={t('register.lastName')} value={form.last_name} onChangeText={set('last_name')} />
            </View>
          </View>
          <FormField
            label={t('auth.email')}
            value={form.email}
            onChangeText={set('email')}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          <FormField
            label={t('register.password')}
            value={form.password}
            onChangeText={set('password')}
            secureTextEntry
            autoComplete="new-password"
          />

          {role === 'farmer' ? (
            <>
              <FormField
                label={t('register.publicPhone')}
                value={form.phone}
                onChangeText={set('phone')}
                keyboardType="phone-pad"
                placeholder="+994 50 000 00 00"
              />
              <FormField
                label={t('register.sellerName')}
                value={form.farm_name}
                onChangeText={set('farm_name')}
              />
              <FormField
                label={t('register.location')}
                value={form.farm_location}
                onChangeText={set('farm_location')}
                placeholder={t('register.locationPlaceholder')}
              />
              <FormField
                label={t('register.aboutProducts')}
                value={form.farm_description}
                onChangeText={set('farm_description')}
                multiline
              />
            </>
          ) : null}

          {error ? <Text style={styles.error}>{error}</Text> : null}
          <AppButton title={t('nav.createAccount')} onPress={submit} loading={loading} />
          <AppButton
            title={t('register.already')}
            variant="ghost"
            onPress={() => router.replace('/auth/login')}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 44, gap: 20 },
  intro: { gap: 6 },
  roleRow: { flexDirection: 'row', gap: 10 },
  role: {
    flex: 1,
    padding: 16,
    borderRadius: 15,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  roleActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  roleTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  roleTitleActive: { color: colors.white },
  roleHint: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  roleHintActive: { color: '#DCE7DF' },
  form: { gap: 15 },
  nameRow: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
  error: {
    color: colors.danger,
    backgroundColor: colors.dangerSoft,
    borderRadius: 12,
    padding: 12,
    lineHeight: 20,
  },
});
