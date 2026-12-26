// What to do, one picture card at a time. Written for someone who has never kept a tree.
// A card: pic, h (what to do), p (how or why). `pick` offers pictures to choose from, each leading to more cards.
const c = (pic, h, p, more) => ({ pic, h, p, ...more });

/* ---------- the soil check: the one habit that matters ---------- */
export const checkCards = (metric) => [
  c(metric ? 'stickcm' : 'stick', 'Push a chopstick in', `Use a plain wooden one. Push it ${metric ? '5 cm' : '2 inches'} into the soil, near the edge of the pot.`, { btn: 'It’s in', timer: true }),
  c('wait', 'Leave it ten minutes', 'Wood soaks up water, so the stick will show you what the roots feel.', { wait: true }),
  c(null, 'Pull it out. Which one matches?', 'Touch it too. Damp soil feels cool.', { match: true }),
];
export const waterCards = (much) => [
  c('pour', `Pour ${much} slowly`, 'Go all over the soil, not only by the trunk. This first round just wets it.', { btn: 'Poured' }),
  c('drain', 'Wait five minutes, then pour the same again', 'Stop when water runs out underneath. If none comes out, keep pouring slowly until it does.', { btn: 'It’s running out' }),
];

/* ---------- the first eight things, one a day ---------- */
export const LESSONS = [
  { id: 'hole', title: 'Look for a drain hole', mins: 1, why: 'Without a hole, water stays around the roots and they rot.', cards: [
    c('tip', 'Tip the pot and look underneath', 'Hold the trunk with your other hand so that it can’t slide out.', { btn: 'I looked' }),
    c(null, 'What did you see?', '', { pick: [
      { pic: 'holeyes', label: 'A hole', then: [c('drain', 'Good. That’s the big one', 'Extra water can leave. If the pot stands in a saucer, empty it after watering.')] },
      { pic: 'holeno', label: 'No hole', mark: 'nohole', then: [
        c('newpot', 'It needs a pot with a hole', 'Get one about the same size. Slide the tree over with all its soil, and don’t cut any roots. This can’t wait for spring.', { btn: 'What until then?' }),
        c('roof', 'Until then, water very little', 'Keep it out of the rain, and pour only when the chopstick comes out dry. I’ll remind you here until it’s done.', { btn: 'Got it' })] },
    ] })] },
  { id: 'outside', title: 'Give it an outdoor home', mins: 5, why: 'Indoors it slowly starves, even while it still looks green.', cards: [
    c('noon', 'Find a spot with four hours of sun', 'Look at noon. If your spot is in shade then, try another. More sun is better, except on very hot days.', { btn: 'Found one' }),
    c(null, 'Does rain reach it there?', 'I read the forecast differently for each.', { pick: [
      { pic: 'rain', label: 'Yes, it gets rain', set: { exposed: true }, then: [c('sunny', 'That’s its home now', 'It stays out day and night, all year. You can bring it in for an evening to show it off, then put it back.')] },
      { pic: 'roof', label: 'No, it’s covered', set: { exposed: false }, then: [c('sunny', 'That’s its home now', 'It stays out day and night, all year. Rain never reaches it there, so all its water comes from you.')] },
    ] })] },
  { id: 'chop', title: 'Feel the soil', mins: 12, why: 'Too much or too little water is how most first trees die. A chopstick tells you which.', check: true },
  { id: 'roots', title: 'Cover the bare roots', mins: 5, why: 'The fine roots showing around the trunk dry out in the air.', cards: [
    c('bare', 'Find the thin roots on top', 'Your photos show them around the trunk. The thick ones are fine as they are. The hair-fine ones need cover.', { btn: 'I see them' }),
    c('cover', 'Sprinkle bonsai soil over them', 'A quarter to half an inch is enough. Leave the bottom of the trunk showing. No bonsai soil yet? Any garden shop has it, and it can wait a few days.')] },
  { id: 'wobble', title: 'Check that it’s steady', mins: 1, why: 'If it rocks, new roots keep tearing.', cards: [
    c('nudge', 'Nudge the trunk with one finger', 'Gently, from one side and then the other.', { btn: 'Done' }),
    c(null, 'Did it move?', '', { pick: [
      { pic: 'steady', label: 'It stayed still', then: [c('steady', 'Good, it’s holding on', 'Nothing to do.')] },
      { pic: 'wobble', label: 'It rocked', then: [c('tie', 'Tie it down loosely', 'Pass soft string over the soil and around the pot. Leave it for a few months, until the roots grip.')] },
    ] })] },
  { id: 'photo1', title: 'Take a first photo', mins: 1, why: 'A juniper can stay green for weeks after it dies, so you need something to compare it with.', cards: [
    c('photo', 'Take it from the front', 'Stand where you can repeat it. Once a month, take the same photo again.', { photo: true })] },
  { id: 'pets', title: 'Move it away from pets', mins: 1, why: 'Chewing juniper can make a cat, a dog or a child sick.', cards: [
    c('pets', 'Put it where they can’t reach', 'A table or a high shelf outside works. If a pet eats some, call your vet. In the US you can also call ASPCA Poison Control at (888) 426-4435. A fee may apply.')] },
  { id: 'nothing', title: 'Now leave it alone', mins: 1, why: 'It has just changed homes, and it needs time to settle.', cards: [
    c('rest', 'No trimming, feeding or new pot', 'Wait for spring. Until then, your only job is the soil. The one exception is a pot with no drain hole.')] },
];

