require('dotenv').config();
const assert = require('assert');
const aiChat = require('../routes/aiChat');

const cases = [
  {
    message: 'mən topdan yumurta almaq istəyirəm kafem üçün',
    category: 'eggs',
    filters: { wholesale: true },
    businessUse: true,
  },
  {
    message: 'man topdan yumurta almaq istayiram kafem ucun',
    category: 'eggs',
    filters: { wholesale: true },
    businessUse: true,
  },
  {
    message: 'parakanda sud mahsullari goster',
    category: 'dairy',
    filters: { retail: true },
    specificCount: 0,
  },
  {
    message: 'mənə süd lazımdır',
    category: 'dairy',
    specific: 'milk',
  },
  {
    message: 'mene sud lazimdir',
    category: 'dairy',
    specific: 'milk',
  },
  {
    message: 'mene pendir lazimdir',
    category: 'dairy',
    specific: 'cheese',
  },
  {
    message: 'movsumi taravazlari goster',
    category: 'vegetables',
    filters: { seasonal: true },
  },
  {
    message: '20 manata qadar orqanik bal tap',
    category: 'honey',
    filters: { organic: true, maxPrice: 20 },
  },
  {
    message: 'Sakidan uzum axtariram',
    category: 'fruits',
  },
  {
    message: 'mene yumiurta lazimdir',
    category: 'eggs',
    correction: 'yumurta',
  },
  {
    message: 'mene umurta lazimdir',
    category: 'eggs',
    correction: 'yumurta',
  },
  {
    message: 'mene imurta lazimdir',
    category: 'eggs',
    correction: 'yumurta',
  },
];

const productOnlyCases = [
  ['mene sud lazimdir', /süd/iu],
  ['mene kere yagi lazimdir', /kərə yağı/iu],
  ['mene pendir lazimdir', /pendir/iu],
  ['mene pendri lazimdir', /pendir/iu],
  ['mene qatiq lazimdir', /qat[ıi][qğ]/iu],
  ['alma goster', /alma/iu],
  ['armud goster', /armud/iu],
  ['gilas goster', /gilas/iu],
  ['uzum goster', /üzüm/iu],
  ['erik goster', /ərik/iu],
  ['nar goster', /nar/iu],
  ['kok goster', /kök/iu],
  ['kartof goster', /kartof/iu],
  ['kartf goster', /kartof/iu],
  ['pomidor goster', /pomidor/iu],
  ['pomidro goster', /pomidor/iu],
  ['xiyar goster', /xiyar/iu],
  ['sogan goster', /soğan/iu],
  ['kelem goster', /kələm/iu],
  ['quzu eti goster', /quzu/iu],
  ['toyuq goster', /toyu[qğ]/iu],
  ['yumurta goster', /yumurta/iu],
  ['yumiurta goster', /yumurta/iu],
  ['umurta goster', /yumurta/iu],
  ['imurta goster', /yumurta/iu],
  ['bugda goster', /buğda/iu],
  ['qargidali goster', /qarğıdalı/iu],
  ['nane goster', /nanə/iu],
  ['findiq goster', /fındıq/iu],
  ['qoz goster', /qoz/iu],
  ['dag bali goster', /dağ balı/iu],
  ['col ciceyi bali goster', /çöl çiçəyi balı/iu],
];

async function run() {
  for (const testCase of cases) {
    const intent = aiChat.detectIntent(testCase.message, 'az');
    assert(intent.categories.some(category => category.key === testCase.category), `Category failed: ${testCase.message}`);
    for (const [filter, expected] of Object.entries(testCase.filters || {})) {
      assert.strictEqual(intent.filters[filter], expected, `${filter} failed: ${testCase.message}`);
    }
    if (testCase.businessUse !== undefined) {
      assert.strictEqual(intent.businessUse, testCase.businessUse, `Business intent failed: ${testCase.message}`);
    }
    if (testCase.specific) {
      assert(intent.specificProducts.some(product => product.key === testCase.specific), `Specific product failed: ${testCase.message}`);
    }
    if (testCase.specificCount !== undefined) {
      assert.strictEqual(intent.specificProducts.length, testCase.specificCount, `Broad category failed: ${testCase.message}`);
    }
    if (testCase.correction) {
      assert.strictEqual(intent.correction?.suggestion, testCase.correction, `Correction failed: ${testCase.message}`);
      assert(intent.correction.query.includes(testCase.correction), `Corrected query failed: ${testCase.message}`);
    }
  }

  assert.strictEqual(aiChat.detectIntent('mene yumurta lazimdir', 'az').correction, null, 'Correct spelling requested clarification');

  const unrelatedIntent = aiChat.detectIntent('mene almaq ucun komek lazimdir', 'az');
  assert.strictEqual(unrelatedIntent.categories.length, 0, 'Fuzzy matching produced an unrelated product category');

  assert.strictEqual(
    aiChat.cleanModelResponse('.\nDo NOT repeat raw URLs or invent items/prices.'),
    '',
    'Prompt-only leakage was not rejected'
  );
  assert.strictEqual(
    aiChat.cleanModelResponse('UyÄŸun tÉ™rÉ™vÉ™z elanlarÄ±nÄ± tapdÄ±m.\nDo NOT repeat raw URLs or invent items/prices.'),
    'UyÄŸun tÉ™rÉ™vÉ™z elanlarÄ±nÄ± tapdÄ±m.',
    'A leaked instruction was not removed from an otherwise useful response'
  );
  assert.strictEqual(
    aiChat.cleanModelResponse('INTERPRETED INTENT:\n{"categories":["vegetables"]}'),
    '',
    'Structured system context was not rejected'
  );
  assert.strictEqual(
    aiChat.cleanModelResponse('Sizin Ã¼Ã§Ã¼n 3 uyÄŸun elan tapdÄ±m.'),
    'Sizin Ã¼Ã§Ã¼n 3 uyÄŸun elan tapdÄ±m.',
    'A normal localized response was changed'
  );

  for (const [query, expectedName] of productOnlyCases) {
    const productIntent = aiChat.detectIntent(query, 'az');
    assert(productIntent.categories.length > 0, `No catalogue category recognized for: ${query}`);
    const recognizedItems = productIntent.specificProducts.length
      ? productIntent.specificProducts
      : productIntent.categories;
    const recognizedTerms = recognizedItems.flatMap(item => [
      ...Object.values(item.labels || {}),
      ...(item.query || []),
      ...(item.match || []),
    ]).join(' ');
    assert(expectedName.test(recognizedTerms), `Wrong product intent recognized for: ${query}`);
  }

  console.log(`AI language audit passed: ${cases.length} intent variants and ${productOnlyCases.length} product recognition checks.`);
}

run()
  .catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
