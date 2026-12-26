// The old Japanese almanac: 24 solar terms (sekki), each in three five-day seasons (kō).
// [start month, day, kanji, meaning]
const T = [
  ['立春', 'Risshun', 'Start of spring', [[2, 4, '東風解凍', 'East wind melts the ice'], [2, 9, '黄鶯睍睆', 'Bush warblers sing in the hills'], [2, 14, '魚上氷', 'Fish rise through the ice']]],
  ['雨水', 'Usui', 'Rainwater', [[2, 19, '土脉潤起', 'Rain moistens the soil'], [2, 24, '霞始靆', 'Mist starts to linger'], [3, 1, '草木萌動', 'Grass sprouts, trees bud']]],
  ['啓蟄', 'Keichitsu', 'Insects awaken', [[3, 6, '蟄虫啓戸', 'Hibernating insects surface'], [3, 11, '桃始笑', 'First peach blossoms'], [3, 16, '菜虫化蝶', 'Caterpillars become butterflies']]],
  ['春分', 'Shunbun', 'Spring equinox', [[3, 21, '雀始巣', 'Sparrows start to nest'], [3, 26, '桜始開', 'First cherry blossoms'], [3, 31, '雷乃発声', 'Distant thunder']]],
  ['清明', 'Seimei', 'Pure and clear', [[4, 5, '玄鳥至', 'Swallows return'], [4, 10, '鴻雁北', 'Wild geese fly north'], [4, 15, '虹始見', 'First rainbows']]],
  ['穀雨', 'Kokuu', 'Grain rains', [[4, 20, '葭始生', 'First reeds sprout'], [4, 25, '霜止出苗', 'Last frost, rice seedlings grow'], [4, 30, '牡丹華', 'Peonies bloom']]],
  ['立夏', 'Rikka', 'Start of summer', [[5, 5, '蛙始鳴', 'Frogs start singing'], [5, 10, '蚯蚓出', 'Worms surface'], [5, 15, '竹笋生', 'Bamboo shoots sprout']]],
  ['小満', 'Shōman', 'Lesser ripening', [[5, 21, '蚕起食桑', 'Silkworms feast on mulberry'], [5, 26, '紅花栄', 'Safflowers bloom'], [5, 31, '麦秋至', 'Wheat ripens']]],
  ['芒種', 'Bōshu', 'Grain in ear', [[6, 6, '蟷螂生', 'Praying mantises hatch'], [6, 11, '腐草為螢', 'Fireflies rise from damp grass'], [6, 16, '梅子黄', 'Plums turn yellow']]],
  ['夏至', 'Geshi', 'Summer solstice', [[6, 21, '乃東枯', 'Self-heal withers'], [6, 27, '菖蒲華', 'Irises bloom'], [7, 2, '半夏生', 'Crow-dipper sprouts']]],
  ['小暑', 'Shōsho', 'Lesser heat', [[7, 7, '温風至', 'Warm winds blow'], [7, 12, '蓮始開', 'First lotus blossoms'], [7, 17, '鷹乃学習', 'Hawks learn to fly']]],
  ['大暑', 'Taisho', 'Greater heat', [[7, 23, '桐始結花', 'Paulownia sets seed'], [7, 29, '土潤溽暑', 'Earth is damp, air is humid'], [8, 3, '大雨時行', 'Great rains sometimes fall']]],
  ['立秋', 'Risshū', 'Start of autumn', [[8, 8, '涼風至', 'Cool winds blow'], [8, 13, '寒蝉鳴', 'Evening cicadas sing'], [8, 18, '蒙霧升降', 'Thick fog descends']]],
  ['処暑', 'Shosho', 'Heat subsides', [[8, 23, '綿柎開', 'Cotton bolls open'], [8, 28, '天地始粛', 'Heat starts to die down'], [9, 2, '禾乃登', 'Rice ripens']]],
  ['白露', 'Hakuro', 'White dew', [[9, 8, '草露白', 'Dew glistens on the grass'], [9, 13, '鶺鴒鳴', 'Wagtails sing'], [9, 18, '玄鳥去', 'Swallows leave']]],
  ['秋分', 'Shūbun', 'Autumn equinox', [[9, 23, '雷乃収声', 'Thunder ceases'], [9, 28, '蟄虫坏戸', 'Insects go underground'], [10, 3, '水始涸', 'Farmers drain the fields']]],
  ['寒露', 'Kanro', 'Cold dew', [[10, 8, '鴻雁来', 'Wild geese return'], [10, 13, '菊花開', 'Chrysanthemums bloom'], [10, 18, '蟋蟀在戸', 'Crickets chirp by the door']]],
  ['霜降', 'Sōkō', 'Frost falls', [[10, 23, '霜始降', 'First frost'], [10, 28, '霎時施', 'Light rains sometimes fall'], [11, 2, '楓蔦黄', 'Maple and ivy turn']]],
  ['立冬', 'Rittō', 'Start of winter', [[11, 7, '山茶始開', 'Camellias bloom'], [11, 12, '地始凍', 'Land starts to freeze'], [11, 17, '金盞香', 'Daffodils bloom']]],
  ['小雪', 'Shōsetsu', 'Lesser snow', [[11, 22, '虹蔵不見', 'Rainbows hide'], [11, 27, '朔風払葉', 'North wind strips the leaves'], [12, 2, '橘始黄', 'Tachibana oranges turn yellow']]],
  ['大雪', 'Taisetsu', 'Greater snow', [[12, 7, '閉塞成冬', 'Cold sets in'], [12, 12, '熊蟄穴', 'Bears settle in their dens'], [12, 17, '鱖魚群', 'Salmon swim upstream']]],
  ['冬至', 'Tōji', 'Winter solstice', [[12, 22, '乃東生', 'Self-heal sprouts'], [12, 27, '麋角解', 'Deer shed their antlers'], [1, 1, '雪下出麦', 'Wheat sprouts under snow']]],
  ['小寒', 'Shōkan', 'Lesser cold', [[1, 5, '芹乃栄', 'Parsley flourishes'], [1, 10, '水泉動', 'Springs begin to thaw'], [1, 15, '雉始雊', 'Pheasants start to call']]],
  ['大寒', 'Daikan', 'Greater cold', [[1, 20, '款冬華', 'Butterburs bud'], [1, 25, '水沢腹堅', 'Ice thickens on the streams'], [1, 30, '鶏始乳', 'Hens start laying']]],
];
const FLAT = T.flatMap(([k, r, en, ko], si) => ko.map(([m, d, kanji, text]) => ({ key: m * 100 + d, m, d, kanji, text, sekki: { i: si, kanji: k, romaji: r, en } }))).sort((a, b) => a.key - b.key);
export const SEKKI = T.map(([kanji, romaji, en, ko]) => ({ kanji, romaji, en, m: ko[0][0], d: ko[0][1] }));

