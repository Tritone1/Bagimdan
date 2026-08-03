import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { AppButton, FormField, LoadingScreen, uiStyles } from '@/components/ui';
import { colors } from '@/constants/colors';
import { useAuth } from '@/contexts/auth-context';
import { useLanguage } from '@/contexts/language-context';
import { api } from '@/lib/api';
import type { Category } from '@/lib/types';

const units = ['kg', 'g', 'liter', 'piece', 'dozen', 'box'];
const copy = {
  en: {
    title: 'Post what you are looking for', subtitle: 'Local sellers can reply with a price and a matching product.',
    signIn: 'Sign in or create a buyer account before posting a request.', action: 'Sign in',
    what: '1. What do you need?', titleLabel: 'Request title', titleHint: 'Looking for 100 kg of tomatoes',
    details: 'Details', detailsHint: 'Describe quality, variety, delivery needs, and timing.', category: 'Category',
    quantity: '2. Quantity', quantityLabel: 'Requested quantity', budget: '3. Budget and timing',
    price: 'Target price (optional)', deadline: 'Needed by (YYYY-MM-DD, optional)', publish: 'Publish buy request',
    success: 'Your buy request is live.', error: 'Could not publish request', selectCategory: 'Choose a category.',
  },
  az: {
    title: 'Axtardığınızı elan edin', subtitle: 'Yerli satıcılar qiymət və uyğun məhsulla cavab verə bilər.',
    signIn: 'Sorğu yerləşdirməzdən əvvəl daxil olun və ya alıcı hesabı yaradın.', action: 'Daxil ol',
    what: '1. Nə lazımdır?', titleLabel: 'Sorğunun başlığı', titleHint: '100 kq pomidor axtarıram',
    details: 'Ətraflı məlumat', detailsHint: 'Keyfiyyət, növ, çatdırılma və vaxtı qeyd edin.', category: 'Kateqoriya',
    quantity: '2. Miqdar', quantityLabel: 'Tələb olunan miqdar', budget: '3. Büdcə və vaxt',
    price: 'Hədəf qiymət (istəyə bağlı)', deadline: 'Lazım olan tarix (YYYY-MM-DD, istəyə bağlı)', publish: 'Alış sorğusunu dərc et',
    success: 'Alış sorğunuz dərc edildi.', error: 'Sorğu dərc edilə bilmədi', selectCategory: 'Kateqoriya seçin.',
  },
};

export default function NewBuyRequestScreen() {
  const { user, loading } = useAuth();
  const { language, categoryName, unitName } = useLanguage();
  const text = copy[language];
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '', description: '', category_id: '', stock_quantity: '', unit: 'kg', price: '', available_until: '',
  });

  useEffect(() => {
    api.categories().then(setCategories).catch(() => setCategories([]));
  }, []);

  if (loading) return <LoadingScreen />;
  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.heroIcon}>🔎</Text>
        <Text style={uiStyles.title}>{text.title}</Text>
        <Text style={[uiStyles.subtitle, styles.centerText]}>{text.signIn}</Text>
        <AppButton title={text.action} onPress={() => router.push('/auth/login')} style={styles.fullButton} />
      </View>
    );
  }

  const set = (key: keyof typeof form) => (value: string) => setForm(current => ({ ...current, [key]: value }));
  const submit = async () => {
    if (!form.name.trim() || form.description.trim().length < 10) {
      Alert.alert(text.error, text.detailsHint);
      return;
    }
    if (!form.category_id) {
      Alert.alert(text.error, text.selectCategory);
      return;
    }
    setSaving(true);
    try {
      const created = await api.products.createBuyRequest(form);
      Alert.alert(text.success);
      router.replace({ pathname: '/products/[id]', params: { id: created.id } });
    } catch (error) {
      Alert.alert(text.error, error instanceof Error ? error.message : '');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={uiStyles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View>
          <Text style={uiStyles.title}>{text.title}</Text>
          <Text style={[uiStyles.subtitle, styles.subtitle]}>{text.subtitle}</Text>
        </View>

        <View style={[uiStyles.card, styles.section]}>
          <Text style={uiStyles.sectionTitle}>{text.what}</Text>
          <FormField label={text.titleLabel} placeholder={text.titleHint} value={form.name} onChangeText={set('name')} maxLength={300} />
          <FormField label={text.details} placeholder={text.detailsHint} value={form.description} onChangeText={set('description')} multiline />
          <Text style={styles.label}>{text.category}</Text>
          <View style={styles.chips}>
            {categories.map(category => (
              <Pressable
                key={category.id}
                accessibilityRole="button"
                accessibilityState={{ selected: form.category_id === category.id }}
                onPress={() => set('category_id')(category.id)}
                style={[styles.chip, form.category_id === category.id && styles.chipActive]}>
                <Text style={[styles.chipText, form.category_id === category.id && styles.chipTextActive]}>{categoryName(category)}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={[uiStyles.card, styles.section]}>
          <Text style={uiStyles.sectionTitle}>{text.quantity}</Text>
          <FormField label={text.quantityLabel} keyboardType="number-pad" value={form.stock_quantity} onChangeText={set('stock_quantity')} />
          <View style={styles.chips}>
            {units.map(unit => (
              <Pressable key={unit} onPress={() => set('unit')(unit)} style={[styles.chip, form.unit === unit && styles.chipActive]}>
                <Text style={[styles.chipText, form.unit === unit && styles.chipTextActive]}>{unitName(unit)}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={[uiStyles.card, styles.section]}>
          <Text style={uiStyles.sectionTitle}>{text.budget}</Text>
          <FormField label={text.price} keyboardType="decimal-pad" value={form.price} onChangeText={set('price')} placeholder="₼ 0.00" />
          <FormField label={text.deadline} value={form.available_until} onChangeText={set('available_until')} placeholder="2026-09-01" autoCapitalize="none" />
        </View>

        <AppButton title={text.publish} onPress={submit} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18, paddingBottom: 40, gap: 16 },
  subtitle: { marginTop: 7 },
  section: { gap: 14 },
  label: { color: colors.text, fontSize: 14, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 14 },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.textMuted, fontWeight: '600' },
  chipTextActive: { color: colors.white },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24, backgroundColor: colors.background },
  centerText: { textAlign: 'center' },
  heroIcon: { fontSize: 48 },
  fullButton: { alignSelf: 'stretch' },
});
