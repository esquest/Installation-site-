// What to know about this tree. Written for someone who has never kept one.
export const PARTS = [
  { id: 'foliage', name: 'Foliage', at: [3.6, 3.1, 3.7], view: { yaw: .62, pitch: .3, dist: 21, target: [2.4, 3.2, 1.8] }, text: 'Short, sharp needles in threes, blue-green with lighter tips. The pale tips are this tree’s growing points, so new bright tips mean it’s well. Needles near the trunk brown and drop with age. That’s normal. Browning at the tips isn’t.' },
  { id: 'branches', name: 'Branches', at: [-1.9, 4.95, .05], view: { yaw: -.35, pitch: .35, dist: 22, target: [-1.6, 4.1, .2] }, text: 'In the wild this juniper creeps along the ground and over rocks, which is why the limbs run sideways and then spill down. When a branch loses all its green it won’t sprout again, so always leave some.' },
  { id: 'trunk', name: 'Trunk', at: [.1, 4.0, .1], view: { yaw: -.75, pitch: .28, dist: 17, target: [0, 3.9, 0] }, text: 'Flaky, pink-brown bark that peels in strips. That’s healthy. To check for life, scratch a tiny spot on a twig with a fingernail. Green underneath means alive, brown and dry means that twig is dead.' },
  { id: 'roots', name: 'Surface roots', at: [.75, 3.45, .35], view: { yaw: .15, pitch: .75, dist: 17, target: [.2, 3.4, .1] }, text: 'Thick roots flaring from the trunk are prized. They have a name, nebari. The hair-fine ones showing in your photos are different. They’re feeder roots, and they dry out in open air. Cover them with a little bonsai soil.' },
  { id: 'soil', name: 'Soil', at: [-1.6, 3.2, .9], view: { yaw: -.35, pitch: .95, dist: 19, target: [-.3, 3.2, .3] }, text: 'Yours looks like dark, woody potting soil. It holds water for a long time, so check before every watering. At its next repotting, move it to a gritty bonsai mix that drains fast.' },
  { id: 'pot', name: 'Pot', at: [.4, 1.9, 3.0], view: { yaw: .05, pitch: .12, dist: 22, target: [0, 2.2, 0] }, text: 'A lobed bowl with a bronze glaze. Glaze doesn’t breathe, so all the extra water has to leave through a hole in the bottom. Check that there is one, and never leave the pot standing in a full saucer.' },
];

