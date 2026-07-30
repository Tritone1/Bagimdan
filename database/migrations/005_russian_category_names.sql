ALTER TABLE categories
  ADD COLUMN IF NOT EXISTS name_ru VARCHAR(100);

UPDATE categories
SET name_ru = CASE slug
  WHEN 'fruits' THEN 'Фрукты'
  WHEN 'vegetables' THEN 'Овощи'
  WHEN 'dairy' THEN 'Молочные продукты'
  WHEN 'eggs' THEN 'Яйца'
  WHEN 'honey' THEN 'Мёд'
  WHEN 'meat-poultry' THEN 'Мясо и птица'
  WHEN 'meat' THEN 'Мясо и птица'
  WHEN 'grains-legumes' THEN 'Зерновые и бобовые'
  WHEN 'grains' THEN 'Зерновые и бобовые'
  WHEN 'herbs' THEN 'Зелень'
  WHEN 'seeds-seedlings' THEN 'Семена и саженцы'
  WHEN 'farm-preserves' THEN 'Фермерские заготовки'
  WHEN 'nuts' THEN 'Орехи'
  WHEN 'organic' THEN 'Органические продукты'
  ELSE COALESCE(name_ru, name)
END;
