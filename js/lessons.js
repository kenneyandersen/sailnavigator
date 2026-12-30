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
//   start: { x, z, heading }   where the boat starts. The parts of a lesson hang together: when one is
//                              done, a yellow marker stands here, and the next part begins when the boat
//                              reaches it. So put it near the end of the part before.
//   steps: the lesson, one step after the other:
//     at: { x, z, r }          the step begins when the boat gets here (none: at once)
//     cards: [...]             shown one at a time while the game stands still (none: sail on)
//     wrong: { at, da, en }    a remark if the boat gets to `at` instead (a wrong turning)
//     da/en: { goal }          the task shown at the top while sailing to this step
//   A card has da/en: { title, text: [paragraphs] } and optionally
//     marks: ['port', 'starboard']   pictures of these marks; also 'preferredPort' (green with a red
//                              band) and 'preferredStarboard' (red with a green band)
//     answer: 0                a question: da/en also has options: [...] (answer = the right one,
//                              counted from 0) and why: [...] (the reply to each option)

/** Headings in the menu, by lesson number. */
export const LESSON_TITLES = {
  1: { da: 'Lektion 1: Bøjer, båker og fyr', en: 'Lesson 1: Buoys, beacons and lights' },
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
  {
    id: 'skillemaerker',
    lesson: 1,
    part: 2,
    show: ['compass', 'minimap'],
    start: { x: -150, z: 470, heading: 295 },
    da: { title: 'Skillemærker', text: 'Når løbet deler sig i et hovedløb og et sideløb' },
    en: { title: 'Preferred channel marks', text: 'When the channel divides into a main and a side channel' },
    steps: [
      {
        cards: [
          {
            marks: ['port', 'starboard'],
            da: { title: 'Et løb, der deler sig', text: [
              'Mod vest ligger Vestløbet, der fører ind til Vesthavn. Når du sejler ind i det, er du indgående: rød om bagbord, grøn om styrbord.',
              'Undervejs deler løbet sig. Den ene gren er hovedløbet, den anden er et sideløb. Her lærer du at se forskel.',
              'Sejl først hen til indsejlingen.',
            ] },
            en: { title: 'A channel that divides', text: [
              'To the west is the channel Vestløbet, which leads in to Vesthavn. When you sail into it you are inbound: red to port, green to starboard.',
              'On the way the channel divides. One branch is the main channel, the other is a side channel. Here you learn to tell them apart.',
              'First sail to the entrance.',
            ] },
          },
        ],
      },
      {
        at: { x: -485, z: 630, r: 28 },
        da: { goal: 'Sejl mod vest til indsejlingen til Vestløbet' },
        en: { goal: 'Sail west to the entrance of Vestløbet' },
      },
      {
        at: { x: -500, z: 465, r: 24 },
        da: { goal: 'Sejl ind i løbet. Rød om bagbord, grøn om styrbord' },
        en: { goal: 'Sail into the channel. Red to port, green to starboard' },
        cards: [
          {
            marks: ['preferredPort'],
            da: { title: 'Et skillemærke', text: [
              'Lige forude ligger en grøn bøje med et rødt bælte. Det er et skillemærke. Det ligger dér, hvor løbet deler sig, og du kan sejle på begge sider af det.',
              'Mærket viser, hvilken gren der er hovedløbet.',
            ] },
            en: { title: 'A preferred channel mark', text: [
              'Straight ahead is a green buoy with a red band. It is a preferred channel mark. It lies where the channel divides, and you can pass it on either side.',
              'The mark shows which branch is the main channel.',
            ] },
          },
          {
            marks: ['preferredPort'],
            da: { title: 'Sådan læser du det', text: [
              'Se først på grundfarven. I hovedløbet gælder den som på en almindelig bøje. Denne er grøn, så du holder den om styrbord.',
              'Bæltets farve viser, hvor hovedløbet ligger. Rødt bælte: hovedløbet ligger om bagbord.',
            ] },
            en: { title: 'How to read it', text: [
              'Look at the main colour first. In the main channel it counts as on an ordinary buoy. This one is green, so you keep it to starboard.',
              'The colour of the band shows where the main channel lies. Red band: the main channel is to port.',
            ] },
          },
          {
            marks: ['preferredPort'],
            answer: 0,
            da: { title: 'Prøv selv', text: ['Du vil følge hovedløbet ind mod Vesthavn. Hvor skal du sejle?'],
              options: ['Til venstre for mærket', 'Til højre for mærket'],
              why: ['Rigtigt. Så har du det grønne mærke om styrbord, og hovedløbet ligger om bagbord.', 'Nej. Grundfarven er grøn, og du er indgående. Så skal mærket være om styrbord, altså på din højre side. Prøv igen.'] },
            en: { title: 'Try it', text: ['You want to follow the main channel in to Vesthavn. Where do you sail?'],
              options: ['To the left of the mark', 'To the right of the mark'],
              why: ['Correct. Then the green mark is to starboard, and the main channel lies to port.', 'No. The main colour is green and you are inbound, so the mark must be to starboard, on your right side. Try again.'] },
          },
        ],
      },
      {
        at: { x: -580, z: 205, r: 24 },
        wrong: {
          at: { x: -428, z: 247, r: 38 },
          da: 'Du er på vej ind i sideløbet. Hovedløbet ligger på den anden side af skillemærket. Vend om, og hold det grønne mærke om styrbord.',
          en: 'You are entering the side channel. The main channel is on the other side of the mark. Turn back and keep the green mark to starboard.',
        },
        da: { goal: 'Følg hovedløbet. Hold det grønne skillemærke om styrbord' },
        en: { goal: 'Follow the main channel. Keep the green mark with the band to starboard' },
        cards: [
          {
            marks: ['preferredStarboard'],
            da: { title: 'Det andet skillemærke', text: [
              'Godt, du er i hovedløbet. Forude deler løbet sig igen. Denne gang er skillemærket rødt med et grønt bælte.',
              'Læs det på samme måde: først grundfarven, så bæltet.',
            ] },
            en: { title: 'The other preferred channel mark', text: [
              'Good, you are in the main channel. Ahead the channel divides again. This time the mark is red with a green band.',
              'Read it the same way: the main colour first, then the band.',
            ] },
          },
          {
            marks: ['preferredStarboard'],
            answer: 1,
            da: { title: 'Hvor er hovedløbet?', text: ['Du er stadig indgående. Hvor ligger hovedløbet her?'],
              options: ['Til venstre for mærket', 'Til højre for mærket'],
              why: ['Nej. Mærket er rødt, og i hovedløbet holder du rød om bagbord. Prøv igen.', 'Rigtigt. Rød om bagbord, og det grønne bælte viser, at hovedløbet ligger om styrbord.'] },
            en: { title: 'Where is the main channel?', text: ['You are still inbound. Where is the main channel here?'],
              options: ['To the left of the mark', 'To the right of the mark'],
              why: ['No. The mark is red, and in the main channel you keep red to port. Try again.', 'Correct. Red to port, and the green band shows that the main channel lies to starboard.'] },
          },
        ],
      },
      {
        at: { x: -500, z: -45, r: 24 },
        wrong: {
          at: { x: -652, z: -3, r: 38 },
          da: 'Du er på vej ind i sideløbet. Hovedløbet ligger på den anden side af skillemærket. Vend om, og hold det røde mærke om bagbord.',
          en: 'You are entering the side channel. The main channel is on the other side of the mark. Turn back and keep the red mark to port.',
        },
        da: { goal: 'Følg hovedløbet. Hold det røde skillemærke om bagbord' },
        en: { goal: 'Follow the main channel. Keep the red mark with the band to port' },
        cards: [
          {
            marks: ['preferredPort'],
            da: { title: 'Nu skal du ind i sideløbet', text: [
              'Forude ligger endnu et skillemærke: grønt med rødt bælte. Hovedløbet ligger altså om bagbord. Men denne gang skal du ad sideløbet.',
              'I sideløbet er det omvendt: her er det bæltets farve, der gælder. For dig er mærket nu som en rød bøje.',
            ] },
            en: { title: 'Now take the side channel', text: [
              'Ahead is one more of these marks: green with a red band. So the main channel is to port. But this time you are taking the side channel.',
              'In the side channel it is the other way round: here the colour of the band counts. To you the mark is now like a red buoy.',
            ] },
          },
          {
            marks: ['preferredPort'],
            answer: 0,
            da: { title: 'Prøv selv', text: ['Du er indgående og vil ind i sideløbet. Hvilken side skal du have mærket på?'],
              options: ['Bagbord (venstre)', 'Styrbord (højre)'],
              why: ['Rigtigt. Bæltet er rødt, så i sideløbet har du mærket om bagbord.', 'Nej. Med mærket om styrbord kommer du ind i hovedløbet. Prøv igen.'] },
            en: { title: 'Try it', text: ['You are inbound and want to enter the side channel. Which side should the mark be on?'],
              options: ['Port (left)', 'Starboard (right)'],
              why: ['Correct. The band is red, so in the side channel you have the mark to port.', 'No. With the mark to starboard you enter the main channel. Try again.'] },
          },
        ],
      },
      {
        at: { x: -420, z: -290, r: 26 },
        wrong: {
          at: { x: -572, z: -253, r: 38 },
          da: 'Du er i hovedløbet. Denne gang skal du ad sideløbet. Vend om, og hold skillemærket om bagbord.',
          en: 'You are in the main channel. This time you are taking the side channel. Turn back and keep the mark to port.',
        },
        da: { goal: 'Sejl ind i sideløbet. Hold skillemærket om bagbord' },
        en: { goal: 'Enter the side channel. Keep the mark with the band to port' },
        cards: [
          {
            marks: ['preferredStarboard'],
            answer: 0,
            da: { title: 'Den sidste', text: ['Du er indgående og ser dette mærke forude. Du vil følge hovedløbet. Hvilken side skal du have mærket på?'],
              options: ['Bagbord (venstre)', 'Styrbord (højre)'],
              why: ['Rigtigt. Grundfarven er rød, så i hovedløbet er mærket om bagbord.', 'Nej. Så kommer du ind i sideløbet. Se på grundfarven, og prøv igen.'] },
            en: { title: 'The last one', text: ['You are inbound and see this mark ahead. You want to follow the main channel. Which side should the mark be on?'],
              options: ['Port (left)', 'Starboard (right)'],
              why: ['Correct. The main colour is red, so in the main channel the mark is to port.', 'No. That takes you into the side channel. Look at the main colour and try again.'] },
          },
          {
            marks: ['preferredPort', 'preferredStarboard'],
            da: { title: 'Det har du lært', text: [
              'Et skillemærke ligger, hvor et løb deler sig i et hovedløb og et sideløb.',
              'Grøn med rødt bælte: hold det om styrbord i hovedløbet. Hovedløbet ligger om bagbord.',
              'Rød med grønt bælte: hold det om bagbord i hovedløbet. Hovedløbet ligger om styrbord.',
              'Det gælder for indgående. Skal du ad sideløbet, har du mærket på den modsatte side.',
            ] },
            en: { title: 'What you have learned', text: [
              'A preferred channel mark lies where a channel divides into a main and a side channel.',
              'Green with a red band: keep it to starboard in the main channel. The main channel lies to port.',
              'Red with a green band: keep it to port in the main channel. The main channel lies to starboard.',
              'This is for inbound. If you take the side channel, the mark is on the opposite side.',
            ] },
          },
        ],
      },
    ],
  },
];

/** The part that follows a part in the same lesson, or null. */
export function nextPart(l) {
  return LESSONS.find((n) => n.lesson === l.lesson && n.part === l.part + 1) || null;
}

export function findLesson(id) {
  return LESSONS.find((l) => l.id === id) || null;
}
