import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { colors } from '@/constants/colors';
import { mediaUrl } from '@/lib/api';
import type { Product } from '@/lib/types';
import { useLanguage } from '@/contexts/language-context';

export function ProductCard({ product }: { product: Product }) {
  const { t, unitName } = useLanguage();
  const shownPrice = product.sale_price || product.price;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/products/[id]', params: { id: product.id } })}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {product.image_url ? (
        <Image source={{ uri: mediaUrl(product.image_url) }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.placeholder]}><Text style={styles.placeholderIcon}>🌿</Text></View>
      )}
      <View style={styles.body}>
        <View style={styles.badges}>
          {product.is_organic ? <Text style={styles.badge}>{t('common.organic')}</Text> : null}
          {product.is_seasonal ? <Text style={styles.badge}>{t('common.seasonal')}</Text> : null}
        </View>
        <Text numberOfLines={2} style={styles.name}>{product.name}</Text>
        <Text numberOfLines={1} style={styles.farm}>
          {product.farm_name || product.farmer_name || t('common.localSeller')}
        </Text>
        <View style={styles.footer}>
          <Text style={styles.price}>₼{Number(shownPrice).toFixed(2)}</Text>
          <Text style={styles.unit}> / {unitName(product.unit)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  pressed: { opacity: 0.82 },
  image: { width: '100%', height: 190, backgroundColor: colors.surfaceMuted },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  placeholderIcon: { fontSize: 48 },
  body: { padding: 15 },
  badges: { flexDirection: 'row', gap: 6, minHeight: 24 },
  badge: {
    color: colors.primaryDark,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    fontSize: 11,
    fontWeight: '700',
  },
  name: { color: colors.text, fontSize: 18, lineHeight: 23, fontWeight: '700', marginTop: 5 },
  farm: { color: colors.textMuted, fontSize: 14, marginTop: 5 },
  footer: { flexDirection: 'row', alignItems: 'baseline', marginTop: 10 },
  price: { color: colors.primaryDark, fontSize: 20, fontWeight: '800' },
  unit: { color: colors.textMuted, fontSize: 13 },
});
