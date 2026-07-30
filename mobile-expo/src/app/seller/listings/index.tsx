import { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { AppButton, EmptyState, LoadingScreen } from '@/components/ui';
import { colors } from '@/constants/colors';
import { useAuth } from '@/contexts/auth-context';
import { api, mediaUrl } from '@/lib/api';
import type { Product } from '@/lib/types';
import { useLanguage } from '@/contexts/language-context';

export default function SellerListingsScreen() {
  const { user, loading: authLoading } = useAuth();
  const { t, statusName, unitName } = useLanguage();
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState('');
  const seller = user?.role === 'farmer' || user?.role === 'admin';

  const load = useCallback(async () => {
    if (!seller) {
      setLoading(false);
      return;
    }
    setError('');
    try {
      const data = await api.farmer.products(filter || undefined);
      setItems(data.products);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('listings.loadError'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter, seller, t]);

  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  const archive = (product: Product) => Alert.alert(
    t('listings.archiveQuestion'),
    t('listings.archiveMessage', { product: product.name }),
    [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('listings.archive'),
        style: 'destructive',
        onPress: async () => {
          try {
            await api.products.archive(product.id);
            load();
          } catch (err) {
            Alert.alert(t('listings.archiveError'), err instanceof Error ? err.message : '');
          }
        },
      },
    ],
  );

  if (authLoading || loading) return <LoadingScreen />;
  if (!user) {
    return (
      <EmptyState
        title={t('listings.signInRequired')}
        message={t('listings.signInMessage')}
        action={<AppButton title={t('common.signIn')} onPress={() => router.replace('/auth/login')} />}
      />
    );
  }
  if (!seller) {
    return (
      <EmptyState
        title={t('seller.accountRequired')}
        message={t('listings.buyerCannotPublish')}
        action={<AppButton title={t('common.goBack')} onPress={() => router.back()} />}
      />
    );
  }

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={items}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            load();
          }}
          tintColor={colors.primary}
        />
      }
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>{t('listings.title')}</Text>
          <Text style={styles.subtitle}>
            {t('listings.subtitle')}
          </Text>
          <AppButton title={t('listings.new')} onPress={() => router.push('/seller/listings/new')} />
          <View style={styles.filters}>
            {['', 'published', 'draft', 'archived'].map((status) => (
              <Pressable
                key={status || 'all'}
                onPress={() => setFilter(status)}
                style={[styles.filter, filter === status && styles.filterActive]}>
                <Text style={[
                  styles.filterText,
                  filter === status && styles.filterTextActive,
                ]}>
                  {status ? statusName(status) : t('common.all')}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          {item.image_url ? (
            <Image source={{ uri: mediaUrl(item.image_url) }} style={styles.image} />
          ) : (
            <View style={[styles.image, styles.placeholder]}><Text>🌿</Text></View>
          )}
          <View style={styles.cardBody}>
            <View style={styles.cardHeading}>
              <View style={styles.cardText}>
                <Text numberOfLines={2} style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>
                  ₼{Number(item.sale_price || item.price).toFixed(2)} / {unitName(item.unit)}
                </Text>
                <Text style={styles.meta}>
                  {item.stock_quantity || 0} {t('common.available')}
                </Text>
              </View>
              <Text style={[
                styles.status,
                item.status === 'published' && styles.published,
                item.status === 'archived' && styles.archived,
              ]}>
                {statusName(item.status)}
              </Text>
            </View>
            <View style={styles.actions}>
              {item.status === 'published' ? (
                <AppButton
                  title={t('listings.view')}
                  variant="ghost"
                  style={styles.action}
                  onPress={() => router.push({
                    pathname: '/products/[id]',
                    params: { id: item.id },
                  })}
                />
              ) : null}
              <AppButton
                title={t('listings.edit')}
                variant="secondary"
                style={styles.action}
                onPress={() => router.push({
                  pathname: '/seller/listings/[id]',
                  params: { id: item.id },
                })}
              />
              {item.status !== 'archived' ? (
                <AppButton
                  title={t('listings.archive')}
                  variant="danger"
                  style={styles.action}
                  onPress={() => archive(item)}
                />
              ) : null}
            </View>
          </View>
        </View>
      )}
      ListEmptyComponent={
        <EmptyState
          title={error ? t('listings.loadErrorTitle') : t('listings.empty')}
          message={error || (
            filter
              ? t('listings.emptyFiltered', { status: statusName(filter).toLocaleLowerCase() })
              : t('listings.emptyMessage')
          )}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 36, flexGrow: 1 },
  header: { gap: 9, marginBottom: 18 },
  title: { color: colors.text, fontSize: 27, fontWeight: '800' },
  subtitle: { color: colors.textMuted, fontSize: 14, lineHeight: 21, marginBottom: 5 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 5 },
  filter: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { color: colors.textMuted, fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  filterTextActive: { color: colors.white },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: 13,
    flexDirection: 'row',
  },
  image: { width: 105, minHeight: 165, backgroundColor: colors.surfaceMuted },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  cardBody: { flex: 1, padding: 13, gap: 11 },
  cardHeading: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  cardText: { flex: 1 },
  name: { color: colors.text, fontSize: 16, lineHeight: 21, fontWeight: '700' },
  meta: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
  status: {
    color: '#8A6116',
    backgroundColor: '#FEF0C7',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'capitalize',
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  published: { color: colors.success, backgroundColor: colors.primarySoft },
  archived: { color: colors.textMuted, backgroundColor: colors.surfaceMuted },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  action: { minHeight: 36, paddingHorizontal: 10, borderRadius: 10 },
});
