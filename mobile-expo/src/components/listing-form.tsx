import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { AppButton, FormField, LoadingScreen, uiStyles } from '@/components/ui';
import { colors } from '@/constants/colors';
import { useAuth } from '@/contexts/auth-context';
import { api, mediaUrl } from '@/lib/api';
import type { Category } from '@/lib/types';
import { useLanguage } from '@/contexts/language-context';

type ListingFormProps = { productId?: string };

const units = ['kg', 'g', 'liter', 'ml', 'piece', 'dozen', 'bunch', 'box'];

export function ListingForm({ productId }: ListingFormProps) {
  const { user, loading: authLoading } = useAuth();
  const { t, categoryName, unitName, statusName } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [initialLoading, setInitialLoading] = useState(Boolean(productId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [asset, setAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [existingImage, setExistingImage] = useState('');
  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    sale_price: '',
    stock_quantity: '',
    unit: 'kg',
    category_id: '',
    is_organic: false,
    is_seasonal: false,
    status: 'published' as 'published' | 'draft' | 'archived',
  });

  const seller = user?.role === 'farmer' || user?.role === 'admin';

  useEffect(() => {
    api.categories().then(setCategories).catch(() => undefined);
    if (productId && seller) {
      api.farmer.product(productId)
        .then((product) => {
          setForm({
            name: product.name || '',
            description: product.description || '',
            price: String(product.price || ''),
            sale_price: product.sale_price ? String(product.sale_price) : '',
            stock_quantity: String(product.stock_quantity ?? ''),
            unit: product.unit || 'kg',
            category_id: product.category_id || '',
            is_organic: Boolean(product.is_organic),
            is_seasonal: Boolean(product.is_seasonal),
            status: product.status || 'published',
          });
          setExistingImage(product.image_url || '');
        })
        .catch((err) => setError(err instanceof Error ? err.message : t('form.loadError')))
        .finally(() => setInitialLoading(false));
    } else {
      setInitialLoading(false);
    }
  }, [productId, seller, t]);

  const set = (key: keyof typeof form) => (value: string | boolean) =>
    setForm((current) => ({ ...current, [key]: value }));

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(t('form.photoPermissionTitle'), t('form.photoPermissionMessage'));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.82,
    });
    if (!result.canceled) setAsset(result.assets[0]);
  };

  const submit = async () => {
    const price = Number(form.price);
    const salePrice = form.sale_price ? Number(form.sale_price) : null;
    const quantity = Number(form.stock_quantity || 0);
    if (!form.name.trim() || !Number.isFinite(price) || price <= 0) {
      setError(t('form.namePriceError'));
      return;
    }
    if (salePrice !== null && (!Number.isFinite(salePrice) || salePrice >= price)) {
      setError(t('form.salePriceError'));
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 0) {
      setError(t('form.quantityError'));
      return;
    }

    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        price,
        sale_price: salePrice,
        stock_quantity: quantity,
        category_id: form.category_id || null,
      };
      const product = productId
        ? await api.products.update(productId, payload)
        : await api.products.create(payload);
      if (asset) await api.uploadProductImage(product.id, asset);
      router.replace('/seller/listings');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('form.saveError'));
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || initialLoading) return <LoadingScreen />;

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.centerTitle}>{t('form.signInRequired')}</Text>
        <AppButton title={t('common.signIn')} onPress={() => router.replace('/auth/login')} />
      </View>
    );
  }

  if (!seller) {
    return (
      <View style={styles.center}>
        <Text style={styles.centerTitle}>{t('seller.accountRequired')}</Text>
        <Text style={styles.centerMessage}>
          {t('form.buyerCannotPublish')}
        </Text>
        <AppButton title={t('common.goBack')} onPress={() => router.back()} />
      </View>
    );
  }

  const preview = asset?.uri || mediaUrl(existingImage);

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={styles.screen}
      contentContainerStyle={styles.content}>
      <View>
        <Text style={uiStyles.title}>
          {productId ? t('form.editTitle') : t('form.createTitle')}
        </Text>
        <Text style={uiStyles.subtitle}>
          {t('form.subtitle')}
        </Text>
      </View>

      <View style={[uiStyles.card, styles.section]}>
        <Text style={uiStyles.sectionTitle}>{t('form.photo')}</Text>
        <Pressable onPress={pickImage} style={styles.imagePicker}>
          {preview ? (
            <Image source={{ uri: preview }} style={styles.image} />
          ) : (
            <View style={[styles.image, styles.imagePlaceholder]}>
              <Text style={styles.imageIcon}>+</Text>
              <Text style={styles.imageHint}>{t('form.choosePhotoHint')}</Text>
            </View>
          )}
        </Pressable>
        <AppButton
          title={preview ? t('form.changePhoto') : t('form.choosePhoto')}
          variant="ghost"
          onPress={pickImage}
        />
      </View>

      <View style={[uiStyles.card, styles.section]}>
        <Text style={uiStyles.sectionTitle}>{t('form.productDetails')}</Text>
        <FormField
          label={t('form.productName')}
          value={form.name}
          onChangeText={set('name')}
          placeholder={t('form.productPlaceholder')}
        />
        <FormField
          label={t('form.description')}
          value={form.description}
          onChangeText={set('description')}
          multiline
          placeholder={t('form.descriptionPlaceholder')}
        />
        <Text style={styles.label}>{t('form.category')}</Text>
        <View style={styles.choiceWrap}>
          {categories.map((category) => (
            <Pressable
              key={category.id}
              onPress={() => set('category_id')(category.id)}
              style={[
                styles.choice,
                form.category_id === category.id && styles.choiceActive,
              ]}>
              <Text style={[
                styles.choiceText,
                form.category_id === category.id && styles.choiceTextActive,
              ]}>
                {categoryName(category)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={[uiStyles.card, styles.section]}>
        <Text style={uiStyles.sectionTitle}>{t('form.priceAvailability')}</Text>
        <FormField
          label={t('form.price')}
          value={form.price}
          onChangeText={set('price')}
          keyboardType="decimal-pad"
          placeholder="0.00"
        />
        <FormField
          label={t('form.salePrice')}
          value={form.sale_price}
          onChangeText={set('sale_price')}
          keyboardType="decimal-pad"
          placeholder="0.00"
        />
        <FormField
          label={t('form.quantity')}
          value={form.stock_quantity}
          onChangeText={set('stock_quantity')}
          keyboardType="number-pad"
          placeholder="0"
        />
        <Text style={styles.label}>{t('form.unit')}</Text>
        <View style={styles.choiceWrap}>
          {units.map((unit) => (
            <Pressable
              key={unit}
              onPress={() => set('unit')(unit)}
              style={[styles.choice, form.unit === unit && styles.choiceActive]}>
              <Text style={[styles.choiceText, form.unit === unit && styles.choiceTextActive]}>
                {unitName(unit)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={[uiStyles.card, styles.section]}>
        <Text style={uiStyles.sectionTitle}>{t('form.attributes')}</Text>
        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={styles.switchTitle}>{t('common.organic')}</Text>
            <Text style={styles.switchHint}>{t('form.organicHint')}</Text>
          </View>
          <Switch
            value={form.is_organic}
            onValueChange={set('is_organic')}
            trackColor={{ false: colors.border, true: colors.primarySoft }}
            thumbColor={form.is_organic ? colors.primary : colors.textMuted}
          />
        </View>
        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={styles.switchTitle}>{t('common.seasonal')}</Text>
            <Text style={styles.switchHint}>{t('form.seasonalHint')}</Text>
          </View>
          <Switch
            value={form.is_seasonal}
            onValueChange={set('is_seasonal')}
            trackColor={{ false: colors.border, true: colors.primarySoft }}
            thumbColor={form.is_seasonal ? colors.primary : colors.textMuted}
          />
        </View>
      </View>

      {productId ? (
        <View style={[uiStyles.card, styles.section]}>
          <Text style={uiStyles.sectionTitle}>{t('form.visibility')}</Text>
          <View style={styles.choiceWrap}>
            {(['published', 'draft', 'archived'] as const).map((status) => (
              <Pressable
                key={status}
                onPress={() => set('status')(status)}
                style={[styles.choice, form.status === status && styles.choiceActive]}>
                <Text style={[
                  styles.choiceText,
                  form.status === status && styles.choiceTextActive,
                ]}>
                  {statusName(status)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <AppButton
        title={productId ? t('form.saveChanges') : t('form.publish')}
        onPress={submit}
        loading={saving}
      />
      <AppButton title={t('common.cancel')} variant="ghost" onPress={() => router.back()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, paddingBottom: 44, gap: 16 },
  section: { gap: 14 },
  imagePicker: { borderRadius: 15, overflow: 'hidden' },
  image: { width: '100%', height: 220, backgroundColor: colors.surfaceMuted },
  imagePlaceholder: { alignItems: 'center', justifyContent: 'center', gap: 5 },
  imageIcon: { color: colors.primary, fontSize: 42, lineHeight: 45 },
  imageHint: { color: colors.textMuted, fontWeight: '600' },
  label: { color: colors.text, fontSize: 14, fontWeight: '600' },
  choiceWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  choiceActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  choiceText: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  choiceTextActive: { color: colors.white },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  switchText: { flex: 1 },
  switchTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  switchHint: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  error: {
    color: colors.danger,
    backgroundColor: colors.dangerSoft,
    borderRadius: 12,
    padding: 12,
    lineHeight: 20,
  },
  center: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  centerTitle: { color: colors.text, fontSize: 22, fontWeight: '800' },
  centerMessage: { color: colors.textMuted, textAlign: 'center' },
});
