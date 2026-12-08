// Danish first, English as an option. All visible text lives here.

const STRINGS = {
  da: {
    title: 'Sail Navigator',
    help: 'Hjælp',
    switchLang: 'English',
    stw: 'Sejlet fart',
    sog: 'Beholden fart',
    log: 'Log',
    depth: 'Dybde',
    compassLabel: 'Styrekompas (st.K.dv)',
    throttle: 'Gas',
    rudder: 'Ror',
    ahead: 'Frem',
    astern: 'Bak',
    aground: 'Grundstødning! Bak fri.',
    edge: 'Kanten af kortet. Drej om.',
    unitKn: 'kn',
    unitNm: 'sm',
    unitM: 'm',
    helpTitle: 'Sådan sejler du',
    helpLines: [
      '↑ / W: mere gas frem',
      '↓ / S: mindre gas, og bak',
      '← → / A D: ror (slip for midtskibs)',
      'Mellemrum: gas i neutral',
      'K: kursretteskema vis/skjul',
      'N: dag/nat',
      'P: pejl med håndkompas. Træk eller ← → for at sigte, hjul for kikkert, Enter tager pejlingen',
      'M: søkort. I: mærkeinfo til/fra',
      'Klik eller tryk på et mærke eller kendetegn for info',
      'Musehjul: zoom',
      'Mobil og tablet: brug skyderne for gas og ror',
      'Går du på grund, stopper båden. Bak fri.',
    ],
    helpNote: 'Styrekompasset viser kompaskurs (st.K.dv) med misvisning og deviation. Misvisningen kan ændres under Indstillinger. Afmærkning efter IALA region A.',
    close: 'Luk',
    cardinals: ['N', 'Ø', 'S', 'V'],

    chart: 'Søkort',
    centreBoat: 'Båden i midten',
    markInfoOn: 'Mærkeinfo: til',
    markInfoOff: 'Mærkeinfo: fra',
    northUp: 'N op',
    courseUp: 'K op',
    minimapModeTitle: 'Skift mellem nord op og kurs op',
    scaleUnit: 'sm',
    wrongSide: 'Du sejlede på den usikre side af {mark}.',
    buoyageDir: 'Afmærkningsretning: mod {dir}.',
    dirs: ['nord', 'nordøst', 'øst', 'sydøst', 'syd', 'sydvest', 'vest', 'nordvest'],

    'mark.N.title': 'Nordkardinal',
    'mark.N.lines': ['Farve: sort over gul.', 'Topbetegnelse: to sorte kegler med spidserne opad.', 'Sikkert vand nord for mærket. Pas nord om.'],
    'mark.E.title': 'Østkardinal',
    'mark.E.lines': ['Farve: sort med et gult bælte.', 'Topbetegnelse: to sorte kegler med bunden mod hinanden.', 'Sikkert vand øst for mærket. Pas øst om.'],
    'mark.S.title': 'Sydkardinal',
    'mark.S.lines': ['Farve: gul over sort.', 'Topbetegnelse: to sorte kegler med spidserne nedad.', 'Sikkert vand syd for mærket. Pas syd om.'],
    'mark.W.title': 'Vestkardinal',
    'mark.W.lines': ['Farve: gul med et sort bælte.', 'Topbetegnelse: to sorte kegler med spidserne mod hinanden.', 'Sikkert vand vest for mærket. Pas vest om.'],
    'mark.port.title': 'Bagbordsmærke',
    'mark.port.lines': ['Farve: rød. Form: stump (cylinder).', 'Topbetegnelse: rød cylinder.', 'Holdes om bagbord, når man sejler i afmærkningsretningen (ind fra søen).'],
    'mark.starboard.title': 'Styrbordsmærke',
    'mark.starboard.lines': ['Farve: grøn. Form: spids (kegle).', 'Topbetegnelse: grøn kegle med spidsen opad.', 'Holdes om styrbord, når man sejler i afmærkningsretningen (ind fra søen).'],

    'landmark.lighthouse': 'Fyr',
    'landmark.church': 'Kirke',
    'landmark.mill': 'Mølle',
    'landmark.chimney': 'Skorsten',
    landmarkLine: 'Kendetegn på land. Kan bruges til at bestemme sin position.',

    'beacon.front': 'Forbåke',
    beaconLit: 'Oplyst: kan ses om natten.',
    beaconUnlit: 'Uoplyst: kan næsten ikke ses i mørke.',
    'beacon.rear': 'Bagbåke',
    'beacon.leading.lines': [
      'Sejladsbåke: markerer en sejllinje gennem et snævert løb.',
      'Forbåke: trekant med spidsen opad. Bagbåke: trekant med spidsen nedad, højere og længere væk.',
      'Når for- og bagbåke står over et, er du på båkelinjen.',
    ],
    'leading.title': 'Båkelinje',
    'leading.onLine': 'Båkerne står over et. Du er på linjen.',
    'leading.left': 'Bagbåken ses til venstre for forbåken. Du er ca. {m} m til venstre for linjen.',
    'leading.right': 'Bagbåken ses til højre for forbåken. Du er ca. {m} m til højre for linjen.',
    'leading.bearing': 'Linjen: {bearing} retvisende mod båkerne.',

    goto: 'Gå til …',
    'goto.start': 'Startbassinet',
    'goto.kalvegrund': 'Kalvegrund (kardinalmærker)',
    'goto.sydrenden': 'Sydrenden fra søen (lateralmærker)',
    'goto.nordlobet': 'Nordløbet (sejladsbåker)',
    'goto.fyr': 'Sydhoved Fyr',
    'goto.kabel': 'Sundkablet (kabelbåker)',
    sight: 'Pejl (P)',
    sightHint: 'Træk for at sigte. + og − er kikkert.',
    take: 'Tag pejling',
    closeSight: 'Luk pejling',
    bearings: 'Pejlinger (håndkompas)',
    bearingLine: '{n}. {reading} mv · kl. {time} · log {log} sm',
    noBearings: 'Ingen pejlinger endnu. Tryk P for at pejle.',
    showFacit: 'Vis facit',
    hideFacit: 'Skjul facit',
    clearBearings: 'Ryd pejlinger',
    plot: 'Tegn pejlelinje',
    clearPlots: 'Ryd linjer',
    plotPick: 'Vælg det kendetegn eller mærke, du pejlede.',
    plotTitle: 'Pejlelinje',
    plotTo: 'Pejlelinje fra',
    plotFrom: 'Pejling',
    plotOwn: 'Indtast selv',
    plotKind: 'Pejlingen er',
    plotMv: 'misvisende (mv)',
    plotRv: 'retvisende (rv)',
    plotDraw: 'Tegn',
    magneticShort: 'mv',
    facitLabel: 'facit',
    clock: 'Ur',
    'ship.coaster': 'Coaster (lastskib)',
    'ship.motorboat': 'Motorbåd',
    'ship.sailboat': 'Sejlbåd for sejl',
    shipLength: 'Længde ca. {m} m.',
    'shipLights.ship': 'Om natten: to toplanterner (den agterste højest), sidelanterner og hækslanterne.',
    'shipLights.power': 'Om natten: toplanterne, sidelanterner og hækslanterne.',
    'shipLights.sail': 'Om natten: sidelanterner og hækslanterne, ingen toplanterne.',
    'colregs.title': 'Vigeregler',
    'colregs.crossingStarboard': 'Kurserne skærer hinanden, og skibet er om styrbord (regel 15).',
    'colregs.crossingPort': 'Kurserne skærer hinanden, og skibet er om bagbord (regel 15).',
    'colregs.headon': 'I mødes stævn mod stævn (regel 14). Begge drejer til styrbord.',
    'colregs.overtaking': 'Du indhenter skibet (regel 13).',
    'colregs.overtaken': 'Skibet indhenter dig (regel 13).',
    'colregs.sailing': 'Skibet er en sejlbåd for sejl. Motorbåd viger for sejlbåd (regel 18).',
    'colregs.narrowChannel': 'Skibet kan kun navigere i løbet. Du må ikke hindre det (regel 9).',
    'colregs.role.giveway': 'Du har vigepligt: vig i god tid og tydeligt, helst ved at dreje til styrbord og gå agten om (regel 16).',
    'colregs.role.standon': 'Du er kursholder: hold kurs og fart, men vær klar til at manøvrere (regel 17).',
    'colregs.role.both': 'I har begge vigepligt: drej til styrbord, så I passerer bagbord mod bagbord.',
    'colregs.cpa': 'Nærmeste passage ca. {m} m om {min}:{s} min.',
    collision: 'Kollision med {name}!',
    wind: 'Vind',
    windValue: '{ms} m/s fra {from}°',
    windCalm: 'Stille',
    windTitle: 'Vind (kommer fra, m/s)',
    currentTitle: 'Strøm (sætter mod, knob)',
    windHelp: 'Vinden giver afdrift, og strømmen flytter vandet. Begge er ens over hele kortet. 0 slår dem fra. Strømmen kan ikke ses på vandet; den står kun her og i opgaven.',
    nightLevel: 'Nattens mørke',
    nightNormal: 'Normal',
    nightDarker: 'Mørkere',
    nightDarkest: 'Meget mørkt (ingen måne)',
    tools: 'Værktøjer',
    tasksGroup: 'Opgaver',
    taskDone: 'Opgaven er løst!',
    copyLink: 'Kopiér link til denne position',
    linkCopied: 'Linket er kopieret. Det åbner spillet her med samme misvisning, klokkeslæt og bestiksejlads.',
    'tool.wp': 'Waypoint',
    'tool.obs': 'Observeret sted',
    'tool.dr': 'Gisset sted',
    'tool.wp.hint': 'Klik på søkortet for at sætte et waypoint (firkant).',
    'tool.obs.hint': 'Klik der, hvor du har fundet din position (cirkel). Klokkeslæt og log noteres.',
    'tool.dr.hint': 'Klik der, hvor du har regnet din position ud (trekant). Klokkeslæt og log noteres.',
    undo: 'Fortryd',
    clearAll: 'Ryd alt',
    markLabel: 'kl. {time} · log {log}',
    bestik: 'Bestiksejlads (ingen GPS)',
    bestikHelp: 'Båden vises ikke på søkort og minikort, og beholden fart skjules. Brug kompas, log og ur, og marker selv din position. Facit viser sporet og den rigtige position.',
    toNight: 'Nat',
    toDay: 'Dag',
    timeFlows: 'Tiden går',
    timeFlowsHelp: 'Når tiden går, bliver det skumring og nat undervejs (1 time i spillet tager 1 minut). Knappen Dag/Nat skifter direkte.',
    lightLine: 'Fyrkarakter: {light}',
    'sector.title': 'Vinkelfyr',
    'sector.lines': [
      'Hvid sektor over sejlrenden. Rød sektor til bagbord og grøn til styrbord, set fra søen.',
      'Ser du rødt eller grønt, er du uden for renden.',
    ],
    schemaTitle: 'Kursretteskema',
    schemaChart: 'SØKORT',
    schemaCompass: 'KOMPAS',
    schemaCurrent: 'strøm',
    schemaLeeway: 'afdrift',
    schemaSideRule: '(BB−, SB+)',
    schemaSideRuleRev: '(BB+, SB−)',
    schemaShow: 'Vis kursretteskema',
    schemaDirection: 'Kursretteskemaets retning',
    schemaForward: 'Søkort → kompas',
    schemaReverse: 'Kompas → søkort',
    schemaToReverse: 'Vend: kompas → søkort',
    schemaToForward: 'Vend: søkort → kompas',
    east: 'Ø',
    west: 'V',
    bb: 'BB',
    sb: 'SB',
    settings: 'Indstillinger',
    variation: 'Misvisning',
    variationHelp: 'Misvisningen bruges i kursretteskemaet og ved pejling med håndkompas. Deviationen følger deviationstabellen.',
    eastLong: 'Østlig (Ø)',
    westLong: 'Vestlig (V)',
    save: 'Gem',
    'goto.skyd': 'Skydeområde Vest (båker)',
    'cable.title': 'Kabelbåke',
    'cable.lines': [
      'Viser et kabel på bunden. Kablet ligger i linjen gennem båkerne.',
      'Forbåke: cirkel med rødt centrum. Bagbåke: cirkel med rødt centrum og diamant med hvidt centrum.',
      'Ankring forbudt inden for 200 m af kablet.',
    ],
    'firing.title': 'Båke for skydeområde',
    'firing.lines': [
      'Markerer grænsen for et militært skydeområde.',
      'Sorte og gule vandrette striber. Forbåke: trekant med spidsen opad. Bagbåke: trekant med spidsen nedad.',
      'Området kan i perioder være lukket på grund af skydning fra Forsvaret.',
    ],
    'firing.left': 'Venstre grænse set fra søen.',
    'firing.right': 'Højre grænse set fra søen.',
    'firing.enter': 'Du sejler ind i {name}. Området kan i perioder være lukket på grund af skydning fra Forsvaret.',
    'chart.firing': 'Skydeområde',
    'chart.cable': 'Kabel',
  },
  en: {
    title: 'Sail Navigator',
    help: 'Help',
    switchLang: 'Dansk',
    stw: 'Speed through water',
    sog: 'Speed over ground',
    log: 'Log',
    depth: 'Depth',
    compassLabel: 'Steering compass (st.K.dv)',
    throttle: 'Throttle',
    rudder: 'Rudder',
    ahead: 'Ahead',
    astern: 'Astern',
    aground: 'Aground! Reverse to get free.',
    edge: 'Edge of the map. Turn around.',
    unitKn: 'kn',
    unitNm: 'NM',
    unitM: 'm',
    helpTitle: 'How to steer',
    helpLines: [
      '↑ / W: more throttle ahead',
      '↓ / S: less throttle, then astern',
      '← → / A D: rudder (release to centre)',
      'Space: throttle to neutral',
      'K: show/hide course correction table',
      'N: day/night',
      'P: hand bearing compass. Drag or ← → to aim, wheel for binoculars, Enter takes the bearing',
      'M: chart. I: mark info on/off',
      'Click or tap a mark or landmark for info',
      'Mouse wheel: zoom',
      'Phone and tablet: use the sliders for throttle and rudder',
      'If you run aground, the boat stops. Reverse to get free.',
    ],
    helpNote: 'The steering compass shows the compass course (st.K.dv) with variation and deviation. Variation can be changed under Settings. Buoyage follows IALA region A.',
    close: 'Close',
    cardinals: ['N', 'E', 'S', 'W'],

    chart: 'Chart',
    centreBoat: 'Centre on boat',
    markInfoOn: 'Mark info: on',
    markInfoOff: 'Mark info: off',
    northUp: 'N up',
    courseUp: 'C up',
    minimapModeTitle: 'Switch between north up and course up',
    scaleUnit: 'NM',
    wrongSide: 'You passed on the unsafe side of {mark}.',
    buoyageDir: 'Direction of buoyage: towards the {dir}.',
    dirs: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'],

    'mark.N.title': 'North cardinal',
    'mark.N.lines': ['Colour: black above yellow.', 'Topmark: two black cones, both pointing up.', 'Safe water to the north. Pass north of it.'],
    'mark.E.title': 'East cardinal',
    'mark.E.lines': ['Colour: black with a yellow band.', 'Topmark: two black cones, base to base.', 'Safe water to the east. Pass east of it.'],
    'mark.S.title': 'South cardinal',
    'mark.S.lines': ['Colour: yellow above black.', 'Topmark: two black cones, both pointing down.', 'Safe water to the south. Pass south of it.'],
    'mark.W.title': 'West cardinal',
    'mark.W.lines': ['Colour: yellow with a black band.', 'Topmark: two black cones, point to point.', 'Safe water to the west. Pass west of it.'],
    'mark.port.title': 'Port lateral mark',
    'mark.port.lines': ['Colour: red. Shape: can (cylinder).', 'Topmark: red cylinder.', 'Keep it on your port side when going in the direction of buoyage (in from the sea).'],
    'mark.starboard.title': 'Starboard lateral mark',
    'mark.starboard.lines': ['Colour: green. Shape: cone.', 'Topmark: green cone pointing up.', 'Keep it on your starboard side when going in the direction of buoyage (in from the sea).'],

    'landmark.lighthouse': 'Lighthouse',
    'landmark.church': 'Church',
    'landmark.mill': 'Windmill',
    'landmark.chimney': 'Chimney',
    landmarkLine: 'Landmark. Can be used to fix your position.',

    'beacon.front': 'Front beacon',
    beaconLit: 'Lit: can be seen at night.',
    beaconUnlit: 'Unlit: hard to see in the dark.',
    'beacon.rear': 'Rear beacon',
    'beacon.leading.lines': [
      'Leading beacon: marks a line through a narrow channel.',
      'Front: triangle pointing up. Rear: triangle pointing down, higher and further away.',
      'When front and rear are in line, you are on the leading line.',
    ],
    'leading.title': 'Leading line',
    'leading.onLine': 'The beacons are in line. You are on the line.',
    'leading.left': 'The rear beacon is seen left of the front one. You are about {m} m left of the line.',
    'leading.right': 'The rear beacon is seen right of the front one. You are about {m} m right of the line.',
    'leading.bearing': 'Line: {bearing} true towards the beacons.',

    goto: 'Go to …',
    'goto.start': 'Start basin',
    'goto.kalvegrund': 'Kalvegrund (cardinal marks)',
    'goto.sydrenden': 'Sydrenden from the sea (lateral marks)',
    'goto.nordlobet': 'Nordløbet (leading beacons)',
    'goto.fyr': 'Sydhoved lighthouse',
    'goto.kabel': 'Sundkablet (cable beacons)',
    sight: 'Bearing (P)',
    sightHint: 'Drag to aim. + and − are binoculars.',
    take: 'Take bearing',
    closeSight: 'Close',
    bearings: 'Bearings (hand compass)',
    bearingLine: '{n}. {reading} mag · {time} · log {log} NM',
    noBearings: 'No bearings yet. Press P to take one.',
    showFacit: 'Show answer',
    hideFacit: 'Hide answer',
    clearBearings: 'Clear bearings',
    plot: 'Plot bearing line',
    clearPlots: 'Clear lines',
    plotPick: 'Pick the landmark or mark you took the bearing of.',
    plotTitle: 'Bearing line',
    plotTo: 'Bearing line from',
    plotFrom: 'Bearing',
    plotOwn: 'Type it in',
    plotKind: 'The bearing is',
    plotMv: 'magnetic (mv)',
    plotRv: 'true (rv)',
    plotDraw: 'Plot',
    magneticShort: 'mag',
    facitLabel: 'answer',
    clock: 'Clock',
    'ship.coaster': 'Coaster (cargo ship)',
    'ship.motorboat': 'Motorboat',
    'ship.sailboat': 'Sailing vessel under sail',
    shipLength: 'Length about {m} m.',
    'shipLights.ship': 'At night: two masthead lights (the after one higher), sidelights and a sternlight.',
    'shipLights.power': 'At night: masthead light, sidelights and sternlight.',
    'shipLights.sail': 'At night: sidelights and sternlight, no masthead light.',
    'colregs.title': 'Collision regulations',
    'colregs.crossingStarboard': 'Your courses cross and the vessel is on your starboard side (rule 15).',
    'colregs.crossingPort': 'Your courses cross and the vessel is on your port side (rule 15).',
    'colregs.headon': 'You are meeting head-on (rule 14). Both turn to starboard.',
    'colregs.overtaking': 'You are overtaking the vessel (rule 13).',
    'colregs.overtaken': 'The vessel is overtaking you (rule 13).',
    'colregs.sailing': 'The vessel is a sailing vessel under sail. Power gives way to sail (rule 18).',
    'colregs.narrowChannel': 'The vessel can only navigate in the channel. You must not impede it (rule 9).',
    'colregs.role.giveway': 'You must give way: act early and clearly, preferably by turning to starboard and passing astern (rule 16).',
    'colregs.role.standon': 'You are the stand-on vessel: keep your course and speed, but be ready to act (rule 17).',
    'colregs.role.both': 'You both give way: turn to starboard so you pass port to port.',
    'colregs.cpa': 'Closest approach about {m} m in {min}:{s} min.',
    collision: 'Collision with {name}!',
    wind: 'Wind',
    windValue: '{ms} m/s from {from}°',
    windCalm: 'Calm',
    windTitle: 'Wind (coming from, m/s)',
    currentTitle: 'Current (setting towards, knots)',
    windHelp: 'The wind gives leeway and the current moves the water. Both are the same all over the map. 0 turns them off. The current cannot be seen on the water; it is only shown here and in the exercise.',
    nightLevel: 'Darkness at night',
    nightNormal: 'Normal',
    nightDarker: 'Darker',
    nightDarkest: 'Very dark (no moon)',
    tools: 'Tools',
    tasksGroup: 'Exercises',
    taskDone: 'Exercise completed!',
    copyLink: 'Copy link to this position',
    linkCopied: 'The link is copied. It opens the game here with the same variation, time and dead reckoning setting.',
    'tool.wp': 'Waypoint',
    'tool.obs': 'Observed position',
    'tool.dr': 'DR position',
    'tool.wp.hint': 'Click on the chart to set a waypoint (square).',
    'tool.obs.hint': 'Click where you found your position (circle). Time and log are noted.',
    'tool.dr.hint': 'Click where you worked out your position (triangle). Time and log are noted.',
    undo: 'Undo',
    clearAll: 'Clear all',
    markLabel: '{time} · log {log}',
    bestik: 'Dead reckoning (no GPS)',
    bestikHelp: 'The boat is not shown on the chart or minimap, and speed over ground is hidden. Use compass, log and clock, and mark your position yourself. The answer shows the track and the real position.',
    toNight: 'Night',
    toDay: 'Day',
    timeFlows: 'Time runs',
    timeFlowsHelp: 'When time runs, dusk and night come along the way (1 hour in the game takes 1 minute). The Day/Night button switches at once.',
    lightLine: 'Light: {light}',
    'sector.title': 'Sector light',
    'sector.lines': [
      'White sector over the channel. Red sector to port and green to starboard, seen from the sea.',
      'If you see red or green, you are outside the channel.',
    ],
    schemaTitle: 'Course correction table',
    schemaChart: 'CHART',
    schemaCompass: 'COMPASS',
    schemaCurrent: 'current',
    schemaLeeway: 'leeway',
    schemaSideRule: '(P−, S+)',
    schemaSideRuleRev: '(P+, S−)',
    schemaShow: 'Show course correction table',
    schemaDirection: 'Direction of the table',
    schemaForward: 'Chart → compass',
    schemaReverse: 'Compass → chart',
    schemaToReverse: 'Flip: compass → chart',
    schemaToForward: 'Flip: chart → compass',
    east: 'E',
    west: 'W',
    bb: 'P',
    sb: 'S',
    settings: 'Settings',
    variation: 'Variation',
    variationHelp: 'Variation is used in the course correction table and for bearings with the hand compass. Deviation follows the deviation table.',
    eastLong: 'East (E)',
    westLong: 'West (W)',
    save: 'Save',
    'goto.skyd': 'Firing range West (beacons)',
    'cable.title': 'Cable beacon',
    'cable.lines': [
      'Shows a cable on the bottom. The cable lies on the line through the beacons.',
      'Front: circle with a red centre. Rear: circle with a red centre and a diamond with a white centre.',
      'No anchoring within 200 m of the cable.',
    ],
    'firing.title': 'Firing range beacon',
    'firing.lines': [
      'Marks the boundary of a military firing range.',
      'Black and yellow horizontal stripes. Front: triangle pointing up. Rear: triangle pointing down.',
      'The area may at times be closed because of firing by the armed forces.',
    ],
    'firing.left': 'Left boundary seen from the sea.',
    'firing.right': 'Right boundary seen from the sea.',
    'firing.enter': 'You are entering {name}. The area may at times be closed because of firing by the armed forces.',
    'chart.firing': 'Firing range',
    'chart.cable': 'Cable',
  },
};

