const DEMO_PASSWORD = 'InterviewDemo2026!';

const users = [
  {
    key: 'admin',
    email: 'demo.admin@bagimdan.az',
    firstName: 'Demo',
    lastName: 'Admin',
    phone: '+994 50 200 00 01',
    role: 'admin',
  },
  {
    key: 'buyer',
    email: 'demo.buyer@bagimdan.az',
    firstName: 'Leyla',
    lastName: 'Əliyeva',
    phone: '+994 50 200 00 02',
    role: 'buyer',
  },
  {
    key: 'buyerTwo',
    email: 'demo.cafe@bagimdan.az',
    firstName: 'Murad',
    lastName: 'Hüseynov',
    phone: '+994 50 200 00 03',
    role: 'buyer',
  },
  {
    key: 'shamakhi',
    email: 'demo.shamakhi@bagimdan.az',
    firstName: 'Anar',
    lastName: 'Məmmədov',
    phone: '+994 50 200 10 01',
    role: 'farmer',
  },
  {
    key: 'guba',
    email: 'demo.guba@bagimdan.az',
    firstName: 'Nigar',
    lastName: 'Qasımova',
    phone: '+994 50 200 10 02',
    role: 'farmer',
  },
  {
    key: 'lankaran',
    email: 'demo.lankaran@bagimdan.az',
    firstName: 'Elvin',
    lastName: 'Rəhimov',
    phone: '+994 50 200 10 03',
    role: 'farmer',
  },
  {
    key: 'pendingFarmer',
    email: 'demo.pending@bagimdan.az',
    firstName: 'Aysel',
    lastName: 'Süleymanlı',
    phone: '+994 50 200 10 04',
    role: 'farmer',
  },
];

const farms = [
  {
    userKey: 'shamakhi',
    name: 'Şamaxı Yaşıl Ferma',
    location: 'Şamaxı, Mədrəsə',
    description: 'A family farm producing mountain honey, dairy, eggs and field vegetables with low-input methods.',
    bio: 'Three generations of the Məmmədov family grow and make food in the foothills of Şamaxı.',
    certifications: ['Organic production', 'Food safety training'],
    verified: true,
  },
  {
    userKey: 'guba',
    name: 'Quba Bağları',
    location: 'Quba, Qəçrəş',
    description: 'Orchard fruit, walnuts and seasonal preserves harvested in the Quba highlands.',
    bio: 'A small orchard business focused on traceable harvest dates and direct sales.',
    certifications: ['GlobalG.A.P. training'],
    verified: true,
  },
  {
    userKey: 'lankaran',
    name: 'Lənkəran Təzə Bazar',
    location: 'Lənkəran, Sütəmurdov',
    description: 'Subtropical fruit, herbs, vegetables and farm preserves from Azerbaijan\'s southern region.',
    bio: 'Seasonal produce is picked each morning and prepared for retail and restaurant orders.',
    certifications: ['Local producer certificate'],
    verified: true,
  },
  {
    userKey: 'pendingFarmer',
    name: 'Şəki Dağ Məhsulları',
    location: 'Şəki, Kiş',
    description: 'A new seller profile waiting for administrator verification.',
    bio: 'Demonstrates the seller approval workflow during the interview.',
    certifications: [],
    verified: false,
  },
];

