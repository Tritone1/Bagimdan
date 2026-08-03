import { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { colors } from '@/constants/colors';
import { ProductCard } from '@/components/product-card';
import { EmptyState } from '@/components/ui';
import { api } from '@/lib/api';
import type { Category, Product } from '@/lib/types';
import { useLanguage } from '@/contexts/language-context';

export default function DiscoverScreen() {
  const { t, categoryName, language } = useLanguage();
  const languageText = (english: string, azerbaijani: string) => language === 'az' ? azerbaijani : english;
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [category, setCategory] = useState('');
  const [listingType, setListingType] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const result = await api.products.list({
        search: submittedSearch || undefined,
        category: category || undefined,
        type: listingType || undefined,
        limit: 50,
      });
      setProducts(result.products);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('discover.loadError'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [category, listingType, submittedSearch, t]);

  useEffect(() => {
    api.categories().then(setCategories).catch(() => undefined);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const refresh = () => {
    setRefreshing(true);
    load();
  };

  return (
    <SafeAreaView edges={['left', 'right']} style={styles.screen}>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ProductCard product={item} />}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />
        }
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            <View>
              <Text style={styles.eyebrow}>{t('discover.eyebrow')}</Text>
              <Text style={styles.title}>{t('discover.title')}</Text>
              <Text style={styles.subtitle}>
                {t('discover.subtitle')}
              </Text>
            </View>

            <View style={styles.searchRow}>
              <TextInput
                accessibilityLabel={t('discover.searchLabel')}
                value={search}
                onChangeText={setSearch}
                onSubmitEditing={() => setSubmittedSearch(search.trim())}
                returnKeyType="search"
                placeholder={t('discover.searchPlaceholder')}
                placeholderTextColor={colors.textMuted}
                style={styles.search}
              />
              <Pressable
                onPress={() => setSubmittedSearch(search.trim())}
                style={styles.searchButton}>
                <Text style={styles.searchButtonText}>{t('common.search')}</Text>
              </Pressable>
            </View>

            <Pressable onPress={() => router.push('/buy-requests/new' as never)} style={styles.requestButton}>
              <Text style={styles.requestButtonIcon}>🔎</Text>
              <View style={styles.requestButtonText}>
                <Text style={styles.requestButtonTitle}>{languageText('Post what you need', 'Axtardığınızı elan edin')}</Text>
                <Text style={styles.requestButtonSubtitle}>{languageText('Get offers from local sellers', 'Yerli satıcılardan təklif alın')}</Text>
              </View>
              <Text style={styles.requestButtonArrow}>›</Text>
            </Pressable>

            <View style={styles.typeTabs}>
              {[
                { value: '', label: t('common.all') },
                { value: 'sell', label: languageText('For sale', 'Satış') },
                { value: 'buy', label: languageText('Buy requests', 'Alış sorğuları') },
              ].map(item => (
                <Pressable key={item.value || 'all'} onPress={() => setListingType(item.value)} style={[styles.typeTab, listingType === item.value && styles.typeTabActive]}>
                  <Text style={[styles.typeTabText, listingType === item.value && styles.typeTabTextActive]}>{item.label}</Text>
                </Pressable>
              ))}
            </View>

            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={[{ id: '', name: t('common.all'), slug: '' }, ...categories]}
              keyExtractor={(item) => item.id || 'all'}
              contentContainerStyle={styles.categories}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => setCategory(item.slug)}
                  style={[styles.category, category === item.slug && styles.categoryActive]}>
                  <Text style={[
                    styles.categoryText,
                    category === item.slug && styles.categoryTextActive,
                  ]}>
                    {item.id ? categoryName(item) : item.name}
                  </Text>
                </Pressable>
              )}
            />
            <Text style={styles.results}>
              {loading
                ? t('discover.loading')
                : products.length === 1
                  ? t('discover.oneListing')
                  : t('discover.manyListings', { count: products.length })}
            </Text>
          </View>
        }
        ListEmptyComponent={!loading ? (
          <EmptyState
            title={error ? t('discover.loadErrorTitle') : t('discover.emptyTitle')}
            message={error || t('discover.emptyMessage')}
          />
        ) : null}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, paddingBottom: 30 },
  header: { paddingTop: 20, paddingBottom: 8, gap: 15 },
  eyebrow: { color: colors.primary, fontSize: 12, fontWeight: '800', letterSpacing: 1.1 },
  title: { color: colors.text, fontSize: 30, lineHeight: 36, fontWeight: '800', marginTop: 4 },
  subtitle: { color: colors.textMuted, fontSize: 15, lineHeight: 22, marginTop: 6 },
  searchRow: { flexDirection: 'row', gap: 8 },
  search: {
    flex: 1,
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
    color: colors.text,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  searchButton: {
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.primary,
    paddingHorizontal: 15,
  },
  searchButtonText: { color: colors.white, fontWeight: '700' },
  requestButton: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, paddingHorizontal: 15, backgroundColor: '#FFF3D6', borderWidth: 1, borderColor: '#E7C775' },
  requestButtonIcon: { fontSize: 26 },
  requestButtonText: { flex: 1 },
  requestButtonTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  requestButtonSubtitle: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  requestButtonArrow: { color: colors.primaryDark, fontSize: 30 },
  typeTabs: { flexDirection: 'row', borderRadius: 14, backgroundColor: colors.surfaceMuted, padding: 3 },
  typeTab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 11, paddingHorizontal: 4 },
  typeTabActive: { backgroundColor: colors.primary },
  typeTabText: { color: colors.textMuted, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  typeTabTextActive: { color: colors.white },
  categories: { gap: 8, paddingRight: 10 },
  category: {
    borderRadius: 22,
    paddingVertical: 9,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  categoryText: { color: colors.textMuted, fontWeight: '600' },
  categoryTextActive: { color: colors.white },
  results: { color: colors.text, fontSize: 16, fontWeight: '700' },
});
