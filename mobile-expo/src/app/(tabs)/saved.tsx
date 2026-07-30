import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ProductCard } from '@/components/product-card';
import { AppButton, EmptyState, LoadingScreen } from '@/components/ui';
import { colors } from '@/constants/colors';
import { useAuth } from '@/contexts/auth-context';
import { api } from '@/lib/api';
import type { Product } from '@/lib/types';
import { useLanguage } from '@/contexts/language-context';

export default function SavedScreen() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setError('');
    try {
      const data = await api.wishlist.list();
      setItems(data.map((item) => ({ ...item, id: item.product_id || item.id })));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('saved.loadError'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t, user]);

  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  if (loading) return <LoadingScreen />;

  if (!user) {
    return (
      <EmptyState
        title={t('saved.signInTitle')}
        message={t('saved.signInMessage')}
        action={<AppButton title={t('common.signIn')} onPress={() => router.push('/auth/login')} />}
      />
    );
  }

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={items}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ProductCard product={item} />}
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
      ListEmptyComponent={
        <EmptyState
          title={error ? t('saved.loadErrorTitle') : t('saved.emptyTitle')}
          message={error || t('saved.emptyMessage')}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, flexGrow: 1 },
});
