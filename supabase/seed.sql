-- Village Agri Connect - demo data for testing
-- Run this file ONCE in the Supabase SQL Editor after schema.sql.
-- Safe to run again: duplicates are skipped.

-- 1. Villages
insert into public.villages (id, name_en, name_te, mandal, mandal_te, district, lat, lng)
values
  ('v_rudrapur', 'Rudrapur', 'రుద్రపురం', 'Pedakurapadu', 'పెడకురపాడు', 'Guntur', 16.4755, 80.3562),
  ('v_nandi', 'Nandi', 'నంది', 'Pedakurapadu', 'పెడకురపాడు', 'Guntur', 16.4432, 80.3988),
  ('v_kolluru', 'Kolluru', 'కొల్లూరు', 'Sattenapalli', 'సత్తెనపల్లి', 'Guntur', 16.401, 80.312),
  ('v_pedakurapadu', 'Pedakurapadu', 'పెడకురపాడు', 'Pedakurapadu', 'పెడకురపాడు', 'Guntur', 16.483, 80.348),
  ('v_mangalagiri', 'Mangalagiri', 'మంగళగిరి', 'Mangalagiri', 'మంగళగిరి', 'Guntur', 16.43, 80.555),
  ('v_tenali', 'Tenali', 'తెనాలి', 'Tenali', 'తెనాలి', 'Guntur', 16.239, 80.645)
on conflict (id) do nothing;

-- 2. Categories
insert into public.categories (id, name_en, name_te, img, note_en, note_te, sort_order)
values
  ('fodder', 'Green grass', 'పచ్చి గడ్డి', '/crops/gaddi.jpg', 'Fresh fodder for cattle', 'పశువులకు పచ్చి గడ్డి', 1),
  ('grains', 'Grains', 'ధాన్యాలు', '/crops/paddy.jpg', 'Paddy, rice, wheat', 'వరి, బియ్యం, గోధుమ', 2),
  ('maize', 'Maize & millets', 'మొక్కజొన్న & చిరుధాన్యాలు', '/crops/maize.jpg', 'Maize, bajra, millets', 'మొక్కజొన్న, సజ్జ, చిరుధాన్యాలు', 3),
  ('oilseeds', 'Oilseeds', 'నూనె గింజలు', '/crops/groundnut.jpg', 'Groundnut, sesame', 'వేరుశెనగ, నువ్వులు', 4),
  ('pulses', 'Pulses', 'పప్పు ధాన్యాలు', '/crops/pulses.jpg', 'Red gram, green gram', 'కంది, పెసర', 5),
  ('vegetables', 'Vegetables', 'కూరగాయలు', '/crops/vegetables.jpg', 'Tomato, onion, chilli', 'టమాటా, ఉల్లి, మిరప', 6),
  ('fruits', 'Fruits', 'పండ్లు', '/crops/fruits.jpg', 'Banana, mango, papaya', 'అరటి, మామిడి, బొప్పాయి', 7),
  ('dryfodder', 'Dry fodder', 'ఎండు గడ్డి', '/crops/dryfodder.jpg', 'Straw, hay, stover', 'గడ్డి, ఎండు గడ్డి', 8),
  ('commercial', 'Commercial crops', 'వాణిజ్య పంటలు', '/crops/chilli.jpg', 'Dry chilli, cotton', 'ఎండుమిరప, పత్తి', 9),
  ('flowers', 'Flowers', 'పూలు', '/crops/flowers.jpg', 'Marigold, jasmine', 'బంతి, మల్లె', 10),
  ('pickles', 'Pickles', 'పచ్చళ్లు', '/crops/pickles.jpg', 'Mango, lemon, gongura', 'మామిడి, నిమ్మ, గోంగూర', 11),
  ('organic', 'Organic inputs', 'సేంద్రియ ఎరువులు', '/crops/fertilizer.jpg', 'Compost, cow dung, neem', 'కంపోస్ట్, ఆవు పేడ, వేప', 12)
on conflict (id) do nothing;