const STORAGE_KEY = 'sailnavigator.lang';
let lang = 'da';
const listeners = [];

function readStored() {
  try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
}
function writeStored(value) {
  try { localStorage.setItem(STORAGE_KEY, value); } catch { /* storage unavailable */ }
}

/** Picks the language: URL (?lang=en), then the last choice, else Danish. */
export function initI18n(urlLang) {
  const wanted = urlLang || readStored() || 'da';
  lang = STRINGS[wanted] ? wanted : 'da';
  applyI18n();
}

export function getLang() {
  return lang;
}

/** Text for a key. With params, {name} placeholders are filled in. */
export function t(key, params) {
  let value = STRINGS[lang][key];
  if (value === undefined) value = STRINGS.da[key] ?? key;
  if (params && typeof value === 'string') {
    value = value.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? params[k] : `{${k}}`));
  }
  return value;
}

/** Number with the decimal separator of the current language. */
export function formatNumber(value, decimals) {
  const s = value.toFixed(decimals);
  return lang === 'da' ? s.replace('.', ',') : s;
}

export function setLang(next) {
  if (!STRINGS[next] || next === lang) return;
  lang = next;
  writeStored(next);
  applyI18n();
  listeners.forEach((fn) => fn(lang));
}

export function toggleLang() {
  setLang(lang === 'da' ? 'en' : 'da');
}

export function onLangChange(fn) {
  listeners.push(fn);
}

/** Fills every element that has data-i18n="key" with the text for the current language. */
export function applyI18n(root = document) {
  document.documentElement.lang = lang;
  document.title = t('title');
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => {
    el.title = t(el.dataset.i18nTitle);
    el.setAttribute('aria-label', el.title);
  });
  // Lists: data-i18n-list="key" where the text is an array of lines.
  root.querySelectorAll('[data-i18n-list]').forEach((el) => {
    el.replaceChildren(...t(el.dataset.i18nList).map((line) => {
      const li = document.createElement('li');
      li.textContent = line;
      return li;
    }));
  });
}
