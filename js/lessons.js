// Lektioner (lessons) on the lesson map (js/lesson-world.js). Open one with ?lesson=<id> or in the main
// menu. All texts are here, in Danish and English, so a teacher can change a lesson in one place.
// js/lesson.js shows them.
//
// Fields:
//   lesson, part               which lesson and part it is (the order in the menu)
//   show: ['compass', 'minimap']  what is on the screen besides throttle and rudder. Also possible:
//                              'instruments', 'schema', 'sight' (Pejl, bearings), 'markInfo', 'chartTools' (bearing
//                              lines, waypoints, positions and print on the chart) and 'position'
//                              (latitude and longitude on the chart)
//   start: { x, z, heading }   where the boat starts
//   steps: the lesson, one step after the other:
//     at: { x, z, r }          the step begins when the boat gets here (none: at once)
//     cards: [...]             shown one at a time while the game stands still (none: sail on)
//     da/en: { goal }          the task shown at the top while sailing to this step
//   A card has da/en: { title, text: [paragraphs] } and optionally
//     marks: ['port', 'starboard']   pictures of these marks
//     answer: 0                a question: da/en also has options: [...] (answer = the right one,
//                              counted from 0) and why: [...] (the reply to each option)

/** Headings in the menu, by lesson number. */
export const LESSON_TITLES = {
  1: { da: 'Lektion 1: Afmærkning og fyr', en: 'Lesson 1: Buoyage and lights' },
};