const products = [
  {
    key: 'mountainHoney', farmerKey: 'shamakhi', category: 'honey',
    name: 'Raw Mountain Honey', nameAz: 'Təbii dağ balı', nameRu: 'Натуральный горный мёд',
    slug: 'demo-raw-mountain-honey', description: 'Raw mountain honey from wildflowers near Şamaxı. Unheated and packed in a glass jar.',
    price: 18, unit: 'kg', stock: 42, saleMode: 'BOTH', organic: true, seasonal: false, featured: true,
    image: '/images/orchard-produce.svg', createdDaysAgo: 1,
  },
  {
    key: 'wildflowerHoney', farmerKey: 'shamakhi', category: 'honey',
    name: 'Wildflower Honey Jar', nameAz: 'Çöl çiçəyi balı', nameRu: 'Мёд из полевых цветов',
    slug: 'demo-wildflower-honey', description: 'Aromatic fresh honey in a 500 gram jar, collected from mixed summer wildflowers.',
    price: 9.5, unit: '500g', stock: 65, saleMode: 'RETAIL', organic: true, seasonal: true, featured: false,
    image: '/images/orchard-produce.svg', createdDaysAgo: 7,
  },
  {
    key: 'milk', farmerKey: 'shamakhi', category: 'dairy',
    name: 'Fresh Whole Cow Milk', nameAz: 'Təzə inək südü', nameRu: 'Свежее цельное молоко',
    slug: 'demo-fresh-whole-milk', description: 'Fresh pasteurized whole milk from grass-fed cows. Retail bottles and wholesale cafe orders available.',
    price: 2.2, unit: 'liter', stock: 120, saleMode: 'BOTH', organic: true, seasonal: false, featured: true,
    image: '/images/local-farmer.svg', createdDaysAgo: 2,
  },
  {
    key: 'cheese', farmerKey: 'shamakhi', category: 'dairy',
    name: 'Aged Village White Cheese', nameAz: 'Yetişdirilmiş kənd pendiri', nameRu: 'Выдержанный деревенский сыр',
    slug: 'demo-aged-white-cheese', description: 'Traditional brined cheese for breakfast tables, restaurants and grocery shops. Wholesale trays available.',
    price: 11, unit: 'kg', stock: 75, saleMode: 'WHOLESALE', organic: false, seasonal: false, featured: true,
    image: '/images/local-farmer.svg', createdDaysAgo: 4,
  },
  {
    key: 'yogurt', farmerKey: 'shamakhi', category: 'dairy',
    name: 'Thick Village Yogurt', nameAz: 'Qatı kənd qatığı', nameRu: 'Густой деревенский йогурт',
    slug: 'demo-village-yogurt', description: 'Naturally cultured yogurt with no additives, supplied in reusable one kilogram tubs.',
    price: 4.5, unit: 'kg', stock: 48, saleMode: 'BOTH', organic: false, seasonal: false, featured: false,
    image: '/images/local-farmer.svg', createdDaysAgo: 10,
  },
  {
    key: 'eggs', farmerKey: 'shamakhi', category: 'eggs',
    name: 'Free-range Farm Eggs', nameAz: 'Sərbəst gəzən toyuq yumurtası', nameRu: 'Яйца свободного выгула',
    slug: 'demo-free-range-eggs', description: 'Fresh brown farm eggs collected daily. Wholesale trays are available for cafes and bakeries.',
    price: 4.8, unit: 'dozen', stock: 95, saleMode: 'BOTH', organic: false, seasonal: false, featured: true,
    image: '/images/local-farmer.svg', createdDaysAgo: 0,
  },
  {
    key: 'tomatoes', farmerKey: 'shamakhi', category: 'vegetables',
    name: 'Organic Field Tomatoes', nameAz: 'Orqanik tarla pomidoru', nameRu: 'Органические полевые помидоры',
    slug: 'demo-organic-field-tomatoes', description: 'Sun-ripened seasonal tomatoes grown without synthetic pesticides. Suitable for salads and sauces.',
    price: 2.4, unit: 'kg', stock: 180, saleMode: 'BOTH', organic: true, seasonal: true, featured: true,
    image: '/images/market-vegetables.svg', createdDaysAgo: 1,
  },
  {
    key: 'potatoes', farmerKey: 'shamakhi', category: 'vegetables',
    name: 'Shamakhi Table Potatoes', nameAz: 'Şamaxı süfrə kartofu', nameRu: 'Столовый картофель из Шамахи',
    slug: 'demo-shamakhi-potatoes', description: 'Clean, firm potatoes sold in 20 kilogram wholesale sacks for restaurants and shops.',
    price: 1.1, unit: 'kg', stock: 650, saleMode: 'WHOLESALE', organic: false, seasonal: true, featured: false,
    image: '/images/market-vegetables.svg', createdDaysAgo: 12,
  },
  {
    key: 'apples', farmerKey: 'guba', category: 'fruits',
    name: 'Organic Quba Red Apples', nameAz: 'Orqanik Quba qırmızı alması', nameRu: 'Органические красные яблоки из Губы',
    slug: 'demo-quba-red-apples', description: 'Crisp sweet apples picked in Quba orchards. Box pricing is available for larger orders.',
    price: 2.8, unit: 'kg', stock: 340, saleMode: 'BOTH', organic: true, seasonal: true, featured: true,
    image: '/images/orchard-produce.svg', createdDaysAgo: 3,
  },
  {
    key: 'pears', farmerKey: 'guba', category: 'fruits',
    name: 'Quba Conference Pears', nameAz: 'Quba armudu', nameRu: 'Груши из Губы',
    slug: 'demo-quba-pears', description: 'Juicy seasonal pears, hand sorted for retail display and dessert kitchens.',
    price: 3.4, unit: 'kg', stock: 160, saleMode: 'BOTH', organic: false, seasonal: true, featured: false,
    image: '/images/orchard-produce.svg', createdDaysAgo: 8,
  },
  {
    key: 'pomegranate', farmerKey: 'guba', category: 'fruits',
    name: 'Sweet Azerbaijani Pomegranate', nameAz: 'Şirin Azərbaycan narı', nameRu: 'Сладкий азербайджанский гранат',
    slug: 'demo-sweet-pomegranate', description: 'Large ruby pomegranates with balanced sweetness and acidity.',
    price: 3.2, unit: 'kg', stock: 125, saleMode: 'RETAIL', organic: false, seasonal: true, featured: true,
    image: '/images/orchard-produce.svg', createdDaysAgo: 5,
  },
  {
    key: 'lentils', farmerKey: 'guba', category: 'grains-legumes',
    name: 'Cleaned Red Lentils', nameAz: 'Təmizlənmiş qırmızı mərcimək', nameRu: 'Очищенная красная чечевица',
    slug: 'demo-cleaned-red-lentils', description: 'Cleaned local red lentils packed for shops, cafes and direct retail customers.',
    price: 4.2, unit: 'kg', stock: 180, saleMode: 'BOTH', organic: false, seasonal: false, featured: false,
    image: '/images/orchard-produce.svg', createdDaysAgo: 15,
  },
  {
    key: 'cucumbers', farmerKey: 'lankaran', category: 'vegetables',
    name: 'Organic Garden Cucumbers', nameAz: 'Orqanik bağ xiyarı', nameRu: 'Органические садовые огурцы',
    slug: 'demo-organic-cucumbers', description: 'Crunchy seasonal cucumbers harvested each morning in Lənkəran.',
    price: 1.9, unit: 'kg', stock: 210, saleMode: 'RETAIL', organic: true, seasonal: true, featured: true,
    image: '/images/market-vegetables.svg', createdDaysAgo: 0,
  },
  {
    key: 'mint', farmerKey: 'lankaran', category: 'herbs',
    name: 'Fresh Garden Mint', nameAz: 'Təzə bağ nanəsi', nameRu: 'Свежая садовая мята',
    slug: 'demo-fresh-mint', description: 'Fragrant mint cut on the day of dispatch, ideal for tea, salads and restaurant service.',
    price: 0.8, unit: 'bunch', stock: 140, saleMode: 'BOTH', organic: true, seasonal: true, featured: false,
    image: '/images/market-vegetables.svg', createdDaysAgo: 2,
  },
  {
    key: 'chicken', farmerKey: 'lankaran', category: 'meat-poultry',
    name: 'Free-range Whole Chicken', nameAz: 'Kənd toyuğu', nameRu: 'Целая курица свободного выгула',
    slug: 'demo-free-range-chicken', description: 'Farm-raised whole chicken prepared to order. Contact the seller to arrange collection.',
    price: 11, unit: 'kg', stock: 28, saleMode: 'BOTH', organic: false, seasonal: false, featured: true,
    image: '/images/local-farmer.svg', createdDaysAgo: 6,
  },
  {
    key: 'lamb', farmerKey: 'shamakhi', category: 'meat-poultry',
    name: 'Grass-fed Lamb Shoulder', nameAz: 'Otlaqda bəslənmiş quzu əti', nameRu: 'Лопатка ягнёнка травяного откорма',
    slug: 'demo-grass-fed-lamb', description: 'Tender lamb shoulder cut to order, with wholesale pricing for restaurants.',
    price: 19, unit: 'kg', stock: 24, saleMode: 'WHOLESALE', organic: false, seasonal: false, featured: false,
    image: '/images/local-farmer.svg', createdDaysAgo: 11,
  },
  {
    key: 'wheat', farmerKey: 'shamakhi', category: 'grains-legumes',
    name: 'Food-grade Local Wheat', nameAz: 'Yerli ərzaqlıq buğda', nameRu: 'Местная продовольственная пшеница',
    slug: 'demo-local-wheat', description: 'Cleaned food-grade wheat supplied in wholesale sacks.',
    price: 0.9, unit: 'kg', stock: 1200, saleMode: 'WHOLESALE', organic: false, seasonal: false, featured: false,
    image: '/images/orchard-produce.svg', createdDaysAgo: 20,
  },
  {
    key: 'seedlings', farmerKey: 'lankaran', category: 'seeds-seedlings',
    name: 'Heirloom Tomato Seedlings', nameAz: 'Yerli pomidor tingləri', nameRu: 'Саженцы томатов',
    slug: 'demo-tomato-seedlings', description: 'Healthy heirloom tomato seedlings ready for transplanting into gardens or tunnels.',
    price: 1.5, unit: 'piece', stock: 320, saleMode: 'BOTH', organic: true, seasonal: true, featured: false,
    image: '/images/market-vegetables.svg', createdDaysAgo: 9,
  },
  {
    key: 'jam', farmerKey: 'guba', category: 'farm-preserves',
    name: 'Pomegranate Farm Jam', nameAz: 'Ev üsulu nar mürəbbəsi', nameRu: 'Фермерское варенье из граната',
    slug: 'demo-pomegranate-jam', description: 'Small-batch pomegranate jam cooked with fruit, sugar and lemon only.',
    price: 7, unit: 'jar', stock: 54, saleMode: 'RETAIL', organic: false, seasonal: false, featured: false,
    image: '/images/orchard-produce.svg', createdDaysAgo: 14,
  },
  {
    key: 'pendingFigs', farmerKey: 'pendingFarmer', category: 'fruits',
    name: 'Fresh Sheki Figs', nameAz: 'Təzə Şəki ənciri', nameRu: 'Свежий шекинский инжир',
    slug: 'demo-pending-sheki-figs', description: 'A realistic listing waiting in the administrator moderation queue.',
    price: 5.5, unit: 'kg', stock: 60, saleMode: 'RETAIL', organic: true, seasonal: true, featured: false,
    image: '/images/orchard-produce.svg', createdDaysAgo: 0, status: 'pending_review',
  },
];