export function season(t) {
  const x = new Date(t), k = (x.getMonth() + 1) * 100 + x.getDate();
  let i = FLAT.findLastIndex((f) => f.key <= k); if (i < 0) i = FLAT.length - 1;
  const n = FLAT[(i + 1) % FLAT.length];
  const end = new Date(x.getFullYear() + (n.key <= k ? 1 : 0), n.m - 1, n.d - 1);
  return { ...FLAT[i], end: end.getTime() };
}

// What the tree wants, month by month (northern months). 0 none .. 3 most.
export const YEAR = [
  { id: 'water', name: 'Water', v: [1, 1, 2, 2, 3, 3, 3, 3, 2, 2, 1, 1], say: ['', 'Every 4 to 7 days', 'Every 2 to 4 days', 'Daily in heat'] },
  { id: 'feed', name: 'Feed', v: [0, 0, 1, 3, 3, 2, 0, 1, 3, 2, 0, 0], say: ['None', 'Half strength', 'Lightly', 'As the label says'] },
  { id: 'trim', name: 'Trim', v: [0, 1, 1, 1, 2, 3, 1, 1, 2, 1, 0, 0], say: ['Leave it', 'Dead bits and structure only', 'Long shoots', 'Main tidy-up'] },
  { id: 'wire', name: 'Wire', v: [2, 2, 1, 0, 0, 0, 0, 0, 1, 3, 3, 2], say: ['Too active', 'Possible', 'Good', 'Best'] },
  { id: 'repot', name: 'Repot', v: [0, 2, 3, 1, 0, 0, 0, 0, 0, 0, 0, 0], say: ['No', 'Only if you must', 'Good in mild areas', 'Best'] },
  { id: 'guard', name: 'Shelter', v: [2, 2, 1, 0, 0, 1, 3, 3, 1, 0, 1, 2], say: ['Not needed', 'Watch the forecast', 'From hard freezes', 'From afternoon sun'] },
];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const t = (id, title, why) => ({ id, title, why });
export const TASKS = [
  { mood: 'Deep rest. Growth has stopped and the color may go dull or slightly bronze. Both are normal.', do: [t('wsoil', 'Check soil every four or five days', 'Winter is when most gift junipers are drowned, or forgotten.'), t('fallen', 'Pick fallen needles off the soil', 'They hold damp against the trunk and shelter pests.'), t('supplies', 'Order bonsai soil', 'You’ll want it on hand if you repot in early spring.')] },
  { mood: 'Still resting, but buds are getting ready.', do: [t('drainq', 'Decide whether it needs repotting', 'Yes if water sits on top, roots circle the pot, or there’s no drain hole. Otherwise wait a year.'), t('dead', 'Remove dead twigs', 'Snap or cut anything brown and brittle back to live wood.'), t('mite1', 'Tap test for spider mites', 'Tap a branch over white paper. Moving specks mean mites.')] },
  { mood: 'Waking up. This is the repotting window, just before new growth.', do: [t('repot', 'Repot now if you’re going to', 'Take no more than a third of the roots, and never wash a juniper’s roots bare.'), t('feed1', 'Start feeding at half strength', 'Only once you see fresh green tips. Wait six weeks after repotting.'), t('sun', 'Move it back into full sun', 'If you sheltered it for winter, take a week to do it.')] },
  { mood: 'Bright new tips appear everywhere. The tree is spending what it saved.', do: [t('feed2', 'Feed every two weeks', 'A balanced liquid at label strength, on soil that’s already damp.'), t('water4', 'Check soil every other day', 'New growth drinks more than you expect.'), t('mite2', 'Tap test for spider mites', 'Warm, dry spring air is when they begin.')] },
  { mood: 'Strong growth. Let it run a little before you tidy it.', do: [t('trim1', 'Shorten runaway shoots', 'Cut the stem with small scissors. Never shear across the needles, as they brown.'), t('feed3', 'Keep feeding', 'Every two weeks, or monthly if you use pellets.'), t('light', 'Open up the inside', 'Clear growth hanging under the branches so that light reaches the middle.')] },
  { mood: 'The main tidy-up of the year, before the heat.', do: [t('trim2', 'Trim to shape', 'Never take off more than about a quarter of the green. Always leave green on a branch you want to keep.'), t('water6', 'Start checking soil daily', 'Morning is best.'), t('mist', 'Rinse the foliage weekly', 'A firm spray under the branches in the morning keeps mites down.')] },
  { mood: 'Survival season. Heat matters more than style.', do: [t('shade', 'Find afternoon shade', 'Glazed ceramic in hot sun can overheat the roots.'), t('nofeed', 'Pause feeding above 90°F', 'Hot roots can burn.'), t('mite3', 'Tap test for spider mites', 'Hot and dusty is their favorite weather.')] },
  { mood: 'Still hot. Growth slows and roots do the work.', do: [t('water8', 'Check soil morning and evening', 'On hot days one missed watering can kill a small pot.'), t('rinse', 'Rinse off dust and ash', 'Especially after smoke or dry wind.'), t('hands', 'Leave the scissors alone', 'Heavy trimming in high heat sets it back.')] },
  { mood: 'A second, gentler burst of growth.', do: [t('feed9', 'Start autumn feeding', 'This is what the tree lives on through winter.'), t('trim9', 'Light tidy', 'Long shoots only.'), t('turn9', 'Give it more sun again', 'As afternoons cool, move it back to full light.')] },
  { mood: 'The best month to set branches with wire.', do: [t('wire', 'Try wiring one small branch', 'Use aluminum wire at 45 degrees, bend slowly, and take it off before it bites, usually within 3 to 6 months.'), t('clean', 'Clean out the inside', 'Remove old brown needles from the shaded interior. Some browning there is natural.'), t('feed10', 'Last feeds', 'Ease off by the end of the month.')] },
  { mood: 'Slowing down. It needs the cold, so resist bringing it in.', do: [t('stopfeed', 'Stop feeding', 'Late growth is soft and frost burns it.'), t('spot', 'Choose its winter spot', 'Outside, bright, out of the wind.'), t('water11', 'Stretch out watering', 'Check as often, water less.')] },
  { mood: 'Resting. Your whole job is soil, light and leaving it alone.', do: [t('wsoil', 'Check soil every four or five days', 'Cool, damp soil dries slowly. Check before you pour.'), t('nowarm', 'Keep it outside', 'It needs weeks of cool nights. A warm living room starves it slowly.'), t('plan', 'Know your freeze plan', 'Pick the wall or garage it will go to if a hard freeze is forecast.')] },
];
export const MONTHLY = [t('photo', 'Take this month’s photo', 'Same spot, same side. Junipers fade so slowly that only photos show it.'), t('turn', 'Give the pot a quarter turn', 'So that every side gets sun.')];