-- 3. Crops
insert into public.crops
  (id, category_id, name_en, name_te, aliases, units, base_price, price_unit, price_min, price_max)
values
  ('gaddi', 'fodder', 'Green grass', 'పచ్చి గడ్డి', '{"gaddi","grass"}', '{"bundle","kg","tonne","trolley"}', 80, 'bundle', null, null),
  ('napier', 'fodder', 'Napier grass', 'నేపియర్ గడ్డి', '{"napier"}', '{"bundle","kg","tonne"}', 90, 'bundle', null, null),
  ('fodder-maize', 'fodder', 'Fodder maize', 'గడ్డి మొక్కజొన్న', '{"fodder maize"}', '{"bundle","kg","tonne"}', 70, 'bundle', null, null),
  ('silage', 'fodder', 'Silage', 'సైలేజ్', '{"silage"}', '{"tonne","trolley"}', 2500, 'tonne', null, null),
  ('endu-gaddi', 'fodder', 'Dry grass', 'ఎండు గడ్డి', '{"endu gaddi","dry grass"}', '{"bundle","kg","tonne","trolley"}', 50, 'bundle', null, null),
  ('groundnut-gaddi', 'fodder', 'Groundnut straw', 'వేరుశెనగ గడ్డి', '{"groundnut gaddi","verusenaga gaddi","groundnut haulms"}', '{"bundle","tonne"}', 40, 'bundle', null, null),
  ('paddy', 'grains', 'Paddy', 'వరి', '{"vari","paddy"}', '{"kg","quintal","tonne","bag"}', 2200, 'quintal', null, null),
  ('rice', 'grains', 'Rice', 'బియ్యం', '{"rice","biyyam"}', '{"kg","quintal","bag"}', 4800, 'quintal', null, null),
  ('wheat', 'grains', 'Wheat', 'గోధుమ', '{"wheat"}', '{"kg","quintal","bag"}', 2600, 'quintal', null, null),
  ('jowar', 'grains', 'Jowar', 'జొన్న', '{"jowar"}', '{"kg","quintal","bag"}', 2800, 'quintal', null, null),
  ('ragi', 'grains', 'Ragi', 'రాగి', '{"ragi"}', '{"kg","quintal","bag"}', 3200, 'quintal', null, null),
  ('maize', 'maize', 'Maize', 'మొక్కజొన్న', '{"mokkajonna","corn"}', '{"kg","quintal","bag","tonne"}', 2100, 'quintal', null, null),
  ('bajra', 'maize', 'Bajra', 'సజ్జ', '{"bajra","sajja"}', '{"kg","quintal","bag"}', 2400, 'quintal', null, null),
  ('millet', 'maize', 'Little millet', 'సామలు', '{"samalu","millet"}', '{"kg","quintal","bag"}', 3800, 'quintal', null, null),
  ('groundnut', 'oilseeds', 'Groundnut', 'వేరుశెనగ', '{"verusenaga","peanut"}', '{"kg","quintal","bag"}', 6800, 'quintal', null, null),
  ('sesame', 'oilseeds', 'Sesame', 'నువ్వులు', '{"nuvvulu"}', '{"kg","quintal","bag"}', 9500, 'quintal', null, null),
  ('sunflower', 'oilseeds', 'Sunflower seed', 'పొద్దుతిరుగుడు', '{"sunflower"}', '{"kg","quintal","bag"}', 5200, 'quintal', null, null),
  ('soybean', 'oilseeds', 'Soybean', 'సోయా', '{"soybean"}', '{"kg","quintal","bag"}', 4600, 'quintal', null, null),
  ('redgram', 'pulses', 'Red gram', 'కంది', '{"kandi","toor dal"}', '{"kg","quintal","bag"}', 9500, 'quintal', null, null),
  ('greengram', 'pulses', 'Green gram', 'పెసర', '{"pesara","moong"}', '{"kg","quintal","bag"}', 7200, 'quintal', null, null),
  ('blackgram', 'pulses', 'Black gram', 'మినుము', '{"minumulu","urad"}', '{"kg","quintal","bag"}', 7800, 'quintal', null, null),
  ('bengalgram', 'pulses', 'Bengal gram', 'శనగ', '{"senagalu","chana"}', '{"kg","quintal","bag"}', 6200, 'quintal', null, null),
  ('tomato', 'vegetables', 'Tomato', 'టమాటా', '{"tomato"}', '{"kg","crate","bag"}', 350, 'crate', null, null),
  ('onion', 'vegetables', 'Onion', 'ఉల్లి', '{"onion","ulli"}', '{"kg","bag"}', 1200, 'bag', null, null),
  ('chilli-green', 'vegetables', 'Green chilli', 'పచ్చి మిరప', '{"chilli"}', '{"kg","crate"}', 45, 'kg', null, null),
  ('brinjal', 'vegetables', 'Brinjal', 'వంకాయ', '{"brinjal","vankaya"}', '{"kg","crate"}', 30, 'kg', null, null),
  ('okra', 'vegetables', 'Okra', 'బెండకాయ', '{"okra","bendakaya"}', '{"kg","crate"}', 40, 'kg', null, null),
  ('potato', 'vegetables', 'Potato', 'బంగాళదుంప', '{"potato"}', '{"kg","bag"}', 28, 'kg', null, null),
  ('cabbage', 'vegetables', 'Cabbage', 'క్యాబేజీ', '{"cabbage"}', '{"kg","bag"}', 25, 'kg', null, null),
  ('carrot', 'vegetables', 'Carrot', 'క్యారెట్', '{"carrot"}', '{"kg","bag"}', 40, 'kg', null, null),
  ('beans', 'vegetables', 'Beans', 'చిక్కుడుకాయ', '{"beans","chikkudukaya"}', '{"kg"}', 60, 'kg', null, null),
  ('cucumber', 'vegetables', 'Cucumber', 'దోసకాయ', '{"cucumber","dosakaya"}', '{"kg"}', 30, 'kg', null, null),
  ('drumstick', 'vegetables', 'Drumstick', 'మునగకాయ', '{"drumstick","munagakaya"}', '{"kg","bundle"}', 80, 'kg', null, null),
  ('banana', 'fruits', 'Banana', 'అరటి', '{"banana","arati"}', '{"kg","dozen","piece"}', 60, 'dozen', null, null),
  ('mango', 'fruits', 'Mango', 'మామిడి', '{"mango","mamidi"}', '{"kg","crate","piece"}', 70, 'kg', null, null),
  ('papaya', 'fruits', 'Papaya', 'బొప్పాయి', '{"papaya","bobbaya"}', '{"kg","piece"}', 25, 'kg', null, null),
  ('guava', 'fruits', 'Guava', 'జామ', '{"guava","jama"}', '{"kg","crate"}', 45, 'kg', null, null),
  ('watermelon', 'fruits', 'Watermelon', 'పుచ్చకాయ', '{"watermelon","puchakaya"}', '{"kg","piece"}', 80, 'piece', null, null),
  ('apple', 'fruits', 'Apple', 'యాపిల్', '{"apple"}', '{"kg","crate","piece"}', 180, 'kg', null, null),
  ('pineapple', 'fruits', 'Pineapple', 'అనాస', '{"pineapple"}', '{"kg","piece"}', 40, 'kg', null, null),
  ('pomegranate', 'fruits', 'Pomegranate', 'దానిమ్మ', '{"pomegranate","danimma"}', '{"kg","crate","bag"}', 120, 'kg', null, null),
  ('sweet-lime', 'fruits', 'Sweet lime', 'బత్తాయి', '{"battayi","mosambi"}', '{"kg","bag"}', 60, 'kg', null, null),
  ('paddy-straw', 'dryfodder', 'Paddy straw', 'వరి గడ్డి', '{"vari gaddi","straw"}', '{"bundle","kg","tonne","trolley"}', 45, 'bundle', null, null),
  ('hay', 'dryfodder', 'Hay', 'ఎండు గడ్డి', '{"hay"}', '{"bundle","kg","tonne"}', 50, 'bundle', null, null),
  ('maize-stover', 'dryfodder', 'Maize stover', 'మొక్కజొన్న కాడలు', '{"stover"}', '{"bundle","tonne","trolley"}', 40, 'bundle', null, null),
  ('haulms', 'dryfodder', 'Groundnut haulms', 'వేరుశెనగ పొట్టు', '{"haulms"}', '{"bundle","tonne"}', 35, 'bundle', null, null),
  ('dry-chilli', 'commercial', 'Dry chilli', 'ఎండు మిరప', '{"dry chilli","mirchi"}', '{"kg","quintal","bag"}', 18000, 'quintal', null, null),
  ('cotton', 'commercial', 'Cotton', 'పత్తి', '{"cotton","patthi"}', '{"kg","quintal","tonne"}', 7500, 'quintal', null, null),
  ('turmeric', 'commercial', 'Turmeric', 'పసుపు', '{"turmeric","pasupu"}', '{"kg","quintal","bag"}', 14000, 'quintal', null, null),
  ('sugarcane', 'commercial', 'Sugarcane', 'చెరకు', '{"sugarcane","cheraku"}', '{"tonne","bundle"}', 3200, 'tonne', null, null),
  ('marigold', 'flowers', 'Marigold', 'బంతి', '{"marigold","banti"}', '{"kg","bundle"}', 120, 'kg', null, null),
  ('jasmine', 'flowers', 'Jasmine', 'మల్లె', '{"jasmine","malle"}', '{"kg","bundle"}', 400, 'kg', null, null),
  ('rose', 'flowers', 'Rose', 'గులాబీ', '{"rose","gulabi"}', '{"kg","bundle","piece"}', 300, 'kg', null, null),
  ('mango-pickle', 'pickles', 'Mango pickle', 'మామిడి ఆవకాయ', '{"avakaya","mango pickle"}', '{"kg","jar"}', 420, 'kg', null, null),
  ('lemon-pickle', 'pickles', 'Lemon pickle', 'నిమ్మకాయ పచ్చడి', '{"nimmakaya","lemon pickle"}', '{"kg","jar"}', 380, 'kg', null, null),
  ('gongura-pickle', 'pickles', 'Gongura pickle', 'గోంగూర పచ్చడి', '{"gongura","sorrel pickle"}', '{"kg","jar"}', 400, 'kg', null, null),
  ('tomato-pickle', 'pickles', 'Tomato pickle', 'టమాటో పచ్చడి', '{"tomato pickle"}', '{"kg","jar"}', 320, 'kg', null, null),
  ('garlic-pickle', 'pickles', 'Garlic pickle', 'వెల్లుల్లి పచ్చడి', '{"vellulli","garlic pickle"}', '{"kg","jar"}', 450, 'kg', null, null),
  ('mixed-pickle', 'pickles', 'Mixed pickle', 'మిక్స్ పచ్చడి', '{"mixed pickle"}', '{"kg","jar"}', 400, 'kg', null, null),
  ('vermicompost', 'organic', 'Vermicompost', 'వర్మీ కంపోస్ట్', '{"vermicompost","compost"}', '{"bag","kg","tonne"}', 400, 'bag', null, null),
  ('cow-dung', 'organic', 'Cow dung', 'ఆవు పేడ', '{"cow dung","petti"}', '{"trolley","bag","kg"}', 1500, 'trolley', null, null),
  ('goat-manure', 'organic', 'Goat manure', 'మేక పేడ', '{"goat manure"}', '{"bag","kg"}', 300, 'bag', null, null),
  ('neem-cake', 'organic', 'Neem cake', 'వేప పిండి', '{"neem cake","vepa pindi"}', '{"bag","kg"}', 1200, 'bag', null, null),
  ('neem-oil', 'organic', 'Neem oil', 'వేప నూనె', '{"neem oil"}', '{"litre","jar"}', 350, 'litre', null, null),
  ('cow-urine', 'organic', 'Cow urine', 'ఆవు మూత్రం', '{"cow urine","gomutra"}', '{"litre","jar"}', 60, 'litre', null, null),
  ('bio-fertilizer', 'organic', 'Bio fertilizer', 'జీవ ఎరువులు', '{"bio fertilizer","jeeva eruvulu"}', '{"kg","bag","litre"}', 250, 'kg', null, null)
