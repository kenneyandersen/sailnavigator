// Opgaver (exercises). Each task sets up the game and shows a short text. Open one with ?task=<id>,
// or pick it in the "Gå til" menu. Task texts live here, in Danish and English, so a teacher can add
// or change tasks in one place.
//
// Fields:
//   start: { x, z, heading }   where the boat starts (metres; heading in degrees true)
//   mv: '4E' | '3W'            variation (optional)
//   time: 22                   time of day in hours (optional)
//   timeFlows: false           stop the clock (optional)
//   bestik: true               bestiksejlads, no GPS (optional)
//   goal: { x, z, radius }     reaching this circle completes the task (optional)
//   wind: '270/8'              wind from 270° at 8 m/s (optional)
//   current: '90/1.5'          current setting towards 090° at 1.5 knots (optional)
//   boat: 'sail'               sail this task in the sailboat (optional)
//   fog: 'light' | 'thick'     fog for this task (optional)

export const TASKS = [
  {
    id: 'kardinal',
    start: { x: -60, z: 230, heading: 180 },
    da: {
      title: 'Kardinalmærker ved Kalvegrund',
      text: [
        'Foran dig ligger Kalvegrund med fire kardinalmærker.',
        'Find ud af, hvilket mærke der er hvilket, ud fra farver og topbetegnelser.',
        'Sejl rundt om grundet, så du passerer hvert mærke på dets sikre side.',
      ],
    },
    en: {
      title: 'Cardinal marks at Kalvegrund',
      text: [
        'Ahead of you is Kalvegrund with four cardinal marks.',
        'Work out which mark is which from the colours and topmarks.',
        'Sail around the shoal, passing each mark on its safe side.',
      ],
    },
  },
  {
    id: 'sydrenden',
    start: { x: 95, z: 920, heading: 350 },
    goal: { x: 20, z: 80, radius: 60 },
    da: {
      title: 'Ind gennem Sydrenden',
      text: [
        'Du kommer fra søen syd for Sydrenden.',
        'Sejl ind gennem renden til startbassinet. Hold de røde mærker om bagbord og de grønne om styrbord.',
        'Pas på i det smalle sund.',
      ],
    },
    en: {
      title: 'In through Sydrenden',
      text: [
        'You are coming in from the sea south of Sydrenden.',
        'Sail in through the channel to the start basin. Keep the red marks to port and the green to starboard.',
        'Take care in the narrow sound.',
      ],
    },
  },
  {
    id: 'nordlobet',
    start: { x: 33, z: -1, heading: 20.6 },
    goal: { x: 250, z: -330, radius: 40 },
    da: {
      title: 'Nordløbet efter sejladsbåker',
      text: [
        'Nordløbet er et smalt gravet løb gennem Nordflak, kun afmærket med sejladsbåker.',
        'Hold for- og bagbåke over et. Når løbet knækker, skal du finde det næste par og følge det.',
        'Uden for linjen er der under 1 m vand.',
      ],
    },
    en: {
      title: 'Nordløbet by leading beacons',
      text: [
        'Nordløbet is a narrow dredged channel through Nordflak, marked only by leading beacons.',
        'Keep the front and rear beacon in line. Where the channel bends, find the next pair and follow it.',
        'Off the line there is less than 1 m of water.',
      ],
    },
  },
  {
    id: 'krydspejling',
    start: { x: -40, z: 150, heading: 90 },
    timeFlows: false,
    da: {
      title: 'Krydspejling',
      text: [
        'Bliv liggende. Tag pejlinger med håndkompasset (P) på to eller tre kendetegn eller mærker.',
        'Regn hver pejling om til retvisende, og tegn pejlelinjerne på søkortet.',
        'Sæt et observeret sted, hvor linjerne skærer hinanden. Sammenlign med facit.',
      ],
    },
    en: {
      title: 'Cross bearings',
      text: [
        'Stay where you are. Take bearings with the hand compass (P) on two or three landmarks or marks.',
        'Convert each bearing to true and plot the bearing lines on the chart.',
        'Put an observed position where the lines cross. Compare with the answer.',
      ],
    },
  },
  {
    id: 'bestik',
    start: { x: 20, z: 40, heading: 180 },
    bestik: true,
    da: {
      title: 'Bestiksejlads',
      text: [
        'Du har ingen GPS. Sæt et observeret sted ved starten.',
        'Sejl syd gennem sundet. Noter kurs, klokkeslæt og log, og sæt et gisset sted med jævne mellemrum.',
        'Kontrollér dit bestik med en krydspejling, og se facit til sidst.',
      ],
    },
    en: {
      title: 'Dead reckoning',
      text: [
        'You have no GPS. Put an observed position at the start.',
        'Sail south through the sound. Note course, time and log, and put a DR position at regular intervals.',
        'Check your dead reckoning with cross bearings, and look at the answer at the end.',
      ],
    },
  },
  {
    id: 'nat',
    start: { x: 95, z: 960, heading: 350 },
    time: 22,
    timeFlows: false,
    goal: { x: 20, z: 80, radius: 60 },
    da: {
      title: 'Om natten ind gennem Sydrenden',
      text: [
        'Det er nat. Find Sydrenden Vinkelfyr og hold dig i den hvide sektor.',
        'Genkend lateralmærkerne på deres lys (Fl.R og Fl.G) og kardinalmærkerne ved Kalvegrund.',
        'Sejl ind til startbassinet.',
      ],
    },
    en: {
      title: 'In through Sydrenden at night',
      text: [
        'It is night. Find Sydrenden sector light and stay in the white sector.',
        'Recognise the lateral marks by their lights (Fl.R and Fl.G) and the cardinal marks at Kalvegrund.',
        'Sail in to the start basin.',
      ],
    },
  },
];