/* ---------- weather that needs you, by the kind of alert ---------- */
export const WEATHER = {
  deepfreeze: { h: 'Move it into the garage', why: 'The roots would freeze solid in a pot, and that kills it.', cards: [
    c('garage', 'Use an unheated garage or shed', 'Bring it in before dark, and put it back out once the hard freeze passes.', { btn: 'It’s in' }),
    c('stick', 'Feel the soil', 'Damp soil protects roots. If it’s dry, water it before the cold comes.')] },
  freeze: { h: 'Wrap the pot by sunset', why: 'The branches don’t mind the cold. The roots do.', cards: [
    c('wall', 'Set it on the ground by the house', 'The wall and the ground hold a little warmth. Pick a side out of the wind.', { btn: 'It’s there' }),
    c('wrap', 'Wrap a towel around the pot', 'Only the pot, not the tree. Burlap or an old blanket works too.', { btn: 'Wrapped' }),
    c('stick', 'Feel the soil', 'Damp soil protects roots. If it’s dry, water it before the cold comes. Unwrap the pot in the morning.')] },
  heatwave: { h: 'Shade it before noon', why: 'Sun on a glazed pot can cook the roots.', cards: [
    c('pour', 'Water early in the morning', 'Feel the soil first. If it’s drying at all, give it a full watering.', { btn: 'Done' }),
    c('shade', 'Shade it from noon on', 'Under a tree, an umbrella or a covered patio. If you can only shade one part, shade the pot.', { btn: 'It’s in shade' }),
    c('stick', 'Feel the soil again before sunset', 'On a day like this a small pot can dry out by evening.')] },
  hot: { h: 'Give it afternoon shade', why: 'A small pot can dry out in one hot day.', cards: [
    c('shade', 'Morning sun, afternoon shade', 'Move it under some cover by about noon.', { btn: 'It’s in shade' }),
    c('stick', 'Feel the soil this evening', 'If it’s dry, water it. Evening is fine on a hot day.')] },
  gale: { h: 'Set it on the ground', why: 'The wide crown catches wind like a sail, and the pot can break.', cards: [
    c('wall', 'Take it down, next to a wall', 'Pick the side away from the wind. Put it back when it’s calm.')] },
  drywind: { h: 'Move it out of the wind', why: 'Dry wind pulls water from the needles faster than the roots can refill them.', cards: [
    c('wind', 'Put something between it and the wind', 'A wall, a fence or a corner of the house.', { btn: 'It’s sheltered' }),
    c('stick', 'Feel the soil this morning and evening', 'If it’s dry, water it straight away.', { btn: 'OK' }),
    c('mist', 'Mist the needles early', 'It helps them through the day. It doesn’t replace watering.')] },
  downpour: { h: 'Tilt the pot', why: 'That much rain can fill the pot faster than it drains.', cards: [
    c('tilt', 'Prop one side up an inch', 'A piece of wood is enough. Check that water runs out of the hole.')] },
  smoke: { h: 'Rinse it once the air clears', why: 'Smoke and dust clog the needles.', cards: [
    c('mist', 'Rinse the needles with plain water', 'Early in the morning, once the smoke has gone. Get underneath the branches too.')] },
};

/* ---------- something looks wrong ---------- */
export const SYMPTOMS = [
  { pic: 'tips', label: 'Brown or yellow tips', h: 'Check the soil first', why: 'It’s nearly always too much water or too little, and both look the same.', act: 'If the soil is wet and smells sour, stop watering and give it more sun and air. If it’s bone dry, water it now, then keep it in bright shade for a few days.', check: true },
  { pic: 'limp', label: 'Limp or drooping', h: 'Check the soil first', why: 'This tree’s branches hang down naturally. Tips that feel soft and floppy are different: the roots are too dry or too wet.', act: 'If the soil is dry, water it now. If it’s soaked, stop watering and look at the drain hole.', check: true },
  { pic: 'inner', label: 'Brown near the trunk', h: 'Nothing’s wrong', why: 'Old needles inside get no light, so the tree drops them.', act: 'Pick the brown ones off so that air gets in. If the outer tips are bright, it’s well.' },
  { pic: 'dull', label: 'Dull and gray all over', h: 'Scratch one twig', show: 'scratch', why: 'In winter this is often just rest. In warm months it’s a warning.', act: 'Use a fingernail on a thin twig. Green underneath means it’s alive. Brown and dry means that twig has died, so try one closer to the trunk.' },
  { pic: 'bronze', label: 'Bronze or purple', h: 'Nothing’s wrong', why: 'Cold turns many junipers this color.', act: 'The green comes back in spring. Needles should still feel firm.' },
  { pic: 'webs', label: 'Fine webs or specks', h: 'Rinse it hard with water', show: 'mist', why: 'These are spider mites, which drink from the needles.', act: 'Spray from underneath every three days for two weeks. To be sure, tap a branch over white paper and look for specks that crawl. If they stay, use insecticidal soap on a cool, cloudy day.' },
  { pic: 'branch', label: 'One brown branch', h: 'Cut back to green wood', show: 'cut', why: 'A branch that has lost all its green won’t grow back.', act: 'Scratch along the branch to find where green starts, and cut just past there. Wipe the scissors with alcohol after each cut.' },
  { pic: 'pool', label: 'Water sits on top', h: 'Look under the pot', show: 'holeyes', why: 'Either the hole is blocked or the soil has packed hard.', act: 'Clear the hole with a chopstick. If the soil is hard and dry, stand the pot in an inch of water for ten minutes, then let it drain.' },
  { pic: 'threads', label: 'White threads in the soil', h: 'Nothing’s wrong', why: 'It’s a fungus that helps juniper roots. It isn’t mold.', act: 'Leave it there. It should smell like a forest floor.' },
  { pic: 'other', label: 'Something else', h: 'Take a photo and wait a day', show: 'photo', why: 'Junipers change slowly, so one more day rarely matters. Guessing with water or fertilizer does harm.', act: 'Compare tomorrow’s photo with this one. If it’s worse, show both to a bonsai club or a garden shop.', photo: true },
];