on conflict (id) do nothing;

-- 4. Demo users (no passwords here; Supabase Auth handles login)
insert into public.users
  (id, name, phone, village_id, roles, active_role, phone_verified, seller_status, rating, deals)
values
  ('u_ramu', 'Ramu Naidu', '9800000021', 'v_rudrapur', '{"BUYER","SELLER"}', 'SELLER', true, 'VERIFIED', 4.8, 34),
  ('u_lakshmi', 'Lakshmi Devi', '9900000007', 'v_nandi', '{"BUYER","SELLER"}', 'SELLER', true, 'VERIFIED', 4.6, 21),
  ('u_venkat', 'Venkat Rao', '9700000033', 'v_kolluru', '{"BUYER","SELLER"}', 'SELLER', true, 'VERIFIED', 4.4, 12),
  ('u_suresh', 'Suresh Kumar', '9000000055', 'v_rudrapur', '{"BUYER"}', 'BUYER', true, 'NONE', 0, 0),
  ('u_admin', 'Pilot Admin', '9000000000', 'v_rudrapur', '{"ADMIN"}', 'ADMIN', true, 'NONE', 0, 0)
on conflict (id) do nothing;

-- 5. Demo lots
insert into public.listings
  (id, seller_id, crop_id, qty, unit, unit_spec_kg, price, negotiable,
   photos, village_id, landmark, harvest_date, delivery_enabled,
   delivery_max_km, delivery_fee, delivery_villages, loading)
