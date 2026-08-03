import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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

  if (product.listing_type === 'BUY') {
    return <BuyRequestDetails product={product} reload={load} />;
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

function BuyRequestDetails({ product, reload }: { product: Product; reload: () => Promise<void> }) {
  const { user } = useAuth();
  const { language, unitName } = useLanguage();
  const text = language === 'az' ? {
    badge: 'ALIŞ SORĞUSU', by: 'Alıcı', target: 'Hədəf qiymət', flexible: 'Təkliflərə açıq',
    quantity: 'Tələb olunan miqdar', deadline: 'Lazım olan tarix', responses: 'Satıcı cavabları', empty: 'Hələ cavab yoxdur.',
    respond: 'Təklif göndər', quote: 'Qiymətiniz (istəyə bağlı)', message: 'Məhsul, keyfiyyət və çatdırılma şərtlərini yazın',
    send: 'Təklif göndər', sent: 'Təklif göndərildi', failed: 'Təklif göndərilə bilmədi',
    sellerLogin: 'Cavab vermək üçün satıcı hesabı ilə daxil olun.', signIn: 'Daxil ol', private: 'Tam cavabları və əlaqə məlumatlarını yalnız sorğunun sahibi görür.',
  } : {
    badge: 'BUY REQUEST', by: 'Buyer', target: 'Target price', flexible: 'Open to offers',
    quantity: 'Requested quantity', deadline: 'Needed by', responses: 'Seller responses', empty: 'No responses yet.',
    respond: 'Send an offer', quote: 'Your price (optional)', message: 'Describe the product, quality, and delivery terms',
    send: 'Send offer', sent: 'Offer sent', failed: 'Could not send offer',
    sellerLogin: 'Sign in with a seller account to respond.', signIn: 'Sign in', private: 'Only the request owner sees full responses and seller contact details.',
  };
  const [quote, setQuote] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const isOwner = user?.id === product.buyer_id;

  const send = async () => {
    if (message.trim().length < 10) {
      Alert.alert(text.failed, text.message);
      return;
    }
    setSending(true);
    try {
      await api.products.respondToBuyRequest(product.id, { quote_price: quote, message });
      setMessage('');
      Alert.alert(text.sent);
      await reload();
    } catch (error) {
      Alert.alert(text.failed, error instanceof Error ? error.message : '');
    } finally {
      setSending(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={buyStyles.content} keyboardShouldPersistTaps="handled">
      <View style={buyStyles.hero}>
        <Text style={buyStyles.heroIcon}>🔎</Text>
        <Text style={buyStyles.badge}>{text.badge}</Text>
      </View>
      <View style={buyStyles.heading}>
        <Text style={styles.title}>{product.name}</Text>
        <Text style={styles.body}>{text.by}: {product.buyer_name}</Text>
      </View>
      <View style={[uiStyles.card, styles.section]}>
        <Text style={styles.body}>{product.description}</Text>
      </View>
      <View style={buyStyles.metrics}>
        <View style={buyStyles.metric}><Text style={buyStyles.metricLabel}>{text.target}</Text><Text style={buyStyles.metricValue}>{product.price == null ? text.flexible : `₼${Number(product.price).toFixed(2)} / ${unitName(product.unit)}`}</Text></View>
        {product.stock_quantity ? <View style={buyStyles.metric}><Text style={buyStyles.metricLabel}>{text.quantity}</Text><Text style={buyStyles.metricValue}>{product.stock_quantity} {unitName(product.unit)}</Text></View> : null}
        {product.available_until ? <View style={buyStyles.metric}><Text style={buyStyles.metricLabel}>{text.deadline}</Text><Text style={buyStyles.metricValue}>{new Date(product.available_until).toLocaleDateString()}</Text></View> : null}
      </View>

      {isOwner ? (
        <View style={[uiStyles.card, styles.section]}>
          <Text style={uiStyles.sectionTitle}>{text.responses} ({product.response_count || 0})</Text>
          {!product.responses?.length ? <Text style={styles.body}>{text.empty}</Text> : product.responses.map(response => (
            <View key={response.id} style={buyStyles.response}>
              <View style={buyStyles.responseHeader}><Text style={buyStyles.responseSeller}>{response.farm_name || response.seller_name}</Text>{response.quote_price ? <Text style={buyStyles.responsePrice}>₼{Number(response.quote_price).toFixed(2)}</Text> : null}</View>
              <Text style={styles.body}>{response.message}</Text>
              {response.seller_phone ? <AppButton title={response.seller_phone} onPress={() => openExternal(`tel:${response.seller_phone}`, text.failed, '')} /> : null}
              {response.seller_email ? <AppButton title={response.seller_email} variant="ghost" onPress={() => openExternal(`mailto:${response.seller_email}`, text.failed, '')} /> : null}
            </View>
          ))}
        </View>
      ) : user?.role === 'farmer' ? (
        <View style={[uiStyles.card, styles.section]}>
          <Text style={uiStyles.sectionTitle}>{text.respond}</Text>
          <TextInput value={quote} onChangeText={setQuote} keyboardType="decimal-pad" placeholder={text.quote} placeholderTextColor={colors.textMuted} style={buyStyles.input} />
          <TextInput value={message} onChangeText={setMessage} multiline placeholder={text.message} placeholderTextColor={colors.textMuted} style={[buyStyles.input, buyStyles.textarea]} />
          <AppButton title={text.send} onPress={send} loading={sending} />
        </View>
      ) : !user ? (
        <View style={[uiStyles.card, styles.section]}><Text style={styles.body}>{text.sellerLogin}</Text><AppButton title={text.signIn} onPress={() => router.push('/auth/login')} /></View>
      ) : null}

      <Text style={styles.disclaimer}>{text.private}</Text>
    </ScrollView>
  );
}

const buyStyles = StyleSheet.create({
  content: { paddingBottom: 40 },
  hero: { height: 210, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF3D6', gap: 10 },
  heroIcon: { fontSize: 54 },
  badge: { color: '#704600', fontSize: 13, fontWeight: '900', letterSpacing: 1 },
  heading: { padding: 18, gap: 7 },
  metrics: { margin: 18, marginBottom: 6, gap: 10 },
  metric: { minHeight: 60, borderRadius: 14, padding: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  metricLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  metricValue: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 4 },
  response: { gap: 10, paddingTop: 14, marginTop: 4, borderTopWidth: 1, borderTopColor: colors.border },
  responseHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  responseSeller: { flex: 1, color: colors.text, fontSize: 16, fontWeight: '800' },
  responsePrice: { color: colors.primaryDark, fontSize: 18, fontWeight: '900' },
  input: { minHeight: 50, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.surface, color: colors.text, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  textarea: { minHeight: 120, textAlignVertical: 'top' },
});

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