TASKS.push({
  id: 'strom',
  start: { x: 95, z: 920, heading: 350 },
  wind: '260/9',
  current: '80/1.2',
  goal: { x: 20, z: 80, radius: 60 },
  da: {
    title: 'Strøm og vind i Sydrenden',
    text: [
      'Vinden er 9 m/s fra 260°, og strømmen sætter 1,2 knob mod 080°.',
      'Hold øje med kursretteskemaet: afdrift og strøm gør, at beholden kurs afviger fra styret kurs.',
      'Sejl ind gennem Sydrenden, og ret kursen, så du holder dig i renden.',
    ],
  },
  en: {
    title: 'Current and wind in Sydrenden',
    text: [
      'The wind is 9 m/s from 260°, and the current sets 1.2 knots towards 080°.',
      'Watch the course correction table: leeway and current make the course over ground differ from the course steered.',
      'Sail in through Sydrenden and correct your course to stay in the channel.',
    ],
  },
});

TASKS.push({
  id: 'vigeregler',
  start: { x: 5, z: 200, heading: 180 },
  da: {
    title: 'Vigeregler i sundet',
    text: [
      'Coasteren Nordstjernen sejler i Sydrenden, motorbåden Mågen krydser sundet, og sejlbåden Svanen sejler i startbassinet.',
      'Sejl rundt og mød dem. Mærkeinfo viser, hvem der har vigepligt, og hvilken regel der gælder.',
      'Husk regel 9: du må ikke hindre Nordstjernen i renden.',
    ],
  },
  en: {
    title: 'Collision regulations in the sound',
    text: [
      'The coaster Nordstjernen sails in Sydrenden, the motorboat Mågen crosses the sound, and the yacht Svanen sails in the start basin.',
      'Sail around and meet them. Mark info shows who must give way and which rule applies.',
      'Remember rule 9: you must not impede Nordstjernen in the channel.',
    ],
  },
});

TASKS.push({
  id: 'kryds',
  boat: 'sail',
  start: { x: -120, z: 460, heading: 330 },
  wind: '0/7',
  goal: { x: 20, z: 80, radius: 60 },
  da: {
    title: 'Kryds op gennem sundet',
    text: [
      'Du sejler sejlbåd, og vinden er 7 m/s lige fra nord.',
      'Kryds op gennem det brede sund til startbassinet. Du kan ikke sejle tættere end ca. 40° på vinden.',
      'Pas på Kalvegrund og de andre både, og husk regel 12 over for Svanen.',
    ],
  },
  en: {
    title: 'Beat up through the sound',
    text: [
      'You are in the sailboat, and the wind is 7 m/s straight from the north.',
      'Beat up through the wide sound to the start basin. You cannot sail closer than about 40° to the wind.',
      'Watch out for Kalvegrund and the other boats, and remember rule 12 with Svanen.',
    ],
  },
});

TASKS.push({
  id: 'taage',
  start: { x: 95, z: 960, heading: 350 },
  fog: 'thick',
  goal: { x: 20, z: 80, radius: 60 },
  da: {
    title: 'Ind gennem Sydrenden i tåge',
    text: [
      'Tæt tåge: du kan kun se et par hundrede meter.',
      'Brug kompas, søkort og ekkolod, og find mærkerne ét ad gangen. Lyt efter tågesignaler fra skibene (slå lyd til under Indstillinger).',
      'Sejl ind til startbassinet.',
    ],
  },
  en: {
    title: 'In through Sydrenden in fog',
    text: [
      'Thick fog: you can only see a couple of hundred metres.',
      'Use compass, chart and echo sounder, and find the marks one at a time. Listen for the ships' fog signals (turn sound on under Settings).',
      'Sail in to the start basin.',
    ],
  },
});

export function findTask(id) {
  return TASKS.find((t) => t.id === id) || null;
}
