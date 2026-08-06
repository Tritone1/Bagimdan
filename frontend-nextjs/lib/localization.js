export const SUPPORTED_LOCALES = ['az', 'en', 'ru'];

const categoryNames = {
  fruits: { en: 'Fruits', az: 'Meyvələr', ru: 'Фрукты' },
  vegetables: { en: 'Vegetables', az: 'Tərəvəzlər', ru: 'Овощи' },
  dairy: { en: 'Dairy', az: 'Süd məhsulları', ru: 'Молочные продукты' },
  eggs: { en: 'Eggs', az: 'Yumurta', ru: 'Яйца' },
  honey: { en: 'Honey', az: 'Bal', ru: 'Мёд' },
  'meat-poultry': { en: 'Meat & Poultry', az: 'Ət və quş əti', ru: 'Мясо и птица' },
  meat: { en: 'Meat & Poultry', az: 'Ət və quş əti', ru: 'Мясо и птица' },
  'grains-legumes': { en: 'Grains & Legumes', az: 'Taxıl və paxlalılar', ru: 'Зерновые и бобовые' },
  grains: { en: 'Grains & Legumes', az: 'Taxıl və paxlalılar', ru: 'Зерновые и бобовые' },
  herbs: { en: 'Herbs', az: 'Göyərtilər', ru: 'Зелень' },
  'seeds-seedlings': { en: 'Seeds & Seedlings', az: 'Toxum və tinglər', ru: 'Семена и саженцы' },
  'farm-preserves': { en: 'Farm Preserves', az: 'Ferma konservləri', ru: 'Фермерские заготовки' },
  nuts: { en: 'Nuts', az: 'Qoz-fındıq', ru: 'Орехи' },
  organic: { en: 'Organic Products', az: 'Orqanik məhsullar', ru: 'Органические продукты' },
};

const statusNames = {
  published: { en: 'Published', az: 'Dərc edilib', ru: 'Опубликовано' },
  pending_review: { en: 'Pending review', az: 'Yoxlama gözləyir', ru: 'На проверке' },
  rejected: { en: 'Rejected', az: 'Rədd edilib', ru: 'Отклонено' },
  draft: { en: 'Draft', az: 'Qaralama', ru: 'Черновик' },
  archived: { en: 'Archived', az: 'Arxivləşdirilib', ru: 'В архиве' },
  active: { en: 'Active', az: 'Aktiv', ru: 'Активен' },
  suspended: { en: 'Suspended', az: 'Dayandırılıb', ru: 'Приостановлен' },
};

const unitNames = {
  kg: { en: 'kg', az: 'kq', ru: 'кг' },
  g: { en: 'g', az: 'q', ru: 'г' },
  liter: { en: 'liter', az: 'litr', ru: 'л' },
  ml: { en: 'ml', az: 'ml', ru: 'мл' },
  piece: { en: 'piece', az: 'ədəd', ru: 'шт.' },
  dozen: { en: 'dozen', az: '12 ədəd', ru: 'дюжина' },
  bunch: { en: 'bunch', az: 'dəstə', ru: 'пучок' },
  box: { en: 'box', az: 'qutu', ru: 'коробка' },
  '500g': { en: '500 g pack', az: '500 q bağlama', ru: 'упаковка 500 г' },
  '250g': { en: '250 g pack', az: '250 q bağlama', ru: 'упаковка 250 г' },
  '100g': { en: '100 g pack', az: '100 q bağlama', ru: 'упаковка 100 г' },
};

export function localizedCategory(category, locale) {
  if (!category) return '';
  if (locale === 'az' && (category.name_az || category.category_name_az)) {
    return category.name_az || category.category_name_az;
  }
  if (locale === 'ru' && (category.name_ru || category.category_name_ru)) {
    return category.name_ru || category.category_name_ru;
  }
  const slug = category.slug || category.category_slug;
  if (slug && categoryNames[slug]) return categoryNames[slug][locale] || categoryNames[slug].en;
  return category.name || category.category_name || '';
}

export function localizedStatus(status, locale) {
  return statusNames[status]?.[locale] || statusNames[status]?.en || String(status || '').replaceAll('_', ' ');
}

export function localizedUnit(unit, locale) {
  return unitNames[unit]?.[locale] || unit;
}

export function localizedProductName(product, locale) {
  if (!product) return '';
  if (product.display_name) return product.display_name;
  if (locale === 'az' && product.name_az) return product.name_az;
  if (locale === 'ru' && product.name_ru) return product.name_ru;
  return product.name || '';
}

export function dateLocale(locale) {
  if (locale === 'az') return 'az-AZ';
  if (locale === 'ru') return 'ru-RU';
  return 'en-GB';
}