const buyRequests = [
  {
    key: 'cafeEggs', buyerKey: 'buyerTwo', category: 'eggs',
    name: 'Weekly eggs needed for a Baku cafe', nameAz: 'Bakı kafesi üçün həftəlik yumurta', nameRu: 'Еженедельно нужны яйца для кафе в Баку',
    slug: 'demo-buy-cafe-eggs', description: 'Cafe seeks 30 trays of fresh eggs every week. Delivery to central Baku preferred.',
    price: 120, unit: 'weekly order', quantity: 30, createdDaysAgo: 1,
  },
  {
    key: 'restaurantTomatoes', buyerKey: 'buyer', category: 'vegetables',
    name: 'Restaurant looking for seasonal tomatoes', nameAz: 'Restoran üçün mövsümi pomidor axtarılır', nameRu: 'Ресторан ищет сезонные помидоры',
    slug: 'demo-buy-restaurant-tomatoes', description: 'Need 80 kg of ripe tomatoes twice per week with delivery to Nərimanov, Baku.',
    price: 180, unit: 'delivery', quantity: 80, createdDaysAgo: 2,
  },
];

const reviews = [
  { productKey: 'mountainHoney', buyerKey: 'buyer', rating: 5, title: 'Excellent flavour', review: 'Rich floral taste and careful packaging. The seller answered quickly.' },
  { productKey: 'milk', buyerKey: 'buyer', rating: 5, title: 'Very fresh', review: 'Delivered cold and exactly as described.' },
  { productKey: 'tomatoes', buyerKey: 'buyerTwo', rating: 4, title: 'Great for the cafe', review: 'Ripe tomatoes with consistent size across the order.' },
  { productKey: 'apples', buyerKey: 'buyer', rating: 5, title: 'Crisp Quba apples', review: 'Sweet, crisp and neatly packed.' },
  { productKey: 'cucumbers', buyerKey: 'buyerTwo', rating: 4, title: 'Morning harvest', review: 'Fresh and crunchy, with reliable communication.' },
  { productKey: 'chicken', buyerKey: 'buyer', rating: 5, title: 'Good local seller', review: 'Clean preparation and easy pickup arrangement.' },
];

const responses = [
  {
    requestKey: 'cafeEggs', sellerKey: 'shamakhi', productKey: 'eggs', quotePrice: 112,
    message: 'We can supply 30 trays every Monday and Thursday, with refrigerated delivery to central Baku.',
  },
  {
    requestKey: 'restaurantTomatoes', sellerKey: 'shamakhi', productKey: 'tomatoes', quotePrice: 168,
    message: 'We can deliver 80 kg twice weekly. Tomatoes will be picked the morning before each delivery.',
  },
  {
    requestKey: 'restaurantTomatoes', sellerKey: 'lankaran', productKey: 'cucumbers', quotePrice: 175,
    message: 'We can combine tomatoes and cucumbers in a regular restaurant delivery from Lənkəran.',
  },
];

module.exports = {
  DEMO_PASSWORD,
  users,
  farms,
  products,
  buyRequests,
  reviews,
  responses,
};