values
  ('l_gaddi_ramu', 'u_ramu', 'gaddi', 60, 'bundle', 12, 80, true, '{"/crops/gaddi.jpg"}', 'v_rudrapur', 'Rudrapur main road, near the borewell', current_date - 1, true, 10, 300, '{"v_rudrapur","v_nandi"}', 'INCLUDED'),
  ('l_gaddi_lakshmi', 'u_lakshmi', 'gaddi', 35, 'bundle', 14, 75, true, '{"/crops/gaddi.jpg"}', 'v_nandi', 'Near the village water tank', current_date - 1, true, 8, 0, '{"v_nandi","v_rudrapur"}', 'INCLUDED'),
  ('l_gaddi_venkat', 'u_venkat', 'gaddi', 120, 'bundle', 10, 85, true, '{"/crops/gaddi.jpg"}', 'v_kolluru', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED'),
  ('l_napier_lakshmi', 'u_lakshmi', 'napier', 150, 'bundle', 15, 90, true, '{"/crops/gaddi.jpg"}', 'v_nandi', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED'),
  ('l_paddy_ramu', 'u_ramu', 'paddy', 40, 'quintal', null, 2200, true, '{"/crops/paddy.jpg"}', 'v_rudrapur', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED'),
  ('l_maize_lakshmi', 'u_lakshmi', 'maize', 25, 'quintal', null, 2100, true, '{"/crops/maize.jpg"}', 'v_nandi', 'Near the village water tank', current_date - 1, true, 12, 250, '{"v_nandi"}', 'INCLUDED'),
  ('l_groundnut_venkat', 'u_venkat', 'groundnut', 15, 'quintal', null, 6800, true, '{"/crops/groundnut.jpg"}', 'v_kolluru', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED'),
  ('l_tomato_lakshmi', 'u_lakshmi', 'tomato', 30, 'crate', 20, 350, true, '{"/crops/vegetables.jpg"}', 'v_nandi', 'Near the village water tank', current_date - 1, true, 9, 0, '{"v_nandi","v_rudrapur"}', 'INCLUDED'),
  ('l_onion_ramu', 'u_ramu', 'onion', 20, 'bag', 50, 1200, true, '{"/crops/vegetables.jpg"}', 'v_rudrapur', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED'),
  ('l_banana_venkat', 'u_venkat', 'banana', 15, 'dozen', 12, 60, true, '{"/crops/fruits.jpg"}', 'v_kolluru', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED'),
  ('l_straw_ramu', 'u_ramu', 'paddy-straw', 300, 'bundle', 8, 45, true, '{"/crops/dryfodder.jpg"}', 'v_rudrapur', 'Near the village water tank', current_date - 1, true, 6, 200, '{"v_rudrapur"}', 'INCLUDED'),
  ('l_chilli_lakshmi', 'u_lakshmi', 'dry-chilli', 10, 'quintal', null, 18000, true, '{"/crops/chilli.jpg"}', 'v_nandi', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED'),
  ('l_marigold_venkat', 'u_venkat', 'marigold', 20, 'kg', null, 120, true, '{"/crops/flowers.jpg"}', 'v_kolluru', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED'),
  ('l_redgram_ramu', 'u_ramu', 'redgram', 8, 'quintal', null, 9500, true, '{"/crops/pulses.jpg"}', 'v_rudrapur', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED'),
  ('l_silage_venkat', 'u_venkat', 'silage', 40, 'trolley', 800, 2500, true, '{"/crops/gaddi.jpg"}', 'v_kolluru', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED'),
  ('l_mango_lakshmi', 'u_lakshmi', 'mango', 12, 'crate', 18, 2600, true, '{"/crops/fruits.jpg"}', 'v_nandi', 'Near the village water tank', current_date - 1, true, 15, 400, '{"v_nandi"}', 'INCLUDED'),
  ('l_brinjal_ramu', 'u_ramu', 'brinjal', 80, 'kg', null, 30, true, '{"/crops/vegetables.jpg"}', 'v_rudrapur', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED'),
  ('l_vermicompost_ramu', 'u_ramu', 'vermicompost', 40, 'bag', 50, 400, true, '{"/crops/fertilizer.jpg"}', 'v_rudrapur', 'Near the village water tank', current_date - 1, true, 15, 350, '{"v_rudrapur","v_nandi"}', 'INCLUDED'),
  ('l_cowdung_venkat', 'u_venkat', 'cow-dung', 6, 'trolley', 800, 1500, true, '{"/crops/fertilizer.jpg"}', 'v_kolluru', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED'),
  ('l_neemcake_lakshmi', 'u_lakshmi', 'neem-cake', 25, 'bag', 40, 1200, true, '{"/crops/fertilizer.jpg"}', 'v_nandi', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED'),
  ('l_mangopickle_lakshmi', 'u_lakshmi', 'mango-pickle', 30, 'kg', null, 420, true, '{"/crops/pickles.jpg"}', 'v_nandi', 'Near the village water tank', current_date - 1, true, 12, 0, '{"v_nandi","v_rudrapur"}', 'INCLUDED'),
  ('l_gongura_ramu', 'u_ramu', 'gongura-pickle', 18, 'kg', null, 400, true, '{"/crops/pickles.jpg"}', 'v_rudrapur', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED'),
  ('l_apple_venkat', 'u_venkat', 'apple', 20, 'crate', 20, 3400, true, '{"/crops/apple.jpg"}', 'v_kolluru', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED'),
  ('l_pineapple_venkat', 'u_venkat', 'pineapple', 60, 'kg', null, 40, true, '{"/crops/pineapple.jpg"}', 'v_kolluru', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED'),
  ('l_groundnutgaddi_ramu', 'u_ramu', 'groundnut-gaddi', 90, 'bundle', 10, 40, true, '{"/crops/dryfodder.jpg"}', 'v_rudrapur', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED'),
  ('l_cabbage_lakshmi', 'u_lakshmi', 'cabbage', 70, 'kg', null, 25, true, '{"/crops/vegetables.jpg"}', 'v_nandi', 'Near the village water tank', current_date - 1, false, 10, 300, '{}', 'INCLUDED')
on conflict (id) do nothing;