export const FIRST_WEEK = [
  t('hole', 'Look for a drain hole', 'Tip the pot and check underneath. I can’t see one in your photos, and a glazed pot may not have one. Without a hole, the roots sit in water and rot. It’s the first thing to fix.'),
  t('outside', 'Give it an outdoor home', 'Somewhere with at least four hours of direct sun. A covered patio is often too dark, so watch where the light falls at noon.'),
  t('chop', 'Do your first soil check', 'Push a wooden chopstick two inches in near the rim. Wait ten minutes. Dark and cool means damp, pale and dry means water.'),
  t('roots', 'Cover the bare roots', 'Your photos show fine roots above the soil around the trunk. Sprinkle on a quarter to half inch of bonsai soil. Leave the base of the trunk showing.'),
  t('wobble', 'Check that it’s steady', 'Nudge the trunk gently. If it rocks, new roots keep tearing. A soft tie over the root ball holds it.'),
  t('photo1', 'Take a first photo', 'A juniper can stay green for weeks after it has died. A dated photo is your baseline.'),
  t('pets', 'Put it out of reach of pets', 'Juniper can upset the stomach if a cat, dog or child chews it, and the needles can prickle or irritate skin.'),
  t('nothing', 'Do nothing else yet', 'No trimming, no fertilizer, no new pot. It has just changed homes. Wait for spring.'),
];
