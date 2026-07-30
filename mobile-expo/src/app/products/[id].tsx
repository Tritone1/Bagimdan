import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppButton, LoadingScreen, uiStyles } from '@/components/ui';
import { colors } from '@/constants/colors';
import { useAuth } from '@/contexts/auth-context';
import { api, mediaUrl } from '@/lib/api';
import type { Product } from '@/lib/types';
import { useLanguage } from '@/contexts/language-context';

const openExternal = async (url: string, title: string, message: string) => {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(title, message);
  }
};

export default function ProductDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { t, categoryName, unitName } = useLanguage();
  const [product, setProduct] = useState<Product | null>(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!id) return;
    setError('');
    try {
      const result = await api.products.get(id);
      setProduct(result);
      if (user) {
        const check = await api.wishlist.check(id).catch(() => ({ inWishlist: false }));
        setSaved(check.inWishlist);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('details.loadError'));
    } finally {
      setLoading(false);
    }
  }, [id, t, user]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleSaved = async () => {
    if (!user) {
      router.push('/auth/login');
      return;
    }
    if (!product) return;
    setSaving(true);
    try {
      if (saved) await api.wishlist.remove(product.id);
      else await api.wishlist.add(product.id);
      setSaved((current) => !current);
    } catch (err) {
      Alert.alert(t('details.saveError'), err instanceof Error ? err.message : '');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingScreen />;
  if (!product) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>{t('details.unavailable')}</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        <AppButton title={t('common.goBack')} onPress={() => router.back()} />
      </View>
    );
  }

  const price = product.sale_price || product.price;
  const phone = product.contact_phone?.trim();
  const email = product.contact_email?.trim();
  const whatsappPhone = phone?.replace(/[^\d]/g, '');
  const image = product.images?.[0]?.image_url || product.image_url;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {image ? (
        <Image source={{ uri: mediaUrl(image) }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.placeholder]}><Text style={styles.placeholderIcon}>🌿</Text></View>
      )}

      <View style={styles.heading}>
        <View style={styles.headingText}>
          <Text style={styles.category}>
            {product.category_name
              ? categoryName({ name: product.category_name, slug: product.category_slug || undefined })
              : t('common.localProduct')}
          </Text>
          <Text style={styles.title}>{product.name}</Text>
          <Text style={styles.price}>₼{Number(price).toFixed(2)}
            <Text style={styles.unit}> / {unitName(product.unit)}</Text>
          </Text>
        </View>
        <Pressable
          disabled={saving}
          accessibilityLabel={saved ? t('details.removeSavedLabel') : t('details.saveLabel')}
          onPress={toggleSaved}
          style={[styles.save, saved && styles.saveActive]}>
          <Text style={[styles.saveText, saved && styles.saveTextActive]}>{saved ? '♥' : '♡'}</Text>
        </Pressable>
      </View>

      <View style={styles.badges}>
        {product.is_organic ? <Text style={styles.badge}>{t('common.organic')}</Text> : null}
        {product.is_seasonal ? <Text style={styles.badge}>{t('common.seasonal')}</Text> : null}
        {product.stock_quantity !== undefined ? (
          <Text style={styles.badge}>
            {product.stock_quantity} {unitName(product.unit || 'units')} {t('common.available')}
          </Text>
        ) : null}
      </View>

      {product.description ? (
        <View style={[uiStyles.card, styles.section]}>
          <Text style={uiStyles.sectionTitle}>{t('details.about')}</Text>
          <Text style={styles.body}>{product.description}</Text>
        </View>
      ) : null}

      <View style={[uiStyles.card, styles.section]}>
        <Text style={uiStyles.sectionTitle}>
          {product.farm_name || product.farmer_name || t('common.seller')}
        </Text>
        {product.farm_verified ? <Text style={styles.verified}>{t('details.verified')}</Text> : null}
        {product.farm_location ? (
          <Text style={styles.body}>{t('details.location', { location: product.farm_location })}</Text>
        ) : null}
        <Text style={styles.contactNote}>
          {t('details.contactNote')}
        </Text>

        {phone ? (
          <AppButton
            title={t('details.call', { phone })}
            onPress={() => openExternal(
              `tel:${phone}`,
              t('details.contactOpenError'),
              t('details.contactTryAnother'),
            )}
          />
        ) : null}
        {whatsappPhone ? (
          <AppButton
            title={t('details.whatsapp')}
            variant="secondary"
            onPress={() => openExternal(
              `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(t('details.whatsappMessage', { product: product.name }))}`,
              t('details.contactOpenError'),
              t('details.contactTryAnother'),
            )}
          />
        ) : null}
        {email ? (
          <AppButton
            title={t('details.email')}
            variant="ghost"
            onPress={() => openExternal(
              `mailto:${email}?subject=${encodeURIComponent(t('details.emailSubject', { product: product.name }))}`,
              t('details.contactOpenError'),
              t('details.contactTryAnother'),
            )}
          />
        ) : null}
        {!phone && !email ? (
          <Text style={styles.noContact}>{t('details.noContact')}</Text>
        ) : null}
      </View>

      <Text style={styles.disclaimer}>
        {t('details.disclaimer')}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 40 },
  image: { width: '100%', height: 310, backgroundColor: colors.surfaceMuted },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  placeholderIcon: { fontSize: 64 },
  heading: { padding: 18, paddingBottom: 8, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  headingText: { flex: 1 },
  category: { color: colors.primary, fontWeight: '700', fontSize: 13, marginBottom: 5 },
  title: { color: colors.text, fontWeight: '800', fontSize: 28, lineHeight: 34 },
  price: { color: colors.primaryDark, fontSize: 24, fontWeight: '800', marginTop: 9 },
  unit: { color: colors.textMuted, fontSize: 14, fontWeight: '500' },
  save: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  saveActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  saveText: { color: colors.primary, fontSize: 27, lineHeight: 30 },
  saveTextActive: { color: colors.white },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, paddingHorizontal: 18, marginBottom: 14 },
  badge: {
    color: colors.primaryDark,
    backgroundColor: colors.primarySoft,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 20,
    fontSize: 12,
    fontWeight: '700',
  },
  section: { marginHorizontal: 18, marginTop: 12, gap: 11 },
  body: { color: colors.textMuted, fontSize: 15, lineHeight: 23 },
  verified: { color: colors.success, fontSize: 13, fontWeight: '700' },
  contactNote: { color: colors.textMuted, fontSize: 14, lineHeight: 21, marginBottom: 3 },
  noContact: { color: colors.danger, fontSize: 14 },
  disclaimer: { color: colors.textMuted, fontSize: 12, lineHeight: 18, padding: 20, textAlign: 'center' },
  center: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  errorTitle: { color: colors.text, fontSize: 22, fontWeight: '800' },
  errorMessage: { color: colors.textMuted, textAlign: 'center', marginBottom: 8 },
});