export const GUIDE = [
  { id: 'meet', title: 'Meet your tree', body: [
    'It’s very likely a dwarf Japanese garden juniper, *Juniperus procumbens* ‘Nana’. That’s the juniper most often sold as a first bonsai, and the needles, bark and spreading habit in your photos match. I’m going by photos, so treat it as a strong guess.',
    'Bonsai isn’t a species. It’s an ordinary tree kept small by its pot and by careful trimming. In the ground this one would be a knee-high carpet several feet wide. It can live for decades, and often outlives its owners.',
    'Its shape is closest to *han-kengai*, or semi-cascade: a tree leaning out over a cliff, with branches that fall below the rim of the pot but not below its foot.'] },
  { id: 'water', title: 'How to water', body: [
    'Never water by the calendar. Check, then decide. Push a chopstick two inches in near the rim and leave it ten minutes. If it comes out dark and cool, wait. If it’s pale and nearly dry, water.',
    'Pour slowly over the whole surface until water runs out of the bottom. Wait five minutes, then do it again. The first round wets the soil and the second one soaks it.',
    'Morning is best. Rainwater is ideal and tap water is fine. Don’t use water from a softener, as the salt builds up and burns roots.',
    'Misting is pleasant for the tree, but it never replaces watering.'] },
  { id: 'place', title: 'Where it should live', body: [
    'Outside, all year. This is the mistake that kills most gift junipers. Indoors there’s too little light and no winter, and it starves over a few months while still looking green.',
    'Give it at least four hours of direct sun, and more if you can. Morning sun with light afternoon shade suits hot areas.',
    'You can bring it in for an evening or a day as a centerpiece. Keep it away from heaters, then put it back out.',
    'String lights are fine for your enjoyment, but they don’t count as sun.'] },
  { id: 'winter', title: 'Cold and winter rest', body: [
    'Winter cold is part of the tree’s year. It needs a couple of months of cool nights to rest, and it can weaken over several years without them. In a warm climate, give it the coolest bright spot you have.',
    'Light frost is harmless. Roots are the weak point, because a pot freezes through while the ground doesn’t. Below about 27°F, put it on the ground against the house and wrap the pot. Below about 15°F, use an unheated garage.',
    'Keep checking the soil. Winter wind dries a tree too, and frozen roots can’t drink.'] },
  { id: 'heat', title: 'Heat, wind and smoke', body: [
    'Above about 90°F, check the soil twice a day and give it afternoon shade. Shade the pot before you worry about the branches.',
    'Hot, dry wind is worse than heat alone. It pulls water from the needles faster than the roots can replace it. Move the tree to a sheltered corner and check it morning and evening.',
    'After wildfire smoke or ash, rinse the needles with plain water in the early morning.'] },
  { id: 'feed', title: 'Feeding', body: [
    'From spring to early summer, and again in autumn, use a balanced fertilizer. Every two weeks for liquid, about monthly for pellets, never more than the label says.',
    'Don’t feed in winter, in high heat, when it’s dry, when it’s sick, or for six weeks after repotting. Fertilizer isn’t medicine.'] },
  { id: 'trim', title: 'Trimming and shaping', body: [
    'Wait until late spring. Then shorten only the long shoots that break the outline, cutting through the stem with small sharp scissors.',
    'Don’t shear it like a hedge. Cut needles turn brown at the ends.',
    'Junipers live on their foliage. Take off no more than about a quarter in one go, and don’t trim hard and repot in the same season.',
    'Bend branches with aluminum wire, in autumn or winter. Check it every month, as wire left on too long scars the bark.'] },
  { id: 'repot', title: 'Repotting', body: [
    'Every two to four years, in late winter or early spring, just before new growth. The exception is a pot with no drain hole. Then slide the whole root ball into a pot that has one, without cutting roots, as soon as you can.',
    'Keep plenty of the old soil around the roots. Junipers depend on a fungus that lives there, seen as white threads. It isn’t mold.',
    'Afterwards, keep it in bright shade and out of the wind for two to three weeks.'] },
  { id: 'safe', title: 'Pets, children and skin', body: [
    'Juniper isn’t food. Chewing it can cause vomiting or diarrhea in cats and dogs, and the oils are more potent than the plant. If a pet eats some, call your vet or, in the US, ASPCA Animal Poison Control at (888) 426-4435. A fee may apply.',
    'The needles prick and the sap can irritate skin, so thin gloves help when you trim.'] },
];

export const SIGNS = [
  { sign: 'Tips are turning yellow or brown', cause: 'Usually too much water, or not enough.', check: 'Do the chopstick test. Wet and sour-smelling points to rot. Bone dry points to thirst.', act: 'Wet: stop watering, check the drain hole, and give it more sun and air. Dry: stand the pot in an inch of water for ten minutes, let it drain, then keep it in bright shade for a few days.' },
  { sign: 'Whole tree looks dull, gray-green', cause: 'In winter this is often just rest. In warm months it’s a warning.', check: 'Bend a tip. Soft and springy is alive. Scratch a twig: green underneath is good.', act: 'If it’s winter and the twigs are springy, wait. If the needles are brittle and shed when you brush them, that part has died.' },
  { sign: 'Bronze or purple tint in winter', cause: 'Cold color. Many junipers do this.', check: 'Needles still feel firm and don’t fall.', act: 'Nothing. Green comes back in spring.' },
  { sign: 'Brown needles inside, near the trunk', cause: 'Old needles that no longer get light.', check: 'The outer tips are still bright.', act: 'Normal. Pick them off so that air and light get in.' },
  { sign: 'Dusty, speckled needles or fine webs', cause: 'Spider mites.', check: 'Tap a branch over white paper and look for specks that crawl.', act: 'Spray hard with water, especially underneath, every three days for two weeks. If they persist, use insecticidal soap on a cool, cloudy day.' },
  { sign: 'One branch is brown, the rest is fine', cause: 'A break, a wire that’s too tight, or tip blight.', check: 'Scratch the bark along the branch to find where green starts.', act: 'Cut back to green wood, and wipe your scissors with alcohol after every cut.' },
  { sign: 'White threads in the soil', cause: 'Helpful root fungus.', check: 'It’s on the roots and smells like a forest floor.', act: 'Leave it. It’s a good sign.' },
  { sign: 'Water sits on top or runs off', cause: 'Packed soil, or a blocked or missing drain hole.', check: 'Look under the pot while you pour.', act: 'Clear the hole. If soil has gone hard and dry, stand the pot in water for ten minutes to wet it again.' },
];