export const LESSONS = [
  {
    id: 'roed-groen',
    lesson: 1,
    part: 1,
    show: ['compass', 'minimap'],
    start: { x: 0, z: 490, heading: 0 },
    da: { title: 'Rød og grøn', text: 'Sideafmærkning, og hvad det vil sige at være indgående' },
    en: { title: 'Red and green', text: 'Lateral marks, and what it means to be inbound' },
    steps: [
      {
        cards: [
          {
            da: { title: 'Velkommen om bord', text: [
              'Du ligger på åbent vand. Mod nord, lige forude, ligger havnen Solhavn, og en sejlrende fører derind.',
              'I denne lektion lærer du, hvad de røde og grønne bøjer betyder.',
            ] },
            en: { title: 'Welcome aboard', text: [
              'You are in open water. The harbour of Solhavn lies to the north, straight ahead, and a channel leads in to it.',
              'In this lesson you learn what the red and green buoys mean.',
            ] },
          },
          {
            da: { title: 'Sådan sejler du', text: [
              'Gas: skyderen til højre, eller ↑ og ↓ på tastaturet.',
              'Ror: skyderen forneden, eller ← og →.',
              'Sejl hen til den grønne søjle. Den viser hele tiden, hvor du skal hen.',
            ] },
            en: { title: 'How to steer', text: [
              'Throttle: the slider on the right, or ↑ and ↓ on the keyboard.',
              'Rudder: the slider at the bottom, or ← and →.',
              'Sail to the green column. It always shows where to go.',
            ] },
          },
        ],
      },
      {
        at: { x: 0, z: 350, r: 28 },
        da: { goal: 'Sejl hen til den grønne søjle foran renden' },
        en: { goal: 'Sail to the green column off the channel' },
        cards: [
          {
            marks: ['port'],
            da: { title: 'Den røde bøje', text: [
              'Forude til venstre ligger en rød bøje. Den er stump, og toppen er en rød cylinder.',
              'Den viser den side af renden, der er om bagbord, når man sejler ind. Bagbord er venstre side, når du ser fremad.',
            ] },
            en: { title: 'The red buoy', text: [
              'Ahead to the left is a red buoy. It is can-shaped, and its topmark is a red cylinder.',
              'It marks the side of the channel that is to port on the way in. Port is the left side when you look ahead.',
            ] },
          },
          {
            marks: ['starboard'],
            da: { title: 'Den grønne bøje', text: [
              'Til højre ligger en grøn bøje. Den er spids, og toppen er en grøn kegle med spidsen opad.',
              'Den viser den side, der er om styrbord, når man sejler ind. Styrbord er højre side.',
            ] },
            en: { title: 'The green buoy', text: [
              'To the right is a green buoy. It is conical, and its topmark is a green cone pointing up.',
              'It marks the side that is to starboard on the way in. Starboard is the right side.',
            ] },
          },
          {
            marks: ['port', 'starboard'],
            da: { title: 'Hvad er indgående?', text: [
              'Du er indgående, når du kommer fra søen og sejler ind mod en havn eller en fjord.',
              'For indgående er reglen: rød om bagbord, grøn om styrbord. Renden ligger mellem bøjerne.',
              'Langs kysterne er retningen for indgående fastlagt på forhånd, og den står i søkortet.',
            ] },
            en: { title: 'What does inbound mean?', text: [
              'You are inbound when you come from the sea and sail in towards a harbour or a fjord.',
              'The rule for inbound is: red to port, green to starboard. The channel lies between the buoys.',
              'Along the coasts the inbound direction is decided in advance and shown on the chart.',
            ] },
          },
          {
            answer: 0,
            da: { title: 'Prøv selv', text: ['Du er på vej ind mod Solhavn. Hvilken side skal du have den røde bøje på?'],
              options: ['Bagbord (venstre)', 'Styrbord (højre)'],
              why: ['Rigtigt. Du er indgående, så rød skal være om bagbord og grøn om styrbord.', 'Nej. Du kommer fra søen og er indgående. Så skal rød være om bagbord. Prøv igen.'] },
            en: { title: 'Try it', text: ['You are on your way in to Solhavn. Which side should the red buoy be on?'],
              options: ['Port (left)', 'Starboard (right)'],
              why: ['Correct. You are inbound, so red is to port and green to starboard.', 'No. You come from the sea and are inbound, so red must be to port. Try again.'] },
          },
        ],
      },
      {
        at: { x: 0, z: 165, r: 24 },
        da: { goal: 'Sejl ind i renden, mellem den røde og den grønne bøje' },
        en: { goal: 'Sail into the channel, between the red and the green buoy' },
        cards: [
          {
            da: { title: 'Flot, du er i renden', text: [
              'Se på minikortet: bøjerne er tegnet dér, hvor de ligger, i deres egen farve.',
              'På begge sider af renden er kortet mere blåt. Det betyder lavt vand, og derfor er der en rende.',
              'Hold dig mellem bøjerne hele vejen ind.',
            ] },
            en: { title: 'Well done, you are in the channel', text: [
              'Look at the small chart: the buoys are drawn where they lie, in their own colour.',
              'On both sides of the channel the chart is a deeper blue. That means shallow water, and that is why there is a channel.',
              'Keep between the buoys all the way in.',
            ] },
          },
        ],
      },
      {
        at: { x: 23, z: -180, r: 26 },
        da: { goal: 'Følg renden ind til havnen. Rød om bagbord, grøn om styrbord' },
        en: { goal: 'Follow the channel in to the harbour. Red to port, green to starboard' },
        cards: [
          {
            answer: 1,
            da: { title: 'Nu skal du ud igen', text: ['Du er næsten inde ved havnen. Nu vender du båden og sejler ud mod søen gennem samme rende. Hvilken side skal du have den røde bøje på?'],
              options: ['Bagbord (venstre)', 'Styrbord (højre)'],
              why: ['Nej. Bøjerne ligger, hvor de lå, men du sejler nu den modsatte vej. Prøv igen.', 'Rigtigt. Du er udgående, så det er omvendt: rød om styrbord og grøn om bagbord.'] },
            en: { title: 'Now go out again', text: ['You are almost at the harbour. Now turn the boat and sail out to sea through the same channel. Which side should the red buoy be on?'],
              options: ['Port (left)', 'Starboard (right)'],
              why: ['No. The buoys are where they were, but you are now going the opposite way. Try again.', 'Correct. You are outbound, so it is the other way round: red to starboard and green to port.'] },
          },
        ],
      },
      {
        at: { x: 0, z: 0, r: 26 },
        da: { goal: 'Vend båden, og sejl ud. Rød om styrbord, grøn om bagbord' },
        en: { goal: 'Turn the boat and sail out. Red to starboard, green to port' },
      },
      {
        at: { x: 0, z: 165, r: 24 },
        da: { goal: 'Fortsæt ud gennem renden, mellem bøjerne' },
        en: { goal: 'Carry on out through the channel, between the buoys' },
      },
      {
        at: { x: 0, z: 370, r: 32 },
        da: { goal: 'Sejl helt ud af renden' },
        en: { goal: 'Sail all the way out of the channel' },
        cards: [
          {
            marks: ['starboard'],
            answer: 0,
            da: { title: 'Den sidste', text: ['Du sejler ud fra en havn og ser denne bøje forude. Hvilken side skal du have den på?'],
              options: ['Bagbord (venstre)', 'Styrbord (højre)'],
              why: ['Rigtigt. Du er udgående, så grøn skal være om bagbord.', 'Nej. Grøn om styrbord gælder for indgående, og du er på vej ud. Prøv igen.'] },
            en: { title: 'The last one', text: ['You are sailing out of a harbour and see this buoy ahead. Which side should it be on?'],
              options: ['Port (left)', 'Starboard (right)'],
              why: ['Correct. You are outbound, so green must be to port.', 'No. Green to starboard is for inbound, and you are on your way out. Try again.'] },
          },
          {
            marks: ['port', 'starboard'],
            da: { title: 'Det har du lært', text: [
              'Rød: stump, med en cylinder på toppen. Grøn: spids, med en kegle på toppen.',
              'Indgående, fra søen og ind: rød om bagbord, grøn om styrbord.',
              'Udgående: omvendt.',
            ] },
            en: { title: 'What you have learned', text: [
              'Red: can-shaped, with a cylinder on top. Green: conical, with a cone on top.',
              'Inbound, from the sea and in: red to port, green to starboard.',
              'Outbound: the other way round.',
            ] },
          },
        ],
      },
    ],
  },
];

export function findLesson(id) {
  return LESSONS.find((l) => l.id === id) || null;
}
