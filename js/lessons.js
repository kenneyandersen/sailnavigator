// Lektioner (lessons) on the lesson map (js/lesson-world.js). Open one with ?lesson=<id> or in the main
// menu. All texts are here, in Danish and English, so a teacher can change a lesson in one place.
// js/lesson.js shows them.
//
// Fields:
//   lesson, part               which lesson (a key of LESSON_TITLES) and which part of it
//   night: true                it is dark (a card can change it, see below)
//   show: ['compass', 'minimap']  what is on the screen besides throttle and rudder. Also possible:
//                              'instruments', 'schema', 'sight' (Pejl, bearings), 'markInfo', 'chartTools' (bearing
//                              lines, waypoints, positions and print on the chart) and 'position'
//                              (latitude and longitude on the chart)
//   compass: 'mv'              the compass has no deviation in this part (it shows st.K.mv)
//   start: { x, z, heading }   where the boat starts. The parts of a lesson hang together: when one is
//                              done, a yellow marker stands here, and the next part begins when the boat
//                              reaches it. So put it near the end of the part before.
//   help: ['dev', 'signs']     what the help button by the goal and on the chart shows, besides the schema filled in, the numbers
//                              worked out and the last card: 'dev' (the deviation table), 'signs' (add or subtract), 'sides' (the
//                              same with BB and SB), 'ftd' (formulas for fart, tid and distance), 'calc' (calculator)
//   maxKn: 10                  the boat does no more than this, and there is no turbo
//   steps: the lesson, one step after the other:
//     at: { x, z, r }          the step begins when the boat gets here (none: at once)
//                              hidden: true shows no column or arrow (the student steers by something else)
//                              chartOnly: true shows the place on the chart, but not on the water
//                              near: 65         hidden until the boat is this near; da/en has miss: the remark when it goes past
//                              inLine: 'baakeloebet-1' waits, within r, until the båker of that line are in line
//     until: { ... }           instead of at: the step begins when the boat does this:
//                              kn: [5, 99]      the speed is between these (astern is negative)
//                              course: 90       the compass shows this, give or take `within` degrees
//                              hold: 4          and has done so for 4 seconds
//                              sector: id, colour: 'W'   that vinkelfyr shows this colour (with hold)
//                              towards: 'sille' the bow points at this ship (with hold); nothing tells where it is, but
//                                               after 30 s the big arrow helps
//                              chart: true      the chart has been opened and closed again
//                              track: true      (with course) shows beh.K.rv at the top as well
//                              over: 90         beh.K.rv is this, give or take `within` (instead of the compass)
//                              dv: true         (with course) shows the deviation at the top as well
//                              wrong: [{ course, da, en }]   (with course) a remark if this course is held instead
//                              meet: 'karen'    the boat has met this ship (js/meetings.js) as the rules say; otherwise a
//                                               remark tells what went wrong, and the ship comes again
//                              transit: ['skorstenen', 'bugtby-kirke']   these two are in line (overét)
//                              bearing: ['oestmoellen']   bearings have been taken of these with the hand compass
//                              plot: ['oestmoellen']      and drawn on the chart as Pejl.rv; a wrong line is removed again
//                              fix: 45          an observed position is marked on the chart within 45 m of the boat
//                              bridge: 'oestersundsbroen'   the boat has gone through that bridge
//                              run: 0.2         so many sømil sailed by the log while a clock runs; {runMin} is the time in minutes
//                              leg: { min: 1.5, mark: true }   the course {dv} held at full speed (maxKn) for so many minutes, from when
//                                               the boat is on it. mark: the place is marked on the chart then. The boat stops at the
//                                               end; {log} is what the log has counted. turn: true: the student turns when the time is
//                                               up. now: true: the clock starts at once
//                              dr: [{ course: 90, nm: 0.3, log }]   these legs are set off on the chart with Afsæt bestik (show: 'legs').
//                                               log: the distance through the water, if using it is the likely mistake
//                              onLine: 'kontrol-nord-1'   the boat sails along this båkelinje towards the båker
//     line: 'baakeloebet-1'    a remark when the boat leaves this båkelinje on the way (channel id and leg).
//                              First a big arrow shows how far to turn, until the bow points along it
//     sector: id               a remark when a vinkelfyr stops being white on the way
//     keep: { starboard: 'vestersund' }   a remark when the boat is on the port side of that channel on the way, or
//           { lane: 'cross' }  in a trafikseparering: when it does not cross the lanes at right angles; 'follow': when it does
//                              not go with the eastbound traffic; 'leave': crosses the westbound lane, free in the other
//     schema: { start, mv }    the course for {dv} in this step, instead of the schema the student filled in; {next}: that of the next
//     look: 'solhavn-fyr'      what the eye button keeps in view on the way (the id of a mark, light or båke).
//                              Otherwise the vinkelfyr, the front båke, the light the cards tell about (inStepWith)
//                              or the column; false: no button (the student must find it)
//     cards: [...]             shown one at a time while the game stands still (none: sail on)
//     wrong: { at, da, en }    a remark if the boat gets to `at` instead (a wrong turning), or a list of them
//     da/en: { goal }          the task shown at the top while sailing to this step
//   A card has da/en: { title, text: [paragraphs] } and optionally
//     marks: ['port', 'starboard']   pictures of these marks; also 'preferredPort' (green with a red
//                              band), 'preferredStarboard' (red with a green band), 'north', 'east',
//                              'south', 'west', 'safewater', 'isolated', 'special' and 'wreck', and the
//                              båker in js/mark-picture.js ('leadingPair', 'cablePair' ...).
//                              da/en may have captions: [...], a word under each picture
//     lights: ['Fl(2)10s']     living pictures of lights with these fyrkarakterer, with a strip of seconds under
//                              them (strip: false leaves it out, for questions).
//                              inStepWith: 'solhavn-fyr' lets them blink together with that light on the map;
//                              buoy: true draws a buoy instead of a lighthouse
//     drawings: ['clock']      other drawings (js/light-picture.js): 'sector', 'sector-red' ..., 'leading-line' ...
//     look: 'solhavn-fyr'      the camera turns to this while the card is shown, if it is out of sight
//                              (inStepWith does the same). Not for cards asking about left and right.
//     view: 'frida'            a ship from js/lesson-ships.js seen through binoculars, just as it lies out there; the
//                              camera turns to it. A ship that is to sail sets off when a card tells about it, and
//                              when the card is a question, first when it is answered
//                              The last such card of a step has a button for sailing freely round the ship first;
//                              study: 'bjoern' picks another ship for it, study: false leaves it out
//     aim: { x: 0.5, y: 2, z: 3.4, h: 5 }   (with view) the binoculars show only this place on board, h metres high
//     meet: 'karen'            this ship is put in front of the boat, ready to be met in the next step (until.meet)
//     fog: 'thick'             fog comes with this card, and it stays so; 'light' or 'none' (a part can have it too)
//     signals: ['s', 'lss']    sound signals to look at and press to hear: s short, l prolonged, b bell, g gong,
//                              k one stroke on the bell, x a shot, c without a break, . and - Morse
//     distress: { sille: ['rocket'] }   who shows which distress signals from this card on, until another card says something
//                              else ({} for none): 'rocket', 'flare', 'smoke', 'flags' (N over C), 'square' (flag and ball),
//                              'arms', 'sos' (a light), 'horn' and 'fire' (js/distress.js). own: ['engineSmoke'] is smoke from the
//                              student's own boat
//     fire: 'triangle'         the fire triangle; da/en has heat, oxygen and fuel: what it means to take that side away
//     fire: { thing: 'pan', ok: ['blanket'] }   a fire to put out (js/lesson-fire.js): 'pan', 'cushion', 'panel' or 'engine'. da/en
//                              has a reply for each of water, blanket, powder, foam and co2
//     distressButton: true     the student holds down the DISTRESS button of a VHF radio; da/en has short and right: the replies
//     order: true              the student presses da/en.lines in the right order; da/en has wrong and right. {pos} in them is
//                              the boat's position
//     drawings: ['distress:rocket']   living pictures of signals, see js/distress-picture.js
//     blow: 'sssss'            the student gives this signal on the horn; da/en has right: the reply when it is right
//     reply: 'l'               and this signal is heard from a ship further away afterwards
//     ask: { value: 2, tol: 0.05, unit: 'sm', decimals: 0 }   the student works out a number, give or take tol. da/en has right:
//                              the reply, and traps: [[120, reply]] for the usual mistakes. run: true instead of value: the
//                              speed on the trip of until.run
//     callBridge: 'oestersundsbroen'   that bridge is asked to open when the cards are read; from then on the student has
//                              the button for it too
//     night: true / false      night falls, or day comes, with this card, and it stays so
//     drawings: ['norths:22', 'norths:18,20']   true and magnetic north, and compass north: the angles as drawn;
//                              'rose:4,2020,12' (4° E in 2020, 12' E a year), 'course:90,4' (course and variation)
//                              'meet:motor,sail,-42,90,60' (two vessels from above: own, other, where it is and its
//                              heading, seen from the own bow, and where the wind comes from), 'ranks' (who gives way)
//                              and 'dev-table:60' (six lines of the deviation table from 060°)
//     drawings: ['ship-sectors', 'lamps:red,white', 'shapes:ball,diamond']   the lanterns of a ship from above,
//                              lights one above the other, and day shapes one above the other
//                              'three-courses' (styret, sejlet and beholden kurs) and 'drift:90,180,0,sides' (a boat on 090°, the
//                              current going to 180°, the wind from 0°; leave one empty to have only the other; sides names BB and SB)
//     A goal with {dv} shows the last line of the schema the student filled in just before.
//     schema: { start: 270, mv: 4, current: 6, leeway: 5, ask: true }   a kursretteskema (js/lesson-schema.js) from the
//                              chart to the compass, or up: true from the compass to the chart. start: the first course.
//                              mv: Ø +. current, leeway: the side they come in from, SB + and BB − (none: only the lines from
//                              st.K.rv to st.K.dv). The deviation and the rest are worked out. ask: the student fills it in
//     drift: { current: [180, 1], wind: [0, 13] }   current towards 180° of 1 knot and wind from 0° of 13 m/s come with this
//                              card, and stay so until another card has drift ({} for none) or the part is done
//     blind: true / false      the boat is not shown on the chart from this card on, or is shown again
//     move: { x, z, heading }  the boat is moved there when the card is shown
//     horizon: { flame: 17, eye: 2 }   the student drags a boat until the light comes up over the horizon; da/en has
//                              under, over and right: the replies. Heights in metres (js/lesson-horizon.js)
//     drawings: ['lines:transit']   stedlinjer: also 'lines:bearing', 'lines:distance', 'lines:cross,84' (two bearings with
//                              that angle), 'lines:three'; 'kiming-table'; and 'routes:channel', 'routes:tss', 'routes:cross', 'routes:join'; 'ftd'; 'leg:one', 'leg:two', 'leg:current'
//     In the texts {pmv} and {prv} are the student's last bearing, and {off} the metres from the boat to the place marked
//     work: ['dev', 'signs']   a sum: the card is large, with these tools beside it (the same as in help). Cards with ask get
//                              them by themselves, and then a 'dev-table:' drawing is left out, as the whole table is there
//     answer: 0                a question: da/en also has options: [...] (answer = the right one,
//                              counted from 0) and why: [...] (the reply to each option)

/** The lessons in the menu, in this order. They are named after what they are about, not numbered.
 * text: a line of help. map: 'coast' for the lessons on the second map (js/lesson-coast.js). more: true says in the menu that more parts are on the way. */
export const LESSON_TITLES = {
  intro: { da: 'Kom godt i gang', en: 'Getting started', text: { da: 'Gas, ror, kompas og kort. Kan du det, så spring over.', en: 'Throttle, rudder, compass and chart. Skip it if you know them.' } },
  afmaerkning: { da: 'Afmærkning: bøjer og båker', en: 'Buoyage: buoys and beacons' },
  fyr: { da: 'Fyr og fyrkarakterer', en: 'Lights and their characteristics' },
  skibe: { da: 'Skibe: lanterner og dagsignaler', en: 'Ships: lights and day shapes' },
  'kompas-nord': { da: 'Kompas: misvisning og deviation', en: 'Compass: variation and deviation' },
  vigeregler: { da: 'Vigeregler', en: 'Rules for giving way' },
  lydsignaler: { da: 'Lydsignaler', en: 'Sound signals' },
  noedsignaler: { da: 'Nødsignaler', en: 'Distress signals' },
  brand: { da: 'Brand om bord', en: 'Fire on board' },
  kursretteskema: { da: 'Kursretteskemaet', en: 'The course correction table' },
  pejling: { da: 'Pejling og stedbestemmelse', en: 'Bearings and finding your position', map: 'coast' },
  'snaevre-loeb': { da: 'Snævre løb, trafikruter og broer', en: 'Channels, traffic lanes and bridges', map: 'coast' },
  bestik: { da: 'Bestiksejlads: fart, tid og distance', en: 'Dead reckoning: speed, time and distance', map: 'coast' },
};

// Part 3: the remark when the boat passes a cardinal mark on the wrong side, over the shoal at (x, z).
const overShoal = (x, z) => ({
  at: { x, z, r: 45 },
  da: 'Du er inde over grunden. Sejl ud igen, og gå om på den anden side af kardinalmærket.',
  en: 'You are over the shoal. Sail out again and go to the other side of the cardinal mark.',
});

export const LESSONS = [
  {
    id: 'gas-ror',
    lesson: 'intro',
    part: 1,
    show: [],
    cardAbove: true, // the cards tell about the throttle and the rudder, so they must not cover them
    start: { x: -150, z: 1050, heading: 0 },
    da: { title: 'Gas og ror', text: 'Sejl frem, stop, bak og drej' },
    en: { title: 'Throttle and rudder', text: 'Go ahead, stop, go astern and turn' },
    steps: [
      {
        cards: [
          {
            da: { title: 'Velkommen om bord', text: [
              'Her lærer du at styre båden. Der er god plads og dybt vand, så du kan roligt prøve dig frem.',
            ] },
            en: { title: 'Welcome aboard', text: [
              'Here you learn to handle the boat. There is plenty of room and deep water, so feel free to try things out.',
            ] },
          },
          {
            da: { title: 'Gashåndtaget', text: [
              'Gashåndtaget er skyderen til højre. Op er frem, og ned er bak.',
              'Midten hedder N, neutral. Så trækker motoren ikke.',
              'På tastaturet: ↑ og ↓. Mellemrum sætter i neutral.',
            ] },
            en: { title: 'The throttle', text: [
              'The throttle is the slider on the right. Up is ahead and down is astern.',
              'The middle is N, neutral. Then the engine does not drive the boat.',
              'On the keyboard: ↑ and ↓. Space goes to neutral.',
            ] },
          },
        ],
      },
      {
        until: { kn: [5, 99], hold: 2 },
        da: { goal: 'Giv gas frem, til du sejler mere end 5 knob' },
        en: { goal: 'Give throttle ahead until you make more than 5 knots' },
        cards: [
          {
            da: { title: 'Du sejler', text: [
              'Farten måles i knob. 1 knob er 1 sømil i timen, og det er næsten 2 km/t.',
              'En båd har ingen bremse. Når du sætter gassen i neutral, glider den videre, til vandet har bremset den.',
            ] },
            en: { title: 'You are under way', text: [
              'Speed is measured in knots. 1 knot is 1 nautical mile per hour, which is nearly 2 km/h.',
              'A boat has no brakes. When you put the throttle in neutral it glides on until the water has slowed it down.',
            ] },
          },
        ],
      },
      {
        until: { kn: [-0.3, 0.3], hold: 1 },
        da: { goal: 'Sæt gassen i neutral (N), og vent, til båden ligger stille' },
        en: { goal: 'Put the throttle in neutral (N) and wait until the boat has stopped' },
        cards: [
          {
            da: { title: 'Bak', text: [
              'Med bak sejler båden baglæns. Du kan også bruge det til at stoppe hurtigere.',
              'Prøv at bakke. Træk gassen ned under midten.',
            ] },
            en: { title: 'Astern', text: [
              'Astern makes the boat go backwards. You can also use it to stop faster.',
              'Try it. Pull the throttle down below the middle.',
            ] },
          },
        ],
      },
      {
        until: { kn: [-99, -1.5], hold: 2 },
        da: { goal: 'Bak, til du sejler mere end 1,5 knob baglæns' },
        en: { goal: 'Go astern until you make more than 1.5 knots backwards' },
        cards: [
          {
            da: { title: 'Roret', text: [
              'Roret er skyderen forneden, eller ← og → på tastaturet. Når du slipper, går det tilbage til midten.',
              'Roret virker kun, når båden sejler. Ligger du stille, sker der ingenting.',
            ] },
            en: { title: 'The rudder', text: [
              'The rudder is the slider at the bottom, or ← and → on the keyboard. When you let go, it returns to the middle.',
              'The rudder only works when the boat is moving. If you are stopped, nothing happens.',
            ] },
          },
          {
            da: { title: 'Bagbord og styrbord', text: [
              'Om bord siger man bagbord for venstre og styrbord for højre, når du ser fremad.',
              'Nu kommer der en grøn søjle om styrbord. Sejl hen til den. Er den ude af syne, viser en stor pil, hvilken vej du skal dreje.',
            ] },
            en: { title: 'Port and starboard', text: [
              'On board, left is called port and right is called starboard, when you look ahead.',
              'A green column now appears to starboard. Sail to it. If it is out of sight, a big arrow shows which way to turn.',
            ] },
          },
        ],
      },
      {
        at: { x: -70, z: 800, r: 26 },
        da: { goal: 'Sejl frem, og drej til styrbord mod den grønne søjle' },
        en: { goal: 'Go ahead and turn to starboard towards the green column' },
        cards: [
          {
            answer: 0,
            da: { title: 'Prøv selv', text: ['Den næste søjle er til venstre for dig. Hvad hedder den side?'],
              options: ['Bagbord', 'Styrbord'],
              why: ['Rigtigt. Bagbord er venstre side, når du ser fremad.', 'Nej. Styrbord er højre side. Prøv igen.'] },
            en: { title: 'Try it', text: ['The next column is to your left. What is that side called?'],
              options: ['Port', 'Starboard'],
              why: ['Correct. Port is the left side when you look ahead.', 'No. Starboard is the right side. Try again.'] },
          },
        ],
      },
      {
        at: { x: -200, z: 660, r: 26 },
        da: { goal: 'Drej til bagbord, og sejl til den næste søjle' },
        en: { goal: 'Turn to port and sail to the next column' },
        cards: [
          {
            da: { title: 'Det har du lært', text: [
              'Gassen styrer farten: frem, neutral og bak. Båden glider videre, så stop i god tid.',
              'Roret drejer båden, men kun når den sejler.',
              'Bagbord er venstre, og styrbord er højre.',
            ] },
            en: { title: 'What you have learned', text: [
              'The throttle controls the speed: ahead, neutral and astern. The boat glides on, so stop in good time.',
              'The rudder turns the boat, but only when it is moving.',
              'Port is left and starboard is right.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'kompas',
    lesson: 'intro',
    part: 2,
    show: ['compass'],
    start: { x: -230, z: 570, heading: 0 },
    da: { title: 'Kompas og retninger', text: 'Verdenshjørner og grader: hold en kurs' },
    en: { title: 'Compass and directions', text: 'Points of the compass and degrees: hold a course' },
    steps: [
      {
        cards: [
          {
            da: { title: 'Kompasset', text: [
              'Nu er kompasset kommet frem i venstre side. Den røde streg foroven viser, hvor stævnen peger. Det er din kurs.',
              'N er nord, Ø er øst, S er syd, og V er vest.',
              'Når båden drejer, ser det ud, som om skiven drejer rundt. I virkeligheden bliver den ved med at pege mod nord.',
            ] },
            en: { title: 'The compass', text: [
              'The compass has now appeared on the left. The red line at the top shows where the bow points. That is your heading.',
              'N is north, E is east, S is south and W is west.',
              'When the boat turns, the card seems to turn round. In fact it keeps pointing north.',
            ] },
          },
          {
            da: { title: 'Grader', text: [
              'En kurs angives i grader, hele vejen rundt med uret fra 0 til 360.',
              'Nord er 0°, øst er 90°, syd er 180°, og vest er 270°.',
              'Tallet under kompasset er din kurs lige nu.',
            ] },
            en: { title: 'Degrees', text: [
              'A course is given in degrees, clockwise all the way round from 0 to 360.',
              'North is 0°, east is 90°, south is 180° and west is 270°.',
              'The number below the compass is your heading right now.',
            ] },
          },
        ],
      },
      {
        until: { course: 90, within: 10, hold: 4 },
        da: { goal: 'Sejl mod øst: styr 90° på kompasset' },
        en: { goal: 'Sail east: steer 90° on the compass' },
        cards: [
          {
            answer: 1,
            da: { title: 'Du sejler mod øst', text: ['Nu skal du mod syd. Hvilken vej er kortest at dreje?'],
              options: ['Til bagbord', 'Til styrbord'],
              why: ['Nej. Til bagbord falder tallene, og så kommer du mod nord. Prøv igen.', 'Rigtigt. Til styrbord stiger tallene, fra 90° til 180°.'] },
            en: { title: 'You are sailing east', text: ['Now you want to go south. Which way is the shorter turn?'],
              options: ['To port', 'To starboard'],
              why: ['No. To port the numbers fall, and you end up going north. Try again.', 'Correct. To starboard the numbers rise, from 90° to 180°.'] },
          },
        ],
      },
      {
        until: { course: 180, within: 10, hold: 4 },
        da: { goal: 'Drej til syd: styr 180°' },
        en: { goal: 'Turn south: steer 180°' },
        cards: [
          {
            da: { title: 'Midt imellem', text: [
              'Midt mellem to verdenshjørner ligger fx nordøst på 45° og sydøst på 135°.',
              'Kurser skrives altid med tre cifre, så øst er 090° og nordøst er 045°. Så er man ikke i tvivl om, hvad der står.',
            ] },
            en: { title: 'In between', text: [
              'Halfway between two points of the compass lie for example north-east at 45° and south-east at 135°.',
              'Courses are always written with three figures, so east is 090° and north-east is 045°. Then there is no doubt about what it says.',
            ] },
          },
          {
            answer: 1,
            da: { title: 'Prøv selv', text: ['Hvilken retning er 225°?'],
              options: ['Sydøst', 'Sydvest', 'Nordvest'],
              why: ['Nej. Sydøst er 135°. Se efter tallene på kompasset, og prøv igen.', 'Rigtigt. 225° ligger midt mellem syd (180°) og vest (270°).', 'Nej. Nordvest er 315°. Se efter tallene på kompasset, og prøv igen.'] },
            en: { title: 'Try it', text: ['Which direction is 225°?'],
              options: ['South-east', 'South-west', 'North-west'],
              why: ['No. South-east is 135°. Look at the numbers on the compass and try again.', 'Correct. 225° is halfway between south (180°) and west (270°).', 'No. North-west is 315°. Look at the numbers on the compass and try again.'] },
          },
        ],
      },
      {
        until: { course: 225, within: 8, hold: 8 },
        da: { goal: 'Styr 225°, og hold kursen i 8 sekunder' },
        en: { goal: 'Steer 225° and hold the course for 8 seconds' },
        cards: [
          {
            da: { title: 'Det har du lært', text: [
              'Den røde streg på kompasset viser din kurs.',
              'Nord er 000°, øst 090°, syd 180° og vest 270°.',
              'Til styrbord stiger tallene, og til bagbord falder de.',
            ] },
            en: { title: 'What you have learned', text: [
              'The red line on the compass shows your heading.',
              'North is 000°, east 090°, south 180° and west 270°.',
              'To starboard the numbers rise, and to port they fall.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'kort',
    lesson: 'intro',
    part: 3,
    show: ['compass', 'minimap'],
    start: { x: -210, z: 760, heading: 0 },
    da: { title: 'Søkortet', text: 'Find dig selv på kortet, og sejl efter det' },
    en: { title: 'The chart', text: 'Find yourself on the chart and sail by it' },
    steps: [
      {
        cards: [
          {
            da: { title: 'Minikortet', text: [
              'Øverst til højre er der nu et lille søkort. Den røde pil er dig, og den peger samme vej som båden.',
              'Nord er altid opad på kortet. Så er øst til højre, syd nedad og vest til venstre.',
            ] },
            en: { title: 'The small chart', text: [
              'At the top right there is now a small chart. The red arrow is you, and it points the same way as the boat.',
              'North is always up on the chart. So east is to the right, south is down and west is to the left.',
            ] },
          },
          {
            da: { title: 'Farverne', text: [
              'Gult er land. Blåt er lavt vand, og hvidt er dybt vand.',
              'Tallene i vandet er dybden i meter.',
              'Tryk på minikortet for at åbne det store søkort. Træk for at flytte det, og zoom ind og ud. Se efter, hvad der står på den lille ø øst for dig, og luk så kortet igen.',
            ] },
            en: { title: 'The colours', text: [
              'Yellow is land. Blue is shallow water and white is deep water.',
              'The numbers in the water are the depth in metres.',
              'Tap the small chart to open the full chart. Drag to move it, and zoom in and out. See what it says on the small island to the east of you, then close the chart again.',
            ] },
          },
        ],
      },
      {
        until: { chart: true },
        da: { goal: 'Tryk på minikortet, find den lille ø mod øst, og luk kortet igen' },
        en: { goal: 'Tap the small chart, find the small island to the east, and close the chart again' },
        cards: [
          {
            answer: 0,
            da: { title: 'Hvad så du?', text: ['Hvad står der på den lille ø øst for dig?'],
              options: ['Et fyr', 'En kirke', 'En havn'],
              why: ['Rigtigt. Det er Holmen Fyr. Kig efter det om styrbord.', 'Nej. Kirken ligger i Solhavn, langt mod nord. Prøv igen.', 'Nej. Øen er for lille til en havn. Prøv igen.'] },
            en: { title: 'What did you see?', text: ['What stands on the small island to the east of you?'],
              options: ['A lighthouse', 'A church', 'A harbour'],
              why: ['Correct. It is Holmen lighthouse. Look for it to starboard.', 'No. The church is in Solhavn, far to the north. Try again.', 'No. The island is too small for a harbour. Try again.'] },
          },
          {
            da: { title: 'Sejl efter kortet', text: [
              'Der er nu et grønt mærke på minikortet. Det findes kun på kortet, så der er ingen søjle på vandet.',
              'Når du sejler videre, kan du også åbne det store søkort. Se, hvilken retning mærket ligger i, og styr den vej efter kompasset.',
              'Den røde pil på kortet viser, om du er på vej.',
            ] },
            en: { title: 'Sail by the chart', text: [
              'There is now a green mark on the small chart. It is only on the chart, so there is no column on the water.',
              'Once you sail on, you can also open the full chart. See which direction the mark lies in, and steer that way by the compass.',
              'The red arrow on the chart shows whether you are on your way.',
            ] },
          },
        ],
      },
      {
        at: { x: 60, z: 690, r: 32, chartOnly: true },
        da: { goal: 'Sejl til det grønne mærke på kortet' },
        en: { goal: 'Sail to the green mark on the chart' },
        cards: [
          {
            da: { title: 'Du fandt vej', text: [
              'Du har lige navigeret: du så på kortet, valgte en kurs og styrede efter kompasset.',
              'Nu er der kun et kort stykke mod nord til det sted, hvor den næste lektion begynder.',
            ] },
            en: { title: 'You found your way', text: [
              'You have just navigated: you looked at the chart, chose a course and steered by the compass.',
              'Now it is only a short way north to the place where the next lesson begins.',
            ] },
          },
        ],
      },
      {
        at: { x: 20, z: 540, r: 28 },
        da: { goal: 'Sejl mod nord til den grønne søjle' },
        en: { goal: 'Sail north to the green column' },
        cards: [
          {
            da: { title: 'Så er du klar', text: [
              'Du kan styre båden, holde en kurs og finde vej på kortet.',
              'I næste lektion lærer du, hvad bøjerne betyder. De første ligger lige forude mod nord.',
            ] },
            en: { title: 'You are ready', text: [
              'You can handle the boat, hold a course and find your way on the chart.',
              'In the next lesson you learn what the buoys mean. The first ones are straight ahead to the north.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'roed-groen',
    lesson: 'afmaerkning',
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
              'Øjet ved målet drejer kameraet mod det, du skal holde øje med.',
            ] },
            en: { title: 'How to steer', text: [
              'Throttle: the slider on the right, or ↑ and ↓ on the keyboard.',
              'Rudder: the slider at the bottom, or ← and →.',
              'Sail to the green column. It always shows where to go.',
              'The eye by the goal turns the camera towards what you should watch.',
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
            look: 'solrenden-1-port',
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
            look: 'solrenden-1-starboard',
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
            marks: ['port', 'starboard'],
            da: { title: 'Afmærkningen hedder IALA A', text: [
              'Reglerne for bøjer er internationale og hedder IALA. Verden er delt i to regioner, og Danmark hører til region A.',
              'I region A er rød om bagbord og grøn om styrbord, når du er indgående.',
              'I region B, bl.a. i Nord- og Sydamerika, er de røde og grønne bøjer byttet om. De andre mærker er ens overalt.',
            ] },
            en: { title: 'The system is called IALA A', text: [
              'The rules for buoys are international and called IALA. The world is divided into two regions, and Denmark is in region A.',
              'In region A red is to port and green to starboard when you are inbound.',
              'In region B, which includes North and South America, the red and green buoys are swapped. The other marks are the same everywhere.',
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
              'Sådan er det i IALA region A, som Danmark hører til.',
            ] },
            en: { title: 'What you have learned', text: [
              'Red: can-shaped, with a cylinder on top. Green: conical, with a cone on top.',
              'Inbound, from the sea and in: red to port, green to starboard.',
              'Outbound: the other way round.',
              'This is IALA region A, which Denmark belongs to.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'skillemaerker',
    lesson: 'afmaerkning',
    part: 2,
    show: ['compass', 'minimap'],
    start: { x: -130, z: 455, heading: 240 },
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
        at: { x: -330, z: 583, r: 26 },
        da: { goal: 'Sejl mod vest til indsejlingen til Vestløbet' },
        en: { goal: 'Sail west to the entrance of Vestløbet' },
      },
      {
        at: { x: -488, z: 464, r: 24 },
        da: { goal: 'Sejl ind i løbet. Rød om bagbord, grøn om styrbord' },
        en: { goal: 'Sail into the channel. Red to port, green to starboard' },
        cards: [
          {
            marks: ['preferredPort'],
            look: 'skillemaerke-1',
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
            look: 'skillemaerke-1',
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
            look: 'skillemaerke-2',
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
            marks: ['preferredStarboard'],
            look: 'skillemaerke-3',
            da: { title: 'Nu skal du ind i sideløbet', text: [
              'Forude ligger endnu et skillemærke: rødt med grønt bælte. Hovedløbet ligger altså om styrbord. Men denne gang skal du ad sideløbet.',
              'I sideløbet er det omvendt: her er det bæltets farve, der gælder. For dig er mærket nu som en grøn bøje.',
            ] },
            en: { title: 'Now take the side channel', text: [
              'Ahead is one more of these marks: red with a green band. So the main channel is to starboard. But this time you are taking the side channel.',
              'In the side channel it is the other way round: here the colour of the band counts. To you the mark is now like a green buoy.',
            ] },
          },
          {
            marks: ['preferredStarboard'],
            answer: 1,
            da: { title: 'Prøv selv', text: ['Du er indgående og vil ind i sideløbet. Hvilken side skal du have mærket på?'],
              options: ['Bagbord (venstre)', 'Styrbord (højre)'],
              why: ['Nej. Med mærket om bagbord kommer du ind i hovedløbet. Prøv igen.', 'Rigtigt. Bæltet er grønt, så i sideløbet har du mærket om styrbord.'] },
            en: { title: 'Try it', text: ['You are inbound and want to enter the side channel. Which side should the mark be on?'],
              options: ['Port (left)', 'Starboard (right)'],
              why: ['No. With the mark to port you enter the main channel. Try again.', 'Correct. The band is green, so in the side channel you have the mark to starboard.'] },
          },
        ],
      },
      {
        at: { x: -610, z: -287, r: 26 },
        wrong: {
          at: { x: -428, z: -253, r: 38 },
          da: 'Du er i hovedløbet. Denne gang skal du ad sideløbet. Vend om, og hold skillemærket om styrbord.',
          en: 'You are in the main channel. This time you are taking the side channel. Turn back and keep the mark to starboard.',
        },
        da: { goal: 'Sejl ind i sideløbet. Hold skillemærket om styrbord' },
        en: { goal: 'Enter the side channel. Keep the mark with the band to starboard' },
        cards: [
          {
            marks: ['preferredPort'],
            answer: 1,
            da: { title: 'Den sidste', text: ['Du er indgående og ser dette mærke forude. Du vil følge hovedløbet. Hvilken side skal du have mærket på?'],
              options: ['Bagbord (venstre)', 'Styrbord (højre)'],
              why: ['Nej. Så kommer du ind i sideløbet. Se på grundfarven, og prøv igen.', 'Rigtigt. Grundfarven er grøn, så i hovedløbet er mærket om styrbord.'] },
            en: { title: 'The last one', text: ['You are inbound and see this mark ahead. You want to follow the main channel. Which side should the mark be on?'],
              options: ['Port (left)', 'Starboard (right)'],
              why: ['No. That takes you into the side channel. Look at the main colour and try again.', 'Correct. The main colour is green, so in the main channel the mark is to starboard.'] },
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
  {
    id: 'kardinalmaerker',
    lesson: 'afmaerkning',
    part: 3,
    show: ['compass', 'minimap'],
    start: { x: -740, z: -345, heading: 270 },
    da: { title: 'Kardinalmærker', text: 'Nord, øst, syd og vest: på hvilken side er der sikkert vand?' },
    en: { title: 'Cardinal marks', text: 'North, east, south and west: on which side is the safe water?' },
    steps: [
      {
        cards: [
          {
            da: { title: 'En grund i åbent vand', text: [
              'Rød og grøn viser siderne af et løb. Men en grund kan også ligge ude i åbent vand, hvor der ikke er noget løb.',
              'Der bruger man kardinalmærker. De er sorte og gule og viser, på hvilken side af mærket der er sikkert vand.',
              'Mod vest, ude i det åbne vand, ligger fire grunde. Hver har sit kardinalmærke, og dem møder du nu ét ad gangen.',
            ] },
            en: { title: 'A shoal in open water', text: [
              'Red and green show the sides of a channel. But a shoal can also lie in open water, where there is no channel.',
              'There cardinal marks are used. They are black and yellow and show on which side of the mark the water is safe.',
              'To the west, out in open water, lie four shoals. Each has its cardinal mark, and you now meet them one at a time.',
            ] },
          },
        ],
      },
      {
        at: { x: -825, z: -318, r: 24 },
        da: { goal: 'Sejl mod vest, ud i det åbne vand. Hold øje med kompasset' },
        en: { goal: 'Sail west into open water. Keep an eye on the compass' },
        cards: [
          {
            da: { title: 'Du skal bruge kompasset', text: [
              'Kardinalmærkerne har navn efter verdenshjørnerne: nord, øst, syd og vest.',
              'De siger altså ikke bagbord eller styrbord. Du skal vide, hvor nord er, og det viser kompasset.',
            ] },
            en: { title: 'You need the compass', text: [
              'The cardinal marks are named after the points of the compass: north, east, south and west.',
              'So they do not say port or starboard. You must know where north is, and the compass shows you.',
            ] },
          },
          {
            answer: 1,
            da: { title: 'Prøv selv', text: ['Du sejler mod vest. På hvilken side af båden har du nord?'],
              options: ['Bagbord (venstre)', 'Styrbord (højre)'],
              why: ['Nej. Det passer, når du sejler mod øst. Nu sejler du den modsatte vej. Prøv igen.', 'Rigtigt. Når du sejler mod vest, er nord om styrbord og syd om bagbord.'] },
            en: { title: 'Try it', text: ['You are sailing west. On which side of the boat is north?'],
              options: ['Port (left)', 'Starboard (right)'],
              why: ['No. That is true when you sail east. Now you are going the opposite way. Try again.', 'Correct. When you sail west, north is to starboard and south is to port.'] },
          },
        ],
      },
      {
        at: { x: -915, z: -302, r: 22 },
        da: { goal: 'Sejl videre mod vest, hen mod det første kardinalmærke' },
        en: { goal: 'Sail on west towards the first cardinal mark' },
        cards: [
          {
            marks: ['south'],
            look: 'sydgrund-S',
            da: { title: 'Sydkardinalen', text: [
              'Lige forude ligger en sydkardinal. Den er gul øverst og sort nederst, og på toppen sidder to sorte kegler, der begge peger ned.',
              'Mærket har navn efter den side, hvor der er sikkert vand. Ved en sydkardinal er det sikkert syd for mærket. Faren ligger nord for det.',
            ] },
            en: { title: 'The south mark', text: [
              'Straight ahead is a south cardinal mark. It is yellow at the top and black at the bottom, with two black cones on top, both pointing down.',
              'The mark is named after the side where the water is safe. At a south mark it is safe south of the mark. The danger lies to the north of it.',
            ] },
          },
          {
            marks: ['south'],
            answer: 0,
            da: { title: 'Prøv selv', text: ['Du sejler mod vest og har sydkardinalen forude. Hvor skal du sejle?'],
              options: ['Til venstre for mærket', 'Til højre for mærket'],
              why: ['Rigtigt. Når du sejler mod vest, er syd til venstre, og der er der sikkert vand.', 'Nej. Når du sejler mod vest, er nord til højre, og der ligger grunden. Prøv igen.'] },
            en: { title: 'Try it', text: ['You are sailing west with the south mark ahead. Where do you sail?'],
              options: ['To the left of the mark', 'To the right of the mark'],
              why: ['Correct. When you sail west, south is to the left, and there the water is safe.', 'No. When you sail west, north is to the right, and there lies the shoal. Try again.'] },
          },
        ],
      },
      {
        at: { x: -1140, z: -222, r: 22 },
        look: 'sydgrund-S',
        wrong: overShoal(-1010, -365),
        da: { goal: 'Sejl forbi sydkardinalen på den sikre side, og videre mod vest' },
        en: { goal: 'Pass the south mark on the safe side and sail on west' },
        cards: [
          {
            marks: ['east'],
            look: 'oestgrund-E',
            da: { title: 'Østkardinalen', text: [
              'Næste mærke ligger forude. Det er en østkardinal. Den er sort, gul og sort. Den øverste kegle peger op, og den nederste peger ned.',
              'Her er der sikkert vand øst for mærket.',
            ] },
            en: { title: 'The east mark', text: [
              'The next mark is ahead. It is an east mark. It is black, yellow and black. The upper cone points up and the lower one points down.',
              'Here the water is safe to the east of the mark.',
            ] },
          },
          {
            marks: ['east'],
            answer: 1,
            da: { title: 'Prøv selv', text: ['Du skal dreje mod syd og gå øst om mærket. Hvilken side får du det på?'],
              options: ['Bagbord (venstre)', 'Styrbord (højre)'],
              why: ['Nej. Så ville du være vest for mærket, inde over grunden. Prøv igen.', 'Rigtigt. Du sejler mod syd på østsiden, så mærket er vest for dig, om styrbord.'] },
            en: { title: 'Try it', text: ['You are going to turn south and pass east of the mark. Which side will it be on?'],
              options: ['Port (left)', 'Starboard (right)'],
              why: ['No. Then you would be west of the mark, over the shoal. Try again.', 'Correct. You sail south on the east side, so the mark is to the west of you, to starboard.'] },
          },
        ],
      },
      {
        at: { x: -1195, z: -75, r: 22 },
        look: 'oestgrund-E',
        wrong: overShoal(-1295, -180),
        da: { goal: 'Drej mod syd, forbi østkardinalen på den sikre side' },
        en: { goal: 'Turn south, past the east mark on the safe side' },
        cards: [
          {
            marks: ['west'],
            look: 'vestgrund-W',
            da: { title: 'Vestkardinalen', text: [
              'Forude ligger en vestkardinal. Den er gul, sort og gul, og keglernes spidser peger mod hinanden.',
              'Her er der sikkert vand vest for mærket.',
            ] },
            en: { title: 'The west mark', text: [
              'Ahead is a west mark. It is yellow, black and yellow, and the points of the cones meet.',
              'Here the water is safe to the west of the mark.',
            ] },
          },
          {
            marks: ['west'],
            answer: 1,
            da: { title: 'Prøv selv', text: ['Du har vestkardinalen forude og skal videre mod syd. Hvor skal du sejle?'],
              options: ['Til venstre for mærket', 'Til højre for mærket'],
              why: ['Nej. Så er du øst for mærket, inde over grunden. Prøv igen.', 'Rigtigt. Når du sejler mod syd, er vest til højre, og der er der sikkert vand.'] },
            en: { title: 'Try it', text: ['You have the west mark ahead and are going on south. Where do you sail?'],
              options: ['To the left of the mark', 'To the right of the mark'],
              why: ['No. Then you are east of the mark, over the shoal. Try again.', 'Correct. When you sail south, west is to the right, and there the water is safe.'] },
          },
        ],
      },
      {
        at: { x: -1230, z: 105, r: 20 },
        look: 'vestgrund-W',
        wrong: overShoal(-1090, 33),
        da: { goal: 'Fortsæt mod syd, forbi vestkardinalen på den sikre side' },
        en: { goal: 'Carry on south, past the west mark on the safe side' },
        cards: [
          {
            marks: ['north'],
            look: 'nordgrund-N',
            da: { title: 'Nordkardinalen', text: [
              'Det sidste mærke ligger forude. Det er en nordkardinal. Den er sort øverst og gul nederst, og begge kegler peger op.',
              'Sammenlign med sydkardinalen: farverne og keglerne er byttet om.',
            ] },
            en: { title: 'The north mark', text: [
              'The last mark is ahead. It is a north mark. It is black at the top and yellow at the bottom, and both cones point up.',
              'Compare it with the south mark: the colours and the cones are the other way round.',
            ] },
          },
          {
            marks: ['north'],
            answer: 1,
            da: { title: 'Prøv selv', text: ['Du sejler mod syd og har nordkardinalen forude. Må du fortsætte lige mod syd?'],
              options: ['Ja, der er dybt nok', 'Nej, faren ligger syd for mærket'],
              why: ['Nej. Så sejler du ind over grunden. Der er kun sikkert nord for mærket. Prøv igen.', 'Rigtigt. Bliv nord for mærket, og drej af i god tid.'] },
            en: { title: 'Try it', text: ['You are sailing south with the north mark ahead. May you carry on straight south?'],
              options: ['Yes, it is deep enough', 'No, the danger lies south of the mark'],
              why: ['No. That takes you over the shoal. It is only safe to the north of the mark. Try again.', 'Correct. Stay north of the mark and turn away in good time.'] },
          },
        ],
      },
      {
        at: { x: -1142, z: 198, r: 20 },
        wrong: overShoal(-1251, 260),
        da: { goal: 'Drej mod øst, nord om nordkardinalen og vest om den næste vestkardinal' },
        en: { goal: 'Turn east, north of the north mark and west of the next west mark' },
      },
      {
        at: { x: -1090, z: 300, r: 22 },
        wrong: overShoal(-1200, 300),
        da: { goal: 'Sejl ud mellem grundene, forbi østkardinalen på den sikre side' },
        en: { goal: 'Sail out between the shoals, past the east mark on the safe side' },
        cards: [
          {
            marks: ['north', 'east', 'south', 'west'],
            da: { title: 'Sådan husker du dem', text: [
              'Nu har du været forbi alle fire slags.',
              'Keglernes spidser peger mod det sorte på mærket.',
              'Begge op: sort øverst. Begge ned: sort nederst. Op og ned: sort øverst og nederst. Mod hinanden: sort på midten.',
            ], captions: ['Nord', 'Øst', 'Syd', 'Vest'] },
            en: { title: 'How to remember them', text: [
              'Now you have passed all four kinds.',
              'The points of the cones show where the black is on the mark.',
              'Both up: black at the top. Both down: black at the bottom. Up and down: black at the top and bottom. Towards each other: black in the middle.',
            ], captions: ['North', 'East', 'South', 'West'] },
          },
          {
            marks: ['west'],
            answer: 3,
            da: { title: 'Hvilket mærke er det?', text: ['Se på keglerne og farverne.'],
              options: ['Nordkardinal', 'Østkardinal', 'Sydkardinal', 'Vestkardinal'],
              why: ['Nej. På en nordkardinal peger begge kegler op. Prøv igen.', 'Nej. På en østkardinal peger keglerne væk fra hinanden. Prøv igen.', 'Nej. På en sydkardinal peger begge kegler ned. Prøv igen.', 'Rigtigt. Spidserne peger mod hinanden, og det sorte er på midten.'] },
            en: { title: 'Which mark is this?', text: ['Look at the cones and the colours.'],
              options: ['North mark', 'East mark', 'South mark', 'West mark'],
              why: ['No. On a north mark both cones point up. Try again.', 'No. On an east mark the cones point away from each other. Try again.', 'No. On a south mark both cones point down. Try again.', 'Correct. The points meet, and the black is in the middle.'] },
          },
          {
            marks: ['east'],
            answer: 1,
            da: { title: 'Den sidste', text: ['Du ser dette mærke forude. Hvor er der sikkert vand?'],
              options: ['Nord for mærket', 'Øst for mærket', 'Syd for mærket', 'Vest for mærket'],
              why: ['Nej. Det gælder en nordkardinal, hvor begge kegler peger op. Prøv igen.', 'Rigtigt. Keglerne peger væk fra hinanden, og det sorte er øverst og nederst. Det er en østkardinal.', 'Nej. Det gælder en sydkardinal, hvor begge kegler peger ned. Prøv igen.', 'Nej. Det gælder en vestkardinal, hvor spidserne peger mod hinanden. Prøv igen.'] },
            en: { title: 'The last one', text: ['You see this mark ahead. Where is the safe water?'],
              options: ['North of the mark', 'East of the mark', 'South of the mark', 'West of the mark'],
              why: ['No. That is a north mark, where both cones point up. Try again.', 'Correct. The cones point away from each other, and the black is at the top and bottom. It is an east mark.', 'No. That is a south mark, where both cones point down. Try again.', 'No. That is a west mark, where the points meet. Try again.'] },
          },
          {
            marks: ['north', 'east', 'south', 'west'],
            da: { title: 'Det har du lært', text: [
              'Kardinalmærker er sorte og gule med to sorte kegler på toppen.',
              'Mærket har navn efter den side, hvor der er sikkert vand. Brug kompasset til at finde siden.',
              'Keglernes spidser peger mod det sorte.',
            ], captions: ['Nord', 'Øst', 'Syd', 'Vest'] },
            en: { title: 'What you have learned', text: [
              'Cardinal marks are black and yellow with two black cones on top.',
              'The mark is named after the side where the water is safe. Use the compass to find that side.',
              'The points of the cones show where the black is.',
            ], captions: ['North', 'East', 'South', 'West'] },
          },
        ],
      },
    ],
  },
  {
    id: 'andre-maerker',
    lesson: 'afmaerkning',
    part: 4,
    show: ['compass', 'minimap'],
    start: { x: -1080, z: 375, heading: 178 },
    da: { title: 'Fire andre mærker', text: 'Midtfarvand, isoleret fare, specialmærke og vragmærke' },
    en: { title: 'Four other marks', text: 'Safe water, isolated danger, special mark and wreck buoy' },
    steps: [
      {
        cards: [
          {
            da: { title: 'Fire mærker mere', text: [
              'Nu kender du mærkerne ved løb og grunde. Der er fire mere, og dem møder du ét ad gangen på en tur mod syd og øst.',
              'Det første ligger mod syd.',
            ] },
            en: { title: 'Four more marks', text: [
              'Now you know the marks at channels and shoals. There are four more, and you meet them one at a time on a trip to the south and east.',
              'The first one lies to the south.',
            ] },
          },
        ],
      },
      {
        at: { x: -1080, z: 440, r: 22 },
        da: { goal: 'Sejl mod syd til den rød-hvide bøje' },
        en: { goal: 'Sail south to the red and white buoy' },
        cards: [
          {
            marks: ['safewater'],
            look: 'rute-1',
            da: { title: 'Midtfarvandsmærket', text: [
              'Bøjen har røde og hvide lodrette striber og en rød kugle på toppen. Det er et midtfarvandsmærke. Der er sejlbart vand hele vejen rundt om det.',
              'Her ligger det midt i en anbefalet rute, som striberne midt på en landevej. Så holder du det om bagbord, uanset hvilken vej du sejler.',
            ] },
            en: { title: 'The safe water mark', text: [
              'The buoy has red and white vertical stripes and a red ball on top. It is a safe water mark. There is navigable water all round it.',
              'Here it lies in the middle of a recommended route, like the line in the middle of a road. Then you keep it to port, whichever way you are going.',
            ] },
          },
          {
            marks: ['safewater'],
            da: { title: 'Ude foran et løb', text: [
              'Mærket kan også ligge i søen ud for et løb eller en havn. Så viser det, hvor du skal sejle hen for at komme ind.',
              'Det kaldes en anduvningsbøje, og den må du passere på alle sider.',
            ] },
            en: { title: 'Off a channel', text: [
              'The mark can also lie at sea, off a channel or a harbour. Then it shows where to go to find the way in.',
              'It is called an approach buoy, and you may pass it on any side.',
            ] },
          },
          {
            marks: ['safewater'],
            answer: 0,
            da: { title: 'Prøv selv', text: ['Du følger en rute, hvor disse bøjer ligger på midten. Du er på vej ud. Hvilken side holder du dem på?'],
              options: ['Bagbord (venstre)', 'Styrbord (højre)'],
              why: ['Rigtigt. Om bagbord både ind og ud, så holder alle til højre i ruten.', 'Nej. Det er ikke som med rød og grøn: her er det samme side begge veje. Prøv igen.'] },
            en: { title: 'Try it', text: ['You follow a route with these buoys in the middle. You are on your way out. Which side do you keep them on?'],
              options: ['Port (left)', 'Starboard (right)'],
              why: ['Correct. To port both in and out, so everybody keeps to the right in the route.', 'No. It is not as with red and green: here it is the same side both ways. Try again.'] },
          },
        ],
      },
      {
        at: { x: -1095, z: 630, r: 26 },
        wrong: {
          at: { x: -1018, z: 520, r: 30 },
          da: 'Du er på den forkerte side af midterlinjen. I en rute holder du midtfarvandsmærket om bagbord.',
          en: 'You are on the wrong side of the middle line. In a route you keep the safe water mark to port.',
        },
        da: { goal: 'Følg ruten mod syd. Hold bøjen om bagbord' },
        en: { goal: 'Follow the route south. Keep the buoy to port' },
      },
      {
        at: { x: -1095, z: 890, r: 26 },
        wrong: {
          at: { x: -1028, z: 790, r: 30 },
          da: 'Du er på den forkerte side af midterlinjen. I en rute holder du midtfarvandsmærket om bagbord.',
          en: 'You are on the wrong side of the middle line. In a route you keep the safe water mark to port.',
        },
        da: { goal: 'Fortsæt mod syd. Hold også den næste bøje om bagbord' },
        en: { goal: 'Carry on south. Keep the next buoy to port as well' },
      },
      {
        at: { x: -1080, z: 990, r: 24 },
        da: { goal: 'Sejl mod sydøst til det sort-røde mærke' },
        en: { goal: 'Sail south-east to the black and red mark' },
        cards: [
          {
            marks: ['isolated'],
            look: 'stenen-isolated',
            da: { title: 'Isoleret fare', text: [
              'Forude står et sort mærke med et rødt bånd og to sorte kugler på toppen. Det betyder isoleret fare.',
              'Mærket står på eller ved selve faren, her en enkelt sten. Der er sejlbart vand hele vejen rundt, så du kan passere på alle sider.',
              'Men hold god afstand, gerne mindst 50 m. Du ved ikke, hvor langt stenen går ud under vandet.',
            ] },
            en: { title: 'Isolated danger', text: [
              'Ahead is a black mark with a red band and two black balls on top. It means isolated danger.',
              'The mark stands on or near the danger itself, here a single rock. There is navigable water all round, so you can pass on any side.',
              'But keep well clear, preferably at least 50 m. You do not know how far out the rock reaches under water.',
            ] },
          },
          {
            marks: ['isolated'],
            answer: 1,
            da: { title: 'Prøv selv', text: ['Hvordan sejler du forbi dette mærke?'],
              options: ['Kun nord om', 'På den side, jeg vil, med god afstand', 'Tæt forbi mærket, hvor vandet er dybest'],
              why: ['Nej. Det er ikke et kardinalmærke. Der er sejlbart vand på alle sider. Prøv igen.', 'Rigtigt. Alle sider er mulige, men hold god afstand til faren.', 'Nej. Mærket står på eller ved faren, så lige dér skal du ikke være. Prøv igen.'] },
            en: { title: 'Try it', text: ['How do you pass this mark?'],
              options: ['Only to the north', 'On the side I like, well clear of it', 'Close to the mark, where it is deepest'],
              why: ['No. It is not a cardinal mark. There is navigable water on all sides. Try again.', 'Correct. Any side will do, but keep well clear of the danger.', 'No. The mark stands on or near the danger, so that is the place to avoid. Try again.'] },
          },
        ],
      },
      {
        at: { x: -780, z: 1095, r: 28 },
        da: { goal: 'Sejl forbi stenen på den side, du vil. Hold 50 m afstand' },
        en: { goal: 'Pass the rock on the side you like. Keep 50 m away' },
        cards: [
          {
            marks: ['special'],
            look: 'omraade-1',
            da: { title: 'Specialmærket', text: [
              'Forude ligger fire gule bøjer. Gul betyder specialmærke. Det kan have et gult kryds på toppen.',
              'Det viser, at der er noget særligt: fx et skydeområde, en kapsejladsbane, et havbrug eller en rørledning.',
              'Betydningen kan stå i søkortet, men det er ikke sikkert. Den kan også stå i Efterretninger for Søfarende (EfS).',
              'Her ligger bøjerne i hjørnerne af et område, hvor det er forbudt at sejle.',
            ] },
            en: { title: 'The special mark', text: [
              'Ahead are four yellow buoys. Yellow means special mark. It may have a yellow cross on top.',
              'It shows that there is something special: a firing range, a racing course, a fish farm or a pipeline, for example.',
              'The chart may tell you what it is, but not always. It can also be in the Notices to Mariners (EfS in Denmark).',
              'Here the buoys stand at the corners of an area where sailing is prohibited.',
            ] },
          },
          {
            marks: ['special'],
            answer: 2,
            da: { title: 'Prøv selv', text: ['Du møder en gul bøje og ved ikke, hvorfor den ligger der. Hvad gør du?'],
              options: ['Holder den om bagbord', 'Regner med, at vandet er lavt', 'Holder afstand og undersøger, hvad den betyder'],
              why: ['Nej. Farven gul siger ikke noget om bagbord og styrbord. Prøv igen.', 'Nej. En grund har andre mærker, fx kardinalmærker. Prøv igen.', 'Rigtigt. Gul siger kun, at der er noget særligt. Se i søkortet, og står det ikke dér, så i EfS.'] },
            en: { title: 'Try it', text: ['You meet a yellow buoy and do not know why it is there. What do you do?'],
              options: ['Keep it to port', 'Assume the water is shallow', 'Keep clear and find out what it means'],
              why: ['No. The colour yellow says nothing about port and starboard. Try again.', 'No. A shoal has other marks, such as cardinal marks. Try again.', 'Correct. Yellow only says that there is something special. Look at the chart, and if it is not there, in the Notices to Mariners.'] },
          },
        ],
      },
      {
        at: { x: -245, z: 1185, r: 28 },
        wrong: {
          at: { x: -620, z: 1150, r: 48 },
          da: 'Du er inde i det forbudte område mellem de gule bøjer. Sejl ud igen, og gå uden om.',
          en: 'You are inside the prohibited area between the yellow buoys. Sail out again and go round it.',
        },
        da: { goal: 'Sejl uden om de gule bøjer og videre mod øst' },
        en: { goal: 'Sail round the yellow buoys and on to the east' },
        cards: [
          {
            marks: ['wreck'],
            look: 'vraget-wreck',
            da: { title: 'Vragmærket', text: [
              'Den sidste bøje har gule og blå lodrette striber, og den kan have et gult kors på toppen. Det er et vragmærke.',
              'Det lægges ud ved et nyt vrag, som måske ikke er kommet i søkortet endnu. Senere bliver det som regel erstattet af almindelige mærker, eller vraget bliver fjernet.',
              'Hold god afstand. Bøjen ligger ved siden af vraget, så hold øje med, hvad der ellers stikker op.',
            ] },
            en: { title: 'The wreck buoy', text: [
              'The last buoy has yellow and blue vertical stripes, and it may have a yellow cross on top. It is an emergency wreck marking buoy.',
              'It is laid at a new wreck that may not be on the chart yet. Later it is usually replaced by ordinary marks, or the wreck is removed.',
              'Keep well clear. The buoy lies beside the wreck, so look out for anything else above the water.',
            ] },
          },
          {
            marks: ['wreck'],
            answer: 1,
            da: { title: 'Prøv selv', text: ['Hvad betyder gule og blå striber?'],
              options: ['Midten af en rute', 'Et nyt vrag', 'Et område til kapsejlads'],
              why: ['Nej. Midten af en rute har røde og hvide striber. Prøv igen.', 'Rigtigt. Hold god afstand til bøjen og vraget.', 'Nej. Det har helt gule bøjer. Prøv igen.'] },
            en: { title: 'Try it', text: ['What do yellow and blue stripes mean?'],
              options: ['The middle of a route', 'A new wreck', 'An area for racing'],
              why: ['No. The middle of a route has red and white stripes. Try again.', 'Correct. Keep well clear of the buoy and the wreck.', 'No. That has buoys that are all yellow. Try again.'] },
          },
        ],
      },
      {
        at: { x: 60, z: 1150, r: 28 },
        da: { goal: 'Sejl uden om vraget med god afstand' },
        en: { goal: 'Sail round the wreck, well clear of it' },
        cards: [
          {
            marks: ['isolated'],
            answer: 2,
            da: { title: 'Hvilket mærke er det?', text: ['Se på farverne og toppen.'],
              options: ['Midtfarvand', 'Kardinalmærke', 'Isoleret fare', 'Specialmærke'],
              why: ['Nej. Det er rødt og hvidt med én rød kugle. Prøv igen.', 'Nej. Kardinalmærker er sorte og gule med to kegler. Prøv igen.', 'Rigtigt. Sort med rødt bånd og to sorte kugler.', 'Nej. Specialmærker er helt gule. Prøv igen.'] },
            en: { title: 'Which mark is this?', text: ['Look at the colours and the top.'],
              options: ['Safe water', 'Cardinal mark', 'Isolated danger', 'Special mark'],
              why: ['No. That is red and white with one red ball. Try again.', 'No. Cardinal marks are black and yellow with two cones. Try again.', 'Correct. Black with a red band and two black balls.', 'No. Special marks are all yellow. Try again.'] },
          },
          {
            marks: ['safewater'],
            answer: 0,
            da: { title: 'Den sidste', text: ['Du kommer fra søen og ser denne bøje ud for et løb. Hvad fortæller den?'],
              options: ['Der er sejlbart vand hele vejen rundt', 'Der ligger en sten under den', 'Den skal holdes om styrbord'],
              why: ['Rigtigt. Det er en anduvningsbøje, og herfra kan du sejle ind mod løbet.', 'Nej. En sten har et sort-rødt mærke med to sorte kugler. Prøv igen.', 'Nej. Ud for et løb må du passere den på alle sider. Midt i en rute holdes den om bagbord. Prøv igen.'] },
            en: { title: 'The last one', text: ['You come from the sea and see this buoy off a channel. What does it tell you?'],
              options: ['There is navigable water all round it', 'There is a rock under it', 'It must be kept to starboard'],
              why: ['Correct. It is an approach buoy, and from here you can sail in towards the channel.', 'No. A rock has a black and red mark with two black balls. Try again.', 'No. Off a channel you may pass it on any side. In the middle of a route it is kept to port. Try again.'] },
          },
          {
            marks: ['safewater', 'isolated', 'special', 'wreck'],
            da: { title: 'Det har du lært', text: [
              'Midtfarvand: sejlbart vand hele vejen rundt. I en rute holdes det om bagbord.',
              'Isoleret fare: faren er ved mærket. Du kan passere på alle sider med god afstand.',
              'Specialmærke: noget særligt. Se i søkortet eller EfS, hvad det er.',
              'Vragmærke: et nyt vrag. Hold god afstand.',
            ], captions: ['Midtfarvand', 'Isoleret fare', 'Special', 'Vrag'] },
            en: { title: 'What you have learned', text: [
              'Safe water: navigable water all round. In a route it is kept to port.',
              'Isolated danger: the danger is at the mark. Pass on any side, well clear.',
              'Special mark: something special. Look in the chart or the Notices to Mariners.',
              'Wreck buoy: a new wreck. Keep well clear.',
            ], captions: ['Safe water', 'Isolated', 'Special', 'Wreck'] },
          },
        ],
      },
    ],
  },
  {
    id: 'baaker',
    lesson: 'afmaerkning',
    part: 5,
    show: ['compass', 'minimap'],
    start: { x: 95, z: 1135, heading: 50 },
    da: { title: 'Båker', text: 'Mærker på land, der viser en linje' },
    en: { title: 'Beacons', text: 'Marks on land that show a line' },
    steps: [
      {
        cards: [
          {
            marks: ['leadingPair'],
            da: { title: 'Mærker på land', text: [
              'Båker er faste mærker, som regel på land. De står ofte to og to: en forbåke nærmest vandet og en højere bagbåke længere inde.',
              'Her er det sejladsbåker, som viser vej gennem et smalt løb. Forbåken er en trekant med spidsen op, og bagbåken er en trekant med spidsen ned.',
            ] },
            en: { title: 'Marks on land', text: [
              'Beacons are fixed marks, usually on land. They often stand in pairs: a front beacon nearest the water and a higher rear beacon further in.',
              'These are leading beacons, which show the way through a narrow channel. The front one is a triangle pointing up, and the rear one is a triangle pointing down.',
            ] },
          },
          {
            marks: ['leadingPair'],
            da: { title: 'Båkelinjen', text: [
              'Når de to båker står lige over hinanden, står de overet. Så er du på båkelinjen.',
              'Mod øst ligger Båkeløbet. Der er ingen bøjer, så du skal bruge båkerne til at holde dig i det dybe vand.',
            ] },
            en: { title: 'The leading line', text: [
              'When the two beacons stand right above each other, they are in line. Then you are on the leading line.',
              'To the east is the channel Båkeløbet. It has no buoys, so you must use the beacons to stay in the deep water.',
            ] },
          },
        ],
      },
      {
        at: { x: 177, z: 1053, r: 22 },
        da: { goal: 'Sejl mod øst, til du kan se båkerne på kysten' },
        en: { goal: 'Sail east until you can see the beacons on the coast' },
        cards: [
          {
            marks: ['leadingFrontRight'],
            look: 'baakeloebet-1-front',
            da: { title: 'Ikke på linjen endnu', text: [
              'Se ind mod kysten. Forbåken står til højre for bagbåken. Det betyder, at du er til venstre for båkelinjen.',
              'Reglen er: drej hen mod forbåken, den nederste. Står den til højre, drejer du til styrbord. Står den til venstre, drejer du til bagbord.',
            ] },
            en: { title: 'Not on the line yet', text: [
              'Look towards the coast. The front beacon is to the right of the rear one. This means that you are to the left of the leading line.',
              'The rule is: turn towards the front beacon, the lower one. If it is to the right, turn to starboard. If it is to the left, turn to port.',
            ] },
          },
          {
            marks: ['leadingFrontLeft'],
            answer: 0,
            da: { title: 'Prøv selv', text: [
              'Hvis du ser båkerne sådan her, hvilken vej skal du så dreje?',
            ],
              options: ['Bagbord (venstre)', 'Styrbord (højre)'],
              why: ['Rigtigt. Forbåken står til venstre, så du drejer til bagbord.', 'Nej. Så kommer du længere væk fra linjen. Drej hen mod forbåken, den nederste. Prøv igen.'] },
            en: { title: 'Try it', text: [
              'If you see the beacons like this, which way do you turn?',
            ],
              options: ['Port (left)', 'Starboard (right)'],
              why: ['Correct. The front beacon is to the left, so you turn to port.', 'No. That takes you further away from the line. Turn towards the front beacon, the lower one. Try again.'] },
          },
        ],
      },
      {
        at: { x: 262, z: 1089, r: 60, inLine: 'baakeloebet-1' },
        look: 'baakeloebet-1-front',
        da: { goal: 'Drej til styrbord, og sejl, til båkerne står overet' },
        en: { goal: 'Turn to starboard and sail until the beacons are in line' },
        cards: [
          {
            marks: ['leadingPair'],
            look: 'baakeloebet-1-front',
            da: { title: 'Overet', text: [
              'Nu står de to båker over hinanden, og du er på båkelinjen. Drej, til stævnen peger lige mod dem. En stor pil viser vejen.',
              'Hold dem så overet hele vejen ind gennem løbet. Der er ingen grøn søjle nu, så du skal styre efter båkerne.',
            ] },
            en: { title: 'In line', text: [
              'Now the two beacons are right above each other, and you are on the leading line. Turn until the bow points straight at them. A big arrow shows the way.',
              'Then keep them in line all the way in through the channel. There is no green column now, so steer by the beacons.',
            ] },
          },
        ],
      },
      {
        at: { x: 475, z: 983, r: 24, hidden: true },
        line: 'baakeloebet-1',
        da: { goal: 'Hold båkerne overet gennem løbet' },
        en: { goal: 'Keep the beacons in line through the channel' },
        cards: [
          {
            marks: ['leadingFrontRight'],
            look: 'baakeloebet-2-front',
            da: { title: 'Et nyt par båker', text: [
              'Lidt længere fremme knækker løbet mod nord. Derfor står der et nyt par båker på kysten, til venstre for de første.',
              'Lige nu står den nye forbåke til højre for bagbåken. Du er altså ikke nået hen til den nye linje endnu.',
              'Sejl ligeud, og hold øje med det nye par. De nærmer sig hinanden. Drej først, når de står overet.',
            ] },
            en: { title: 'A new pair of beacons', text: [
              'A little further on the channel bends to the north. So there is a new pair of beacons on the coast, to the left of the first ones.',
              'Right now the new front beacon is to the right of the rear one. So you have not reached the new line yet.',
              'Sail straight on and watch the new pair. They are closing up. Do not turn until they are in line.',
            ] },
          },
        ],
      },
      {
        at: { x: 520, z: 960, r: 60, hidden: true, inLine: 'baakeloebet-2' },
        look: 'baakeloebet-2-front',
        da: { goal: 'Sejl ligeud, til det nye par står overet' },
        en: { goal: 'Sail straight on until the new pair is in line' },
        cards: [
          {
            marks: ['leadingPair'],
            look: 'baakeloebet-2-front',
            da: { title: 'Drej nu', text: [
              'Det nye par står overet, så du er på den nye båkelinje.',
              'Drej til bagbord, til stævnen peger lige mod dem, og følg så den linje.',
            ] },
            en: { title: 'Turn now', text: [
              'The new pair is in line, so you are on the new leading line.',
              'Turn to port until the bow points straight at them, and then follow that line.',
            ] },
          },
          {
            marks: ['leadingFrontLeft'],
            answer: 0,
            da: { title: 'Prøv selv', text: [
              'Hvis du drejer lidt for sent, kommer du forbi linjen. Du sejler nu mod båkerne og ser dem sådan her. Hvad gør du?',
            ],
              options: ['Drejer til bagbord (venstre)', 'Drejer til styrbord (højre)'],
              why: ['Rigtigt. Forbåken står til venstre, så du drejer til bagbord, til de er overet igen.', 'Nej. Så kommer du længere væk fra linjen. Prøv igen.'] },
            en: { title: 'Try it', text: [
              'If you turn a little too late, you pass the line. You are now sailing towards the beacons and see them like this. What do you do?',
            ],
              options: ['Turn to port (left)', 'Turn to starboard (right)'],
              why: ['Correct. The front beacon is to the left, so you turn to port until they are in line again.', 'No. That takes you further away from the line. Try again.'] },
          },
        ],
      },
      {
        at: { x: 630, z: 650, r: 30, hidden: true },
        line: 'baakeloebet-2',
        da: { goal: 'Drej til bagbord mod det nye par, og hold dem overet' },
        en: { goal: 'Turn to port towards the new pair and keep them in line' },
        cards: [
          {
            da: { title: 'Flot, du er igennem', text: [
              'Du har sejlet gennem et smalt løb uden en eneste bøje.',
              'Læg mærke til, at man ikke må ankre eller fortøje i en båkelinje uden tvingende grund. Andre skal kunne bruge den.',
              'Båker kan også vise andet end et løb. Sejl mod nordvest, så møder du to andre slags.',
            ] },
            en: { title: 'Well done, you are through', text: [
              'You have sailed through a narrow channel without a single buoy.',
              'Note that you must not anchor or moor in a leading line unless you have to. Others must be able to use it.',
              'Beacons can also show other things than a channel. Sail north-west to meet two other kinds.',
            ] },
          },
        ],
      },
      {
        at: { x: 585, z: 320, r: 30 },
        da: { goal: 'Sejl mod nord langs kysten' },
        en: { goal: 'Sail north along the coast' },
      },
      {
        at: { x: 490, z: -70, r: 26 },
        da: { goal: 'Sejl videre mod kysten i nord' },
        en: { goal: 'Sail on towards the coast in the north' },
        cards: [
          {
            marks: ['firingPair'],
            look: 'skydeomraade-1-front',
            da: { title: 'Skydeområde', text: [
              'På kysten forude står to par båker med sorte og gule vandrette striber. De viser grænserne for et militært skydeområde eller forbudsområde.',
              'Hvert par viser én grænse. Området ligger mellem de to båkelinjer.',
              'Sejladsbåker må have mange farver, men aldrig sorte og gule vandrette striber.',
            ] },
            en: { title: 'Firing range', text: [
              'On the coast ahead are two pairs of beacons with black and yellow horizontal stripes. They show the limits of a military firing range or prohibited area.',
              'Each pair shows one limit. The area lies between the two lines.',
              'Leading beacons may have many colours, but never black and yellow horizontal stripes.',
            ] },
          },
          {
            marks: ['firingPair'],
            answer: 1,
            da: { title: 'Prøv selv', text: [
              'Du ser et par sort-gule båker overet. Hvor er du?',
            ],
              options: ['Midt i et løb', 'På grænsen af et skydeområde', 'Oven på et kabel'],
              why: ['Nej. Et løb har sejladsbåker, og de er aldrig sort-gule. Prøv igen.', 'Rigtigt. Hold dig uden for området.', 'Nej. Kabelbåker er røde og hvide. Prøv igen.'] },
            en: { title: 'Try it', text: [
              'You see a pair of black and yellow beacons in line. Where are you?',
            ],
              options: ['In the middle of a channel', 'On the limit of a firing range', 'On top of a cable'],
              why: ['No. A channel has leading beacons, and they are never black and yellow. Try again.', 'Correct. Stay outside the area.', 'No. Cable beacons are red and white. Try again.'] },
          },
        ],
      },
      {
        at: { x: 345, z: -290, r: 22 },
        da: { goal: 'Sejl vest om skydeområdet' },
        en: { goal: 'Sail round the west side of the firing range' },
        cards: [
          {
            marks: ['cablePair'],
            look: 'solkablet-1-front',
            da: { title: 'Kabelbåker', text: [
              'Forude står to røde og hvide båker. Det er kabelbåker, og kablet ligger på bunden på linjen gennem dem og videre ud under vandet.',
              'Forbåken er en rund skive. Bagbåken har en rund skive over en firkant på spidsen.',
            ] },
            en: { title: 'Cable beacons', text: [
              'Ahead are two red and white beacons. They are cable beacons, and the cable lies on the bottom on the line through them and on out under the water.',
              'The front one is a round disc. The rear one has a round disc above a square standing on its corner.',
            ] },
          },
          {
            marks: ['cablePair'],
            answer: 2,
            da: { title: 'Prøv selv', text: [
              'Hvad må du ikke her?',
            ],
              options: ['Sejle hen over kablet', 'Dreje mod kysten', 'Ankre inden for 200 m af kablet'],
              why: ['Nej. Du må gerne sejle over et kabel på bunden. Prøv igen.', 'Nej. Båkerne siger ikke noget om at dreje. Prøv igen.', 'Rigtigt. Ankeret kan ødelægge kablet. Forbuddet gælder 200 m på hver side.'] },
            en: { title: 'Try it', text: [
              'What are you not allowed to do here?',
            ],
              options: ['Sail across the cable', 'Turn towards the coast', 'Anchor within 200 m of the cable'],
              why: ['No. You may sail over a cable on the bottom. Try again.', 'No. The beacons say nothing about turning. Try again.', 'Correct. The anchor can damage the cable. The ban covers 200 m on each side.'] },
          },
        ],
      },
      {
        at: { x: 340, z: 40, r: 28 },
        da: { goal: 'Vend om, og sejl mod syd, væk fra kysten' },
        en: { goal: 'Turn round and sail south, away from the coast' },
        cards: [
          {
            marks: ['pipeline', 'reserve', 'dredging'],
            da: { title: 'Tre andre slags', text: [
              'Rørledning: gule firkanter på spidsen.',
              'Fredningsområde: gule krydser.',
              'Gravelinje: hvide krydser. De viser kanten af et løb, der er gravet ud.',
              'Ved dem er forbåke og bagbåke ens.',
            ], captions: ['Rørledning', 'Fredning', 'Gravelinje'] },
            en: { title: 'Three other kinds', text: [
              'Pipeline: yellow squares standing on a corner.',
              'Protected area: yellow crosses.',
              'Dredging line: white crosses. They show the edge of a dredged channel.',
              'With these, the front and the rear beacon are alike.',
            ], captions: ['Pipeline', 'Protected', 'Dredging'] },
          },
          {
            marks: ['leadingFrontRight'],
            answer: 1,
            da: { title: 'Den sidste', text: [
              'Du sejler ind mod en havn og ser båkerne sådan her. Hvilken vej drejer du?',
            ],
              options: ['Bagbord (venstre)', 'Styrbord (højre)'],
              why: ['Nej. Drej hen mod forbåken, den nederste. Prøv igen.', 'Rigtigt. Forbåken står til højre, så du drejer til styrbord, til de står overet.'] },
            en: { title: 'The last one', text: [
              'You are sailing in towards a harbour and see the beacons like this. Which way do you turn?',
            ],
              options: ['Port (left)', 'Starboard (right)'],
              why: ['No. Turn towards the front beacon, the lower one. Try again.', 'Correct. The front beacon is to the right, so you turn to starboard until they are in line.'] },
          },
          {
            marks: ['leadingPair', 'firingPair', 'cablePair'],
            da: { title: 'Det har du lært', text: [
              'Forbåke og bagbåke overet: du er på båkelinjen.',
              'Er du ved siden af, så drej hen mod forbåken.',
              'Sejladsbåker viser vej. Sort-gule viser et skydeområde. Rød-hvide med skiver viser et kabel, og der må du ikke ankre.',
            ], captions: ['Sejlads', 'Skydeområde', 'Kabel'] },
            en: { title: 'What you have learned', text: [
              'Front and rear beacon in line: you are on the leading line.',
              'If you are beside it, turn towards the front beacon.',
              'Leading beacons show the way. Black and yellow ones show a firing range. Red and white ones with discs show a cable, where you must not anchor.',
            ], captions: ['Leading', 'Firing', 'Cable'] },
          },
        ],
      },
    ],
  },
  {
    id: 'fyrkarakterer',
    lesson: 'fyr',
    part: 1,
    night: true,
    show: ['compass', 'minimap'],
    start: { x: 340, z: 40, heading: 358 },
    da: { title: 'Læs en fyrkarakter', text: 'Farve, rytme og periode: kend et fyr på dets lys' },
    en: { title: 'Read a light', text: 'Colour, rhythm and period: know a light by how it shines' },
    steps: [
      {
        cards: [
          {
            da: { title: 'Det er blevet mørkt', text: [
              'Om natten kan du hverken se fyrtårnene eller bøjernes form. Du ser kun lys.',
              'Hvert fyr lyser på sin egen måde. Det kaldes fyrets karakter, og den står i søkortet.',
              'Er natten for mørk eller for lys på din skærm, så tryk på solen øverst.',
            ] },
            en: { title: 'Night has fallen', text: [
              'At night you can see neither the lighthouses nor the shape of the buoys. You only see lights.',
              'Each light shines in its own way. This is called its characteristic, and it is given on the chart.',
              'If the night is too dark or too light on your screen, press the sun at the top.',
            ] },
          },
          {
            da: { title: 'Se efter tre ting', text: [
              'Farven: hvid, rød, grøn eller gul.',
              'Rytmen: hvordan lys og mørke skifter.',
              'Perioden: hvor mange sekunder der går, før mønstret begynder forfra.',
            ] },
            en: { title: 'Look for three things', text: [
              'The colour: white, red, green or yellow.',
              'The rhythm: how light and darkness alternate.',
              'The period: how many seconds pass before the pattern starts again.',
            ] },
          },
          {
            lights: ['Fl.3s'],
            da: { title: 'Blink', text: [
              'Et blink er et kort lys fulgt af et længere mørke. I søkortet skrives det Fl.',
              'Tegningen er et eksempel. Under den kan du følge med sekund for sekund: her er perioden 3 sekunder.',
            ], captions: ['Eksempel'] },
            en: { title: 'Flashing', text: [
              'A flash is a short light followed by a longer darkness. On the chart it is written Fl.',
              'The picture is an example. Under it you can follow second by second: here the period is 3 seconds.',
            ], captions: ['Example'] },
          },
          {
            da: { title: 'Tæl selv', text: [
              'Begynd, når lyset tænder. Tæl "ettusind og en, ettusind og to ...", til det tænder igen.',
              'Det hvide lys forude er Solhavn Fyr. Det har en anden periode end eksemplet. Sejl mod det, og find ud af hvilken.',
            ] },
            en: { title: 'Count for yourself', text: [
              'Start when the light comes on. Count "one thousand and one, one thousand and two ..." until it comes on again.',
              'The white light ahead is Solhavn lighthouse. Its period is not the same as in the example. Sail towards it and find out what it is.',
            ] },
          },
        ],
      },
      {
        at: { x: 300, z: -140, r: 26 },
        da: { goal: 'Sejl mod fyret forude, og tæl sekunderne' },
        en: { goal: 'Sail towards the light ahead and count the seconds' },
        cards: [
          {
            answer: 1,
            da: { title: 'Hvor lang er perioden?', text: ['Se på fyret forude, og tæl gerne igen. Det bliver ved med at blinke.'],
              options: ['3 sekunder', '5 sekunder', '10 sekunder'],
              why: ['Nej, det var eksemplet. Her går der længere tid. Tæl fra lyset tænder, til det tænder igen.', 'Rigtigt. Der er et blink hvert 5. sekund.', 'Nej, så længe går der ikke. Tæl fra lyset tænder, til det tænder igen.'] },
            en: { title: 'How long is the period?', text: ['Look at the light ahead, and count again if you like. It keeps flashing.'],
              options: ['3 seconds', '5 seconds', '10 seconds'],
              why: ['No, that was the example. This one takes longer. Count from when the light comes on until it comes on again.', 'Correct. There is one flash every 5 seconds.', 'No, it is not that long. Count from when the light comes on until it comes on again.'] },
          },
          {
            inStepWith: 'solhavn-fyr',
            lights: ['Fl.5s'],
            da: { title: 'Sådan står det i søkortet', text: [
              'Solhavn Fyr: Fl.5s 12M',
              'Fl er blink, og 5s er perioden. 12M betyder, at lyset kan ses 12 sømil væk i klart vejr.',
              'Der står ingen farve, og så er lyset hvidt. Rødt skrives R, grønt G og gult Y.',
            ] },
            en: { title: 'This is how the chart shows it', text: [
              'Solhavn lighthouse: Fl.5s 12M',
              'Fl means flashing, and 5s is the period. 12M means that the light can be seen 12 nautical miles away in clear weather.',
              'No colour is given, so the light is white. Red is written R, green G and yellow Y.',
            ] },
          },
          {
            lights: ['Fl(3)G.10s'],
            da: { title: 'Gruppeblink', text: [
              'Nogle fyr blinker flere gange lige efter hinanden og holder så en længere pause. Antallet står i parentes.',
              'Dette er Fl(3)G.10s: tre grønne blink hvert 10. sekund.',
              'Perioden tælles fra det første blink i en gruppe til det første blink i den næste.',
            ] },
            en: { title: 'Group flashing', text: [
              'Some lights flash several times in a row and then make a longer pause. The number is given in brackets.',
              'This is Fl(3)G.10s: three green flashes every 10 seconds.',
              'The period is counted from the first flash of one group to the first flash of the next.',
            ] },
          },
          {
            lights: ['Fl(2)R.6s'],
            strip: false,
            answer: 2,
            da: { title: 'Prøv selv', text: ['Hvad står der i søkortet ved dette fyr?'],
              options: ['Fl.R.6s', 'Fl(2)G.6s', 'Fl(2)R.6s', 'Fl(3)R.6s'],
              why: ['Nej. Fl.R.6s er kun ét blink ad gangen. Tæl blinkene i gruppen.', 'Nej. G er grøn. Se på farven.', 'Rigtigt. To røde blink hvert 6. sekund.', 'Nej. Tæl blinkene i gruppen en gang til.'] },
            en: { title: 'Try it', text: ['What does the chart say at this light?'],
              options: ['Fl.R.6s', 'Fl(2)G.6s', 'Fl(2)R.6s', 'Fl(3)R.6s'],
              why: ['No. Fl.R.6s is only one flash at a time. Count the flashes in the group.', 'No. G is green. Look at the colour.', 'Correct. Two red flashes every 6 seconds.', 'No. Count the flashes in the group once more.'] },
          },
        ],
      },
      {
        at: { x: 470, z: 20, r: 26 },
        da: { goal: 'Drej til styrbord, og sejl mod fyret på østkysten' },
        en: { goal: 'Turn to starboard and sail towards the light on the east coast' },
        cards: [
          {
            lights: ['Iso.4s'],
            inStepWith: 'oestkyst-fyr',
            da: { title: 'Lige meget lys og mørke', text: [
              'Fyret forude blinker ikke. Det er tændt lige så længe, som det er slukket.',
              'Det kaldes isofase og skrives Iso. Iso.4s er 2 sekunder lys og 2 sekunder mørke.',
              'Perioden er altid lys og mørke lagt sammen.',
            ] },
            en: { title: 'Equal light and darkness', text: [
              'The light ahead is not flashing. It is on for as long as it is off.',
              'This is called isophase and is written Iso. Iso.4s is 2 seconds of light and 2 seconds of darkness.',
              'The period is always light and darkness added together.',
            ] },
          },
          {
            answer: 1,
            da: { title: 'Prøv selv', text: ['Et fyr er Iso.8s. Hvor længe er det tændt ad gangen?'],
              options: ['2 sekunder', '4 sekunder', '8 sekunder'],
              why: ['Nej. Lys og mørke er lige lange og varer 8 sekunder tilsammen. Prøv igen.', 'Rigtigt. 4 sekunder lys og 4 sekunder mørke.', 'Nej. 8 sekunder er hele perioden, både lys og mørke. Prøv igen.'] },
            en: { title: 'Try it', text: ['A light is Iso.8s. How long is it on each time?'],
              options: ['2 seconds', '4 seconds', '8 seconds'],
              why: ['No. Light and darkness are equally long and last 8 seconds together. Try again.', 'Correct. 4 seconds of light and 4 seconds of darkness.', 'No. 8 seconds is the whole period, both light and darkness. Try again.'] },
          },
        ],
      },
      {
        at: { x: 545, z: 250, r: 24 },
        da: { goal: 'Sejl mod syd langs kysten til det næste fyr' },
        en: { goal: 'Sail south along the coast to the next light' },
        cards: [
          {
            lights: ['Oc.8s'],
            inStepWith: 'baakeflak-fyr',
            da: { title: 'Formørkelse', text: [
              'Fyret forude lyser næsten hele tiden og slukker kun kort. Det er det modsatte af et blink.',
              'Det kaldes formørkelse og skrives Oc. Dette er Oc.8s: ét kort mørke hvert 8. sekund.',
            ] },
            en: { title: 'Occulting', text: [
              'The light ahead is on nearly all the time and only goes out briefly. It is the opposite of a flash.',
              'This is called occulting and is written Oc. This is Oc.8s: one short darkness every 8 seconds.',
            ] },
          },
          {
            lights: ['Fl.5s', 'Iso.4s', 'Oc.8s', 'F'],
            da: { title: 'Hvor meget lys er der?', text: [
              'Blink: mest mørke. Isofase: lige meget. Formørkelse: mest lys.',
              'Fast lys, F, er tændt hele tiden og har ingen periode.',
            ], captions: ['Fl', 'Iso', 'Oc', 'F'] },
            en: { title: 'How much light is there?', text: [
              'Flashing: mostly dark. Isophase: equal. Occulting: mostly light.',
              'A fixed light, F, is on all the time and has no period.',
            ], captions: ['Fl', 'Iso', 'Oc', 'F'] },
          },
          {
            lights: ['Oc.R.6s'],
            strip: false,
            answer: 2,
            da: { title: 'Prøv selv', text: ['Hvilken karakter har dette fyr?'],
              options: ['Fl.R.6s', 'Iso.R.6s', 'Oc.R.6s', 'F.R'],
              why: ['Nej. Ved Fl er der mest mørke. Se, hvad der varer længst.', 'Nej. Ved Iso er lys og mørke lige lange. Se, hvad der varer længst.', 'Rigtigt. Der er mest lys og kun et kort mørke.', 'Nej. Fast lys slukker aldrig. Vent lidt, og se igen.'] },
            en: { title: 'Try it', text: ['Which characteristic does this light have?'],
              options: ['Fl.R.6s', 'Iso.R.6s', 'Oc.R.6s', 'F.R'],
              why: ['No. With Fl it is mostly dark. See which lasts longest.', 'No. With Iso light and darkness are equally long. See which lasts longest.', 'Correct. It is mostly light with only a short darkness.', 'No. A fixed light never goes out. Wait a little and look again.'] },
          },
          {
            da: { title: 'Find det rigtige fyr', text: [
              'Nu får du ingen grøn søjle. Du skal finde Holmen Fyr, som i søkortet har karakteren Fl(2)10s.',
              'Drej båden rundt, og se på hvert hvidt lys, til du finder det rigtige. Sejl så lige mod det.',
              'Du kan trykke på minikortet for at åbne søkortet.',
            ] },
            en: { title: 'Find the right light', text: [
              'This time there is no green column. Find Holmen lighthouse, which has the characteristic Fl(2)10s on the chart.',
              'Turn the boat round and look at each white light until you find the right one. Then sail straight towards it.',
              'You can tap the small chart to open the chart.',
            ] },
          },
        ],
      },
      {
        at: { x: 270, z: 605, r: 60, hidden: true },
        look: false,
        wrong: [
          { at: { x: 500, z: 115, r: 60 },
            da: 'Du sejler væk fra Holmen Fyr. Find et hvidt lys, der blinker to gange og så er mørkt, hvert 10. sekund.',
            en: 'You are sailing away from Holmen lighthouse. Find a white light that flashes twice and is then dark, every 10 seconds.' },
          { at: { x: 605, z: 440, r: 60 },
            da: 'Dette fyr er tændt næsten hele tiden, så det er en formørkelse. Du skal finde to blink hvert 10. sekund.',
            en: 'This light is on nearly all the time, so it is occulting. You are looking for two flashes every 10 seconds.' },
        ],
        da: { goal: 'Find fyret med karakteren Fl(2)10s, og sejl mod det' },
        en: { goal: 'Find the light with the characteristic Fl(2)10s and sail towards it' },
        cards: [
          {
            lights: ['Fl(2)10s'],
            inStepWith: 'holmen-fyr',
            da: { title: 'Du fandt det', text: [
              'Holmen Fyr, Fl(2)10s: to hvide blink hvert 10. sekund.',
              'Sådan bruger du fyr i praksis: tæl karakteren, og find den i søkortet. Så ved du, hvilket fyr du ser.',
            ] },
            en: { title: 'You found it', text: [
              'Holmen lighthouse, Fl(2)10s: two white flashes every 10 seconds.',
              'This is how you use lights in practice: time the characteristic and find it on the chart. Then you know which light you see.',
            ] },
          },
          {
            answer: 0,
            da: { title: 'Den sidste', text: ['Hvad betyder Iso.G.6s?'],
              options: ['Grønt, 3 sekunder lys og 3 sekunder mørke', 'Grønt, 6 sekunder lys og 6 sekunder mørke', 'Grønt, seks blink i træk'],
              why: ['Rigtigt. Isofase er lige meget lys og mørke, og perioden er begge dele tilsammen.', 'Nej. 6 sekunder er hele perioden, både lys og mørke. Prøv igen.', 'Nej. Antal blink står i parentes, og Iso er ikke et blink. Prøv igen.'] },
            en: { title: 'The last one', text: ['What does Iso.G.6s mean?'],
              options: ['Green, 3 seconds of light and 3 seconds of darkness', 'Green, 6 seconds of light and 6 seconds of darkness', 'Green, six flashes in a row'],
              why: ['Correct. Isophase is equal light and darkness, and the period is both added together.', 'No. 6 seconds is the whole period, both light and darkness. Try again.', 'No. The number of flashes is given in brackets, and Iso is not flashing. Try again.'] },
          },
          {
            lights: ['Fl.5s', 'Fl(2)10s', 'Iso.4s', 'Oc.8s'],
            da: { title: 'Det har du lært', text: [
              'Kend et fyr på farve, rytme og periode.',
              'Tæl perioden fra mønstret begynder, til det begynder forfra.',
              'Ingen farve i søkortet betyder hvidt lys.',
            ], captions: ['Blink', 'Gruppe', 'Isofase', 'Formørk.'] },
            en: { title: 'What you have learned', text: [
              'Know a light by its colour, rhythm and period.',
              'Count the period from when the pattern starts until it starts again.',
              'No colour on the chart means a white light.',
            ], captions: ['Flashing', 'Group', 'Isophase', 'Occulting'] },
          },
        ],
      },
    ],
  },
  {
    id: 'boejer-nat',
    lesson: 'fyr',
    part: 2,
    night: true,
    show: ['compass', 'minimap'],
    start: { x: 140, z: 520, heading: 300 },
    da: { title: 'Bøjer om natten', text: 'Røde og grønne lys, og skillemærkets særlige blink' },
    en: { title: 'Buoys at night', text: 'Red and green lights, and the special flash of preferred channel marks' },
    steps: [
      {
        cards: [
          {
            lights: ['Fl.R.4s', 'Fl.G.4s'],
            buoy: true,
            da: { title: 'Bøjer med lys', text: [
              'Om natten kan du ikke se bøjens form. Du kender den på lyset: en rød bøje lyser rødt, og en grøn lyser grønt.',
              'Rytmen kan være forskellig, fx ét, to eller tre blink. Det er farven, der fortæller, hvilken side bøjen hører til.',
            ], captions: ['Rød', 'Grøn'] },
            en: { title: 'Buoys with lights', text: [
              'At night you cannot see the shape of a buoy. You know it by its light: a red buoy shows red, and a green one shows green.',
              'The rhythm can differ, for example one, two or three flashes. It is the colour that tells which side the buoy belongs to.',
            ], captions: ['Red', 'Green'] },
          },
          {
            da: { title: 'Mange lys på én gang', text: [
              'Du kan se mange lys på samme tid. De nærmeste er som regel de kraftigste, så tag dem først, og sammenlign med søkortet.',
              'Ikke alle bøjer har lys. Hold godt udkig, og sejl langsomt.',
              'Mod nordvest ligger Solrenden. Sejl hen til den grønne søjle foran renden.',
            ] },
            en: { title: 'Many lights at once', text: [
              'You can see many lights at the same time. The nearest are usually the brightest, so take those first and compare with the chart.',
              'Not all buoys have lights. Keep a good lookout and go slowly.',
              'The channel Solrenden lies to the north-west. Sail to the green column off the channel.',
            ] },
          },
        ],
      },
      {
        at: { x: 0, z: 370, r: 26 },
        da: { goal: 'Sejl hen til den grønne søjle foran Solrenden' },
        en: { goal: 'Sail to the green column off Solrenden' },
        cards: [
          {
            answer: 0,
            da: { title: 'Prøv selv', text: ['Renden mod nord fører ind til Solhavn. Hvilken side skal du have det røde lys på, når du sejler ind?'],
              options: ['Bagbord (venstre)', 'Styrbord (højre)'],
              why: ['Rigtigt. Du er indgående, så det er som om dagen: rød om bagbord og grøn om styrbord.', 'Nej. Du kommer fra søen og er indgående. Reglen er den samme som om dagen. Prøv igen.'] },
            en: { title: 'Try it', text: ['The channel to the north leads in to Solhavn. Which side should the red light be on as you sail in?'],
              options: ['Port (left)', 'Starboard (right)'],
              why: ['Correct. You are inbound, so it is the same as by day: red to port and green to starboard.', 'No. You come from the sea and are inbound. The rule is the same as by day. Try again.'] },
          },
        ],
      },
      {
        at: { x: 0, z: 185, r: 24 },
        da: { goal: 'Sejl ind i renden mellem det røde og det grønne lys' },
        en: { goal: 'Sail into the channel between the red and the green light' },
        cards: [
          {
            answer: 1,
            da: { title: 'Ud igen', text: ['Nu skal du vende og sejle ud. Hvilken side har du det røde lys på, når du er udgående?'],
              options: ['Bagbord (venstre)', 'Styrbord (højre)'],
              why: ['Nej. Når du vender om, bytter siderne. Prøv igen.', 'Rigtigt. For udgående er rød om styrbord og grøn om bagbord. Tag farten af, før du vender.'] },
            en: { title: 'Out again', text: ['Now turn and sail out. Which side is the red light on when you are outbound?'],
              options: ['Port (left)', 'Starboard (right)'],
              why: ['No. When you turn round, the sides change over. Try again.', 'Correct. Outbound, red is to starboard and green to port. Slow down before you turn.'] },
          },
        ],
      },
      {
        at: { x: 0, z: 380, r: 32 },
        da: { goal: 'Vend om, og sejl ud igen med det røde lys om styrbord' },
        en: { goal: 'Turn round and sail out again with the red light to starboard' },
      },
      {
        at: { x: -310, z: 594, r: 26 },
        da: { goal: 'Sejl mod sydvest til indsejlingen til Vestløbet' },
        en: { goal: 'Sail south-west to the entrance of Vestløbet' },
        cards: [
          {
            da: { title: 'Find selv vej', text: [
              'Mod nordvest begynder Vestløbet, og du er indgående igen.',
              'Nu er der ingen grøn søjle. Sejl mellem rødt og grønt lys, forbi de to første par bøjer.',
              'Er du i tvivl, så se på minikortet.',
            ] },
            en: { title: 'Find your own way', text: [
              'Vestløbet begins to the north-west, and you are inbound again.',
              'There is no green column now. Sail between the red and green lights, past the first two pairs of buoys.',
              'If in doubt, look at the small chart.',
            ] },
          },
        ],
      },
      {
        at: { x: -490, z: 455, r: 28, hidden: true },
        look: false,
        da: { goal: 'Sejl ind i Vestløbet mellem de røde og grønne lys' },
        en: { goal: 'Sail into Vestløbet between the red and green lights' },
        cards: [
          {
            lights: ['Fl(2+1)G.10s'],
            buoy: true,
            inStepWith: 'skillemaerke-1',
            da: { title: 'To blink og så ét', text: [
              'Mod nord, hvor løbet fortsætter, er et grønt lys med en særlig rytme: to blink, en pause og så ét blink. Det skrives Fl(2+1).',
              'Den rytme har kun skillemærker. Her deler løbet sig altså i et hovedløb og et sideløb.',
            ] },
            en: { title: 'Two flashes and then one', text: [
              'To the north, where the channel goes on, is a green light with a special rhythm: two flashes, a pause and then one flash. It is written Fl(2+1).',
              'Only preferred channel marks have that rhythm. So here the channel divides into a main and a side channel.',
            ] },
          },
          {
            lights: ['Fl(2+1)G.10s'],
            buoy: true,
            inStepWith: 'skillemaerke-1',
            answer: 0,
            da: { title: 'Hvor er hovedløbet?', text: [
              'Lyset har mærkets grundfarve. Bæltet kan du ikke se i mørke, men grundfarven er nok: i hovedløbet gælder den som på en almindelig bøje.',
              'Lyset er grønt, og du er indgående. Hvor ligger hovedløbet?',
            ],
              options: ['Til venstre for mærket', 'Til højre for mærket'],
              why: ['Rigtigt. Du holder det grønne lys om styrbord, så hovedløbet ligger til venstre for det.', 'Nej. Grøn skal være om styrbord, altså på din højre side, når du er indgående. Prøv igen.'] },
            en: { title: 'Where is the main channel?', text: [
              'The light has the main colour of the mark. You cannot see the band in the dark, but the main colour is enough: in the main channel it counts as on an ordinary buoy.',
              'The light is green, and you are inbound. Where is the main channel?',
            ],
              options: ['To the left of the mark', 'To the right of the mark'],
              why: ['Correct. You keep the green light to starboard, so the main channel is to the left of it.', 'No. Green must be to starboard, on your right side, when you are inbound. Try again.'] },
          },
        ],
      },
      {
        at: { x: -580, z: 205, r: 24 },
        wrong: {
          at: { x: -428, z: 247, r: 38 },
          da: 'Du er på vej ind i sideløbet. Vend om, og hold det grønne lys med to og ét blink om styrbord.',
          en: 'You are entering the side channel. Turn back and keep the green light with two and one flashes to starboard.',
        },
        da: { goal: 'Følg hovedløbet. Hold skillemærkets grønne lys om styrbord' },
        en: { goal: 'Follow the main channel. Keep the green light of the mark to starboard' },
        cards: [
          {
            lights: ['Fl(2+1)R.10s'],
            buoy: true,
            inStepWith: 'skillemaerke-2',
            answer: 1,
            da: { title: 'Nu skal du ind i sideløbet', text: [
              'Forude deler løbet sig igen. Dette skillemærke har rødt lys: Fl(2+1)R.10s.',
              'I hovedløbet holder du rød om bagbord. Men du skal ad sideløbet. Hvilken side skal du så have mærket på?',
            ],
              options: ['Bagbord (venstre)', 'Styrbord (højre)'],
              why: ['Nej. Med det røde lys om bagbord følger du hovedløbet. Prøv igen.', 'Rigtigt. I sideløbet er det omvendt, så du har det røde lys om styrbord og sejler til venstre for det.'] },
            en: { title: 'Now take the side channel', text: [
              'Ahead the channel divides again. This preferred channel mark has a red light: Fl(2+1)R.10s.',
              'In the main channel you keep red to port. But you are taking the side channel. Which side should the mark be on then?',
            ],
              options: ['Port (left)', 'Starboard (right)'],
              why: ['No. With the red light to port you follow the main channel. Try again.', 'Correct. In the side channel it is the other way round, so you have the red light to starboard and sail to the left of it.'] },
          },
        ],
      },
      {
        at: { x: -660, z: -40, r: 26 },
        wrong: {
          at: { x: -512, z: 5, r: 38 },
          da: 'Du er i hovedløbet. Denne gang skal du ad sideløbet. Vend om, og hold skillemærkets røde lys om styrbord.',
          en: 'You are in the main channel. This time you are taking the side channel. Turn back and keep the red light of the mark to starboard.',
        },
        da: { goal: 'Sejl ind i sideløbet. Hold skillemærkets røde lys om styrbord' },
        en: { goal: 'Enter the side channel. Keep the red light of the mark to starboard' },
        cards: [
          {
            lights: ['Fl(2+1)G.10s'],
            buoy: true,
            strip: false,
            answer: 2,
            da: { title: 'Den sidste', text: ['Hvad er det for et mærke? Giv det tid, og tæl blinkene.'],
              options: ['En almindelig grøn bøje', 'Et skillemærke med rød grundfarve', 'Et skillemærke med grøn grundfarve'],
              why: ['Nej. Tæl igen: der er to blink, en pause og så ét blink. Det har en almindelig bøje ikke.', 'Nej. Lyset har samme farve som grundfarven. Prøv igen.', 'Rigtigt. Fl(2+1) er altid et skillemærke, og lyset er grønt som grundfarven.'] },
            en: { title: 'The last one', text: ['What kind of mark is this? Give it time and count the flashes.'],
              options: ['An ordinary green buoy', 'A preferred channel mark, mainly red', 'A preferred channel mark, mainly green'],
              why: ['No. Count again: there are two flashes, a pause and then one flash. An ordinary buoy does not have that.', 'No. The light has the same colour as the main colour of the mark. Try again.', 'Correct. Fl(2+1) is always a preferred channel mark, and the light is green like its main colour.'] },
          },
          {
            lights: ['Fl.R.4s', 'Fl.G.4s', 'Fl(2+1)R.10s', 'Fl(2+1)G.10s'],
            buoy: true,
            da: { title: 'Det har du lært', text: [
              'Røde bøjer lyser rødt, og grønne lyser grønt. Siderne er de samme som om dagen.',
              'Fl(2+1), to blink og så ét, er altid et skillemærke. Lyset har grundfarven.',
              'Ikke alle bøjer har lys, så brug søkortet, og hold udkig.',
            ], captions: ['Rød', 'Grøn', 'Skillem.', 'Skillem.'] },
            en: { title: 'What you have learned', text: [
              'Red buoys show red and green ones show green. The sides are the same as by day.',
              'Fl(2+1), two flashes and then one, is always a preferred channel mark. The light has the main colour.',
              'Not all buoys have lights, so use the chart and keep a lookout.',
            ], captions: ['Red', 'Green', 'Preferred', 'Preferred'] },
          },
        ],
      },
    ],
  },
  {
    id: 'kardinaler-nat',
    lesson: 'fyr',
    part: 3,
    night: true,
    show: ['compass', 'minimap'],
    start: { x: -760, z: -170, heading: 262 },
    da: { title: 'Kardinalmærker om natten', text: 'Tæl blinkene, og tænk på et ur' },
    en: { title: 'Cardinal marks at night', text: 'Count the flashes and think of a clock' },
    steps: [
      {
        cards: [
          {
            da: { title: 'Hvide, hurtige blink', text: [
              'Kardinalmærker har altid hvidt lys med hurtige blink, ca. ét i sekundet. Det skrives Q. Er de endnu hurtigere, skrives det VQ.',
              'Antallet af blink fortæller, hvilket mærke det er.',
            ] },
            en: { title: 'White, quick flashes', text: [
              'Cardinal marks always have a white light with quick flashes, about one a second. This is written Q. If they are even quicker, it is written VQ.',
              'The number of flashes tells which mark it is.',
            ] },
          },
          {
            drawings: ['clock'],
            da: { title: 'Tænk på et ur', text: [
              'Øst: 3 blink, klokken 3.',
              'Syd: 6 blink og så ét langt, klokken 6.',
              'Vest: 9 blink, klokken 9.',
              'Nord: blinker hele tiden uden pause.',
            ] },
            en: { title: 'Think of a clock', text: [
              'East: 3 flashes, 3 o\'clock.',
              'South: 6 flashes and then a long one, 6 o\'clock.',
              'West: 9 flashes, 9 o\'clock.',
              'North: flashes all the time without a pause.',
            ] },
          },
          {
            lights: ['Q(3)10s', 'Q(9)15s'],
            buoy: true,
            da: { title: 'Øst og vest', text: [
              'Se, hvordan de blinker, og tæl med. Øst giver 3 hurtige blink og holder så pause. Vest giver 9 og holder så pause.',
              'På søkortet står der Q(3)10s: 3 hurtige blink, og mønstret begynder forfra hvert 10. sekund. Ved vest står der Q(9)15s.',
            ], captions: ['Øst: 3 blink', 'Vest: 9 blink'] },
            en: { title: 'East and west', text: [
              'See how they flash, and count along. East gives 3 quick flashes and then pauses. West gives 9 and then pauses.',
              'The chart says Q(3)10s: 3 quick flashes, and the pattern starts again every 10 seconds. For west it says Q(9)15s.',
            ], captions: ['East: 3 flashes', 'West: 9 flashes'] },
          },
          {
            lights: ['Q(6)+LFl.15s', 'Q'],
            buoy: true,
            da: { title: 'Syd og nord', text: [
              'Syd giver 6 hurtige blink og så ét langt. Det lange blink er der, så man ikke forveksler syd med øst eller vest, hvis man tæller forkert.',
              'På søkortet står der Q(6)+LFl.15s. LFl betyder et langt blink.',
              'Nord blinker hurtigt hele tiden uden pause. Der står bare Q.',
            ], captions: ['Syd: 6 + ét langt', 'Nord: uden pause'] },
            en: { title: 'South and north', text: [
              'South gives 6 quick flashes and then a long one. The long flash is there so that south is not mistaken for east or west if you miscount.',
              'The chart says Q(6)+LFl.15s. LFl means a long flash.',
              'North flashes quickly all the time without a pause. The chart just says Q.',
            ], captions: ['South: 6 + a long', 'North: no pause'] },
          },
        ],
      },
      {
        at: { x: -890, z: -215, r: 24 },
        da: { goal: 'Sejl mod vest til den grønne søjle' },
        en: { goal: 'Sail west to the green column' },
        cards: [
          {
            lights: ['Q(6)+LFl.15s'],
            drawings: ['clock'],
            strip: false,
            buoy: true,
            inStepWith: 'sydgrund-S',
            answer: 2,
            da: { title: 'Hvilket mærke er det?', text: ['Mod nordvest er et hvidt lys. Tegningen blinker i takt med det. Tæl blinkene, og find tallet på urskiven.'],
              options: ['Nord', 'Øst', 'Syd', 'Vest'],
              why: ['Nej. Nord har ingen pause. Vent på pausen, og tæl igen.', 'Nej. Øst har kun 3 blink. Tæl igen.', 'Rigtigt. 6 blink og ét langt: syd.', 'Nej. Vest har 9 blink og ikke noget langt. Tæl igen.'] },
            en: { title: 'Which mark is it?', text: ['There is a white light to the north-west. The picture flashes in step with it. Count the flashes and find the number on the clock.'],
              options: ['North', 'East', 'South', 'West'],
              why: ['No. North has no pause. Wait for the pause and count again.', 'No. East has only 3 flashes. Count again.', 'Correct. 6 flashes and a long one: south.', 'No. West has 9 flashes and no long one. Count again.'] },
          },
          {
            lights: ['Q(6)+LFl.15s'],
            buoy: true,
            inStepWith: 'sydgrund-S',
            answer: 1,
            da: { title: 'Sydkardinalen', text: ['Q(6)+LFl.15s: 6 hurtige blink og ét langt, hvert 15. sekund. Du skal mod vest. På hvilken side af mærket er der sikkert vand?'],
              options: ['Nord for det', 'Syd for det'],
              why: ['Nej. Mærket har navn efter den sikre side. Prøv igen.', 'Rigtigt. Sejl syd om, så du får mærket om styrbord.'] },
            en: { title: 'The south mark', text: ['Q(6)+LFl.15s: 6 quick flashes and a long one, every 15 seconds. You are going west. On which side of the mark is the water safe?'],
              options: ['North of it', 'South of it'],
              why: ['No. The mark is named after the safe side. Try again.', 'Correct. Go south of it, so you have the mark to starboard.'] },
          },
        ],
      },
      {
        at: { x: -1140, z: -218, r: 26, hidden: true },
        look: 'sydgrund-S',
        wrong: overShoal(-1010, -365),
        da: { goal: 'Sejl mod vest, syd om sydkardinalen' },
        en: { goal: 'Sail west, south of the south mark' },
        cards: [
          {
            lights: ['Q(3)10s'],
            strip: false,
            buoy: true,
            inStepWith: 'oestgrund-E',
            answer: 1,
            da: { title: 'Det næste lys', text: ['Forude mod vest er det næste hvide lys. Hvilket mærke er det?'],
              options: ['Nord', 'Øst', 'Syd', 'Vest'],
              why: ['Nej. Nord har ingen pause. Tæl igen.', 'Rigtigt. 3 blink, klokken 3: øst.', 'Nej. Syd har 6 blink og ét langt. Tæl igen.', 'Nej. Vest har 9 blink. Tæl igen.'] },
            en: { title: 'The next light', text: ['Ahead to the west is the next white light. Which mark is it?'],
              options: ['North', 'East', 'South', 'West'],
              why: ['No. North has no pause. Count again.', 'Correct. 3 flashes, 3 o\'clock: east.', 'No. South has 6 flashes and a long one. Count again.', 'No. West has 9 flashes. Count again.'] },
          },
          {
            lights: ['Q(3)10s'],
            buoy: true,
            inStepWith: 'oestgrund-E',
            da: { title: 'Østkardinalen', text: [
              'Q(3)10s: 3 hurtige blink hvert 10. sekund. Der er sikkert vand øst for mærket.',
              'Du skal nu mod syd. Hold dig øst for det, så du har det om styrbord.',
            ] },
            en: { title: 'The east mark', text: [
              'Q(3)10s: 3 quick flashes every 10 seconds. The water is safe east of the mark.',
              'You are now going south. Stay east of it, so you have it to starboard.',
            ] },
          },
        ],
      },
      {
        at: { x: -1195, z: -75, r: 26, hidden: true },
        look: 'oestgrund-E',
        wrong: overShoal(-1295, -180),
        da: { goal: 'Drej mod syd, øst om østkardinalen' },
        en: { goal: 'Turn south, east of the east mark' },
        cards: [
          {
            lights: ['Q(9)15s'],
            strip: false,
            buoy: true,
            inStepWith: 'vestgrund-W',
            answer: 3,
            da: { title: 'Hvad er det for et?', text: ['Mod sydsydøst er endnu et hvidt lys. Hav tålmodighed, og tæl alle blinkene.'],
              options: ['Nord', 'Øst', 'Syd', 'Vest'],
              why: ['Nej. Der kommer en pause, hvis du venter. Tæl igen.', 'Nej. Der er flere end 3 blink. Tæl igen.', 'Nej. Syd slutter med et langt blink. Tæl igen.', 'Rigtigt. 9 blink, klokken 9: vest.'] },
            en: { title: 'What is this one?', text: ['There is another white light to the south-south-east. Be patient and count all the flashes.'],
              options: ['North', 'East', 'South', 'West'],
              why: ['No. There is a pause if you wait. Count again.', 'No. There are more than 3 flashes. Count again.', 'No. South ends with a long flash. Count again.', 'Correct. 9 flashes, 9 o\'clock: west.'] },
          },
          {
            lights: ['Q(9)15s'],
            buoy: true,
            inStepWith: 'vestgrund-W',
            da: { title: 'Vestkardinalen', text: [
              'Q(9)15s: 9 hurtige blink hvert 15. sekund. Der er sikkert vand vest for mærket.',
              'Sejl mod syd, og gå vest om det, så du har det om bagbord.',
            ] },
            en: { title: 'The west mark', text: [
              'Q(9)15s: 9 quick flashes every 15 seconds. The water is safe west of the mark.',
              'Sail south and go west of it, so you have it to port.',
            ] },
          },
        ],
      },
      {
        at: { x: -1230, z: 105, r: 24, hidden: true },
        look: 'vestgrund-W',
        wrong: overShoal(-1090, 33),
        da: { goal: 'Sejl mod syd, vest om vestkardinalen' },
        en: { goal: 'Sail south, west of the west mark' },
        cards: [
          {
            lights: ['Q'],
            buoy: true,
            inStepWith: 'nordgrund-N',
            answer: 0,
            da: { title: 'Ingen pause', text: ['Lige syd for dig er et hvidt lys, der blinker hele tiden: Q. Hvor skal du sejle?'],
              options: ['Nord om mærket', 'Syd om mærket'],
              why: ['Rigtigt. Det er en nordkardinal. Drej mod øst, før du når den.', 'Nej. Uden pause er det en nordkardinal, og sikkert vand er nord for den. Prøv igen.'] },
            en: { title: 'No pause', text: ['Just south of you is a white light that flashes all the time: Q. Where should you go?'],
              options: ['North of the mark', 'South of the mark'],
              why: ['Correct. It is a north mark. Turn east before you reach it.', 'No. Without a pause it is a north mark, and the safe water is north of it. Try again.'] },
          },
        ],
      },
      {
        at: { x: -1142, z: 198, r: 20 },
        wrong: overShoal(-1251, 260),
        da: { goal: 'Drej mod sydøst til søjlen mellem de to grunde' },
        en: { goal: 'Turn south-east to the column between the two shoals' },
      },
      {
        at: { x: -1090, z: 300, r: 22 },
        wrong: overShoal(-1200, 300),
        da: { goal: 'Sejl ud mellem grundene, øst om østkardinalen' },
        en: { goal: 'Sail out between the shoals, east of the east mark' },
        cards: [
          {
            lights: ['Q(9)15s'],
            strip: false,
            buoy: true,
            answer: 3,
            da: { title: 'Den sidste', text: ['Du ser dette lys forude. Hvor er der sikkert vand?'],
              options: ['Nord for mærket', 'Øst for mærket', 'Syd for mærket', 'Vest for mærket'],
              why: ['Nej. Nord har ingen pause. Tæl igen.', 'Nej. Øst har kun 3 blink. Tæl igen.', 'Nej. Syd slutter med et langt blink. Tæl igen.', 'Rigtigt. 9 blink er vest, og sikkert vand er vest for mærket.'] },
            en: { title: 'The last one', text: ['You see this light ahead. Where is the water safe?'],
              options: ['North of the mark', 'East of the mark', 'South of the mark', 'West of the mark'],
              why: ['No. North has no pause. Count again.', 'No. East has only 3 flashes. Count again.', 'No. South ends with a long flash. Count again.', 'Correct. 9 flashes is west, and the safe water is west of the mark.'] },
          },
          {
            drawings: ['clock'],
            da: { title: 'Det har du lært', text: [
              'Hvide, hurtige blink er et kardinalmærke.',
              '3 er øst, 6 og ét langt er syd, 9 er vest. Uden pause er det nord.',
              'Mærket har navn efter den sikre side, præcis som om dagen.',
            ] },
            en: { title: 'What you have learned', text: [
              'White, quick flashes mean a cardinal mark.',
              '3 is east, 6 and a long one is south, 9 is west. Without a pause it is north.',
              'The mark is named after the safe side, just as by day.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'andre-lys',
    lesson: 'fyr',
    part: 4,
    night: true,
    show: ['compass', 'minimap'],
    start: { x: -1080, z: 370, heading: 178 },
    da: { title: 'De andre mærker om natten', text: 'Midtfarvand, isoleret fare, specialmærke og vragmærke' },
    en: { title: 'The other marks at night', text: 'Safe water, isolated danger, special mark and wreck buoy' },
    steps: [
      {
        cards: [
          {
            da: { title: 'Én farve eller to', text: [
              'En huskeregel: en bøje malet i én farve har lys i samme farve. Er den malet i to farver, er lyset som regel hvidt.',
              'Skillemærker og vragmærker er undtagelser.',
              'Nu skal du mod syd og møde de fire sidste mærker.',
            ] },
            en: { title: 'One colour or two', text: [
              'A rule of thumb: a buoy painted in one colour has a light in the same colour. If it is painted in two colours, the light is usually white.',
              'Preferred channel marks and wreck buoys are exceptions.',
              'Now you are going south to meet the last four marks.',
            ] },
          },
        ],
      },
      {
        at: { x: -1085, z: 445, r: 22 },
        da: { goal: 'Sejl mod syd til den grønne søjle' },
        en: { goal: 'Sail south to the green column' },
        cards: [
          {
            lights: ['LFl.10s'],
            buoy: true,
            inStepWith: 'rute-1',
            da: { title: 'Midtfarvandsmærket', text: [
              'Forude er et hvidt lys med ét langt blink hvert 10. sekund: LFl.10s. Et langt blink varer mindst 2 sekunder.',
              'Det er et midtfarvandsmærke. Nogle har isofase i stedet, fx Iso.4s.',
              'Huskeregel: én kugle, ét blink.',
            ] },
            en: { title: 'The safe water mark', text: [
              'Ahead is a white light with one long flash every 10 seconds: LFl.10s. A long flash lasts at least 2 seconds.',
              'It is a safe water mark. Some have an isophase light instead, for example Iso.4s.',
              'Rule of thumb: one ball, one flash.',
            ] },
          },
          {
            answer: 0,
            da: { title: 'Husker du?', text: ['Mærket ligger midt i en rute. Hvilken side holder du det på?'],
              options: ['Bagbord (venstre)', 'Styrbord (højre)'],
              why: ['Rigtigt. Hold det om bagbord, ligesom midterstriben på en vej.', 'Nej. Man holder til højre i ruten. Prøv igen.'] },
            en: { title: 'Do you remember?', text: ['The mark lies in the middle of a route. Which side do you keep it on?'],
              options: ['Port (left)', 'Starboard (right)'],
              why: ['Correct. Keep it to port, like the middle line of a road.', 'No. You keep to the right in the route. Try again.'] },
          },
        ],
      },
      {
        at: { x: -1100, z: 720, r: 30, hidden: true },
        look: 'rute-2',
        wrong: {
          at: { x: -1015, z: 520, r: 30 },
          da: 'Du er på den forkerte side af midterlinjen. I en rute holder du midtfarvandsmærket om bagbord.',
          en: 'You are on the wrong side of the middle line. In a route you keep the safe water mark to port.',
        },
        da: { goal: 'Følg ruten mod syd til det næste lange blink. Hold mærkerne om bagbord' },
        en: { goal: 'Follow the route south to the next long flash. Keep the marks to port' },
      },
      {
        at: { x: -1060, z: 935, r: 26 },
        da: { goal: 'Fortsæt mod syd til den grønne søjle' },
        en: { goal: 'Carry on south to the green column' },
        cards: [
          {
            lights: ['Fl(2)5s'],
            buoy: true,
            inStepWith: 'stenen-isolated',
            da: { title: 'Isoleret fare', text: [
              'Mod sydøst blinker et hvidt lys to gange hvert 5. sekund: Fl(2)5s. Det er en isoleret fare.',
              'Huskeregel: to kugler, to blink.',
            ] },
            en: { title: 'Isolated danger', text: [
              'To the south-east a white light flashes twice every 5 seconds: Fl(2)5s. It is an isolated danger.',
              'Rule of thumb: two balls, two flashes.',
            ] },
          },
          {
            answer: 2,
            da: { title: 'Prøv selv', text: ['Hvordan sejler du forbi det?'],
              options: ['Kun nord om', 'Kun syd om', 'På begge sider, men med god afstand'],
              why: ['Nej. Så ville det være et kardinalmærke. Prøv igen.', 'Nej. Så ville det være et kardinalmærke. Prøv igen.', 'Rigtigt. Der er vand hele vejen rundt. Hold mindst 50 m afstand.'] },
            en: { title: 'Try it', text: ['How do you pass it?'],
              options: ['Only north of it', 'Only south of it', 'On either side, but well clear'],
              why: ['No. Then it would be a cardinal mark. Try again.', 'No. Then it would be a cardinal mark. Try again.', 'Correct. There is water all round. Stay at least 50 m away.'] },
          },
        ],
      },
      {
        at: { x: -780, z: 1035, r: 28 },
        look: 'stenen-isolated',
        da: { goal: 'Sejl mod øst forbi stenen. Hold 50 m afstand' },
        en: { goal: 'Sail east past the rock. Keep 50 m away' },
        cards: [
          {
            lights: ['Fl.Y.4s'],
            buoy: true,
            inStepWith: 'omraade-1',
            da: { title: 'Gult lys', text: [
              'Forude blinker fire gule lys. Gult lys er specialafmærkning, og rytmen kan være forskellig.',
              'Her ligger de om et område, hvor man ikke må sejle. Slå altid op, hvad de betyder, i søkortet eller i Efterretninger for Søfarende.',
              'Sejl uden om alle fire.',
            ] },
            en: { title: 'Yellow light', text: [
              'Ahead are four flashing yellow lights. Yellow lights are special marks, and the rhythm can differ.',
              'Here they lie round an area where you may not sail. Always look up what they mean, on the chart or in the Notices to Mariners.',
              'Sail round all four.',
            ] },
          },
        ],
      },
      {
        at: { x: -620, z: 1035, r: 28 },
        look: 'omraade-1',
        da: { goal: 'Sejl nord om de gule lys' },
        en: { goal: 'Sail north of the yellow lights' },
      },
      {
        at: { x: -265, z: 1100, r: 28 },
        wrong: {
          at: { x: -620, z: 1150, r: 48 },
          da: 'Du er inde i det forbudte område mellem de gule lys. Sejl ud igen, og gå uden om.',
          en: 'You are inside the prohibited area between the yellow lights. Sail out again and go round.',
        },
        da: { goal: 'Sejl videre mod øst' },
        en: { goal: 'Sail on to the east' },
        cards: [
          {
            lights: ['Al.Bu.Y.3s'],
            buoy: true,
            inStepWith: 'vraget-wreck',
            da: { title: 'Blåt og gult', text: [
              'Mod sydøst skifter et lys mellem blåt og gult. Det skrives Al.Bu.Y.3s, og Al betyder, at farven veksler.',
              'Kun vragmærket har blåt lys. Der ligger et nyt vrag, som måske ikke er i søkortet endnu.',
            ] },
            en: { title: 'Blue and yellow', text: [
              'To the south-east a light changes between blue and yellow. It is written Al.Bu.Y.3s, and Al means that the colour alternates.',
              'Only the wreck buoy has a blue light. A new wreck lies there, which may not be on the chart yet.',
            ] },
          },
        ],
      },
      {
        at: { x: 60, z: 1110, r: 28 },
        look: 'vraget-wreck',
        da: { goal: 'Sejl nord om vraget med god afstand' },
        en: { goal: 'Sail north of the wreck, well clear of it' },
        cards: [
          {
            lights: ['Fl(2)5s'],
            strip: false,
            buoy: true,
            answer: 1,
            da: { title: 'Den sidste', text: ['Hvad er det for et mærke?'],
              options: ['Midtfarvandsmærke', 'Isoleret fare', 'Østkardinal', 'Specialmærke'],
              why: ['Nej. Det har ét langt blink eller isofase. Prøv igen.', 'Rigtigt. To hvide blink, ligesom de to kugler.', 'Nej. Østkardinalen har 3 hurtige blink. Tæl igen.', 'Nej. Specialmærket har gult lys. Prøv igen.'] },
            en: { title: 'The last one', text: ['What kind of mark is this?'],
              options: ['Safe water mark', 'Isolated danger', 'East cardinal', 'Special mark'],
              why: ['No. That has one long flash or isophase. Try again.', 'Correct. Two white flashes, like the two balls.', 'No. The east mark has 3 quick flashes. Count again.', 'No. The special mark has a yellow light. Try again.'] },
          },
          {
            lights: ['LFl.10s', 'Fl(2)5s', 'Fl.Y.4s', 'Al.Bu.Y.3s'],
            buoy: true,
            da: { title: 'Det har du lært', text: [
              'Ét langt hvidt blink eller isofase: midtfarvand. To hvide blink: isoleret fare.',
              'Gult lys: specialafmærkning. Blåt og gult skiftevis: nyt vrag.',
            ], captions: ['Midtfarv.', 'Fare', 'Special', 'Vrag'] },
            en: { title: 'What you have learned', text: [
              'One long white flash or isophase: safe water. Two white flashes: isolated danger.',
              'Yellow light: special mark. Blue and yellow in turn: new wreck.',
            ], captions: ['Safe water', 'Danger', 'Special', 'Wreck'] },
          },
        ],
      },
    ],
  },
  {
    id: 'vinkelfyr',
    lesson: 'fyr',
    part: 5,
    night: true,
    show: ['compass', 'minimap'],
    start: { x: 165, z: 1255, heading: 85 },
    da: { title: 'Vinkelfyr', text: 'Ét fyr, tre farver: hold dig i det hvide' },
    en: { title: 'Sector lights', text: 'One light, three colours: stay in the white' },
    steps: [
      {
        cards: [
          {
            drawings: ['sector'],
            look: 'sydostloebet-vinkelfyr',
            da: { title: 'Ét fyr med tre farver', text: [
              'Et vinkelfyr lyser med forskellig farve i hver retning. Farven fortæller, hvor du er.',
              'I den hvide vinkel er der sikkert vand. Når du sejler ind mod fyret, er der som regel rødt om bagbord og grønt om styrbord.',
              'På søkortet er vinklerne tegnet med stiplede linjer.',
              'Tryk på øjet ved målet, mens du sejler, så bliver kameraet ved med at vise fyret, selv om båden drejer.',
            ] },
            en: { title: 'One light with three colours', text: [
              'A sector light shows a different colour in each direction. The colour tells you where you are.',
              'In the white sector the water is safe. When you sail in towards the light, there is usually red to port and green to starboard.',
              'On the chart the sectors are drawn with dashed lines.',
              'Press the eye by the goal while you sail, and the camera keeps showing the light even when the boat turns.',
            ] },
          },
          {
            drawings: ['sector-red'],
            answer: 1,
            da: { title: 'Du ser rødt', text: ['Fyret forude på kysten er Iso.WRG.4s. Herfra er det rødt. Hvilken vej skal du dreje for at komme ind i den hvide vinkel?'],
              options: ['Til bagbord (venstre)', 'Til styrbord (højre)'],
              why: ['Nej. Du er allerede for langt til bagbord. Prøv igen.', 'Rigtigt. Rødt ligger om bagbord, så den hvide vinkel er til højre for dig.'] },
            en: { title: 'You see red', text: ['The light ahead on the coast is Iso.WRG.4s. From here it is red. Which way do you turn to get into the white sector?'],
              options: ['To port (left)', 'To starboard (right)'],
              why: ['No. You are already too far to port. Try again.', 'Correct. Red lies to port, so the white sector is to your right.'] },
          },
        ],
      },
      {
        until: { sector: 'sydostloebet-vinkelfyr', colour: 'W', hold: 2 },
        da: { goal: 'Drej til styrbord, og sejl frem, til fyret bliver hvidt' },
        en: { goal: 'Turn to starboard and sail on until the light turns white' },
        cards: [
          {
            drawings: ['sector-white'],
            look: 'sydostloebet-vinkelfyr',
            da: { title: 'Nu er det hvidt', text: [
              'Du er i den hvide vinkel. Drej op mod fyret, og hold det hvidt.',
              'Bliver det rødt, så drej til styrbord. Bliver det grønt, så drej til bagbord.',
            ] },
            en: { title: 'Now it is white', text: [
              'You are in the white sector. Turn towards the light and keep it white.',
              'If it turns red, turn to starboard. If it turns green, turn to port.',
            ] },
          },
        ],
      },
      {
        at: { x: 500, z: 1282, r: 45, hidden: true },
        sector: 'sydostloebet-vinkelfyr',
        da: { goal: 'Sejl mod fyret, og hold det hvidt' },
        en: { goal: 'Sail towards the light and keep it white' },
        cards: [
          {
            drawings: ['sector-green'],
            answer: 0,
            da: { title: 'Prøv selv', text: ['Du sejler ind mod et vinkelfyr, og det skifter fra hvidt til grønt. Hvad gør du?'],
              options: ['Drejer til bagbord (venstre)', 'Drejer til styrbord (højre)', 'Fortsætter ligeud'],
              why: ['Rigtigt. Du er kommet for langt til styrbord, så du drejer til bagbord, til det er hvidt igen.', 'Nej. Så kommer du endnu længere ind i det grønne. Prøv igen.', 'Nej. Uden for den hvide vinkel kan der være grunde. Prøv igen.'] },
            en: { title: 'Try it', text: ['You are sailing in towards a sector light, and it changes from white to green. What do you do?'],
              options: ['Turn to port (left)', 'Turn to starboard (right)', 'Carry straight on'],
              why: ['Correct. You have come too far to starboard, so you turn to port until it is white again.', 'No. That takes you further into the green. Try again.', 'No. There can be shoals outside the white sector. Try again.'] },
          },
          {
            drawings: ['sector'],
            da: { title: 'Det har du lært', text: [
              'Hvidt: du er i det sikre vand.',
              'Rødt på vej ind: drej til styrbord. Grønt: drej til bagbord.',
              'Overgangen mellem to farver er skarp. Den kan også vise dig, hvor du er på søkortet.',
              'Se altid i søkortet, hvad vinklerne dækker. Det kan være anderledes ved nogle fyr.',
            ] },
            en: { title: 'What you have learned', text: [
              'White: you are in the safe water.',
              'Red on the way in: turn to starboard. Green: turn to port.',
              'The change between two colours is sharp. It can also show you where you are on the chart.',
              'Always check on the chart what the sectors cover. It can be different at some lights.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'ledefyr',
    lesson: 'fyr',
    part: 6,
    night: true,
    show: ['compass', 'minimap'],
    start: { x: 235, z: 1195, heading: 20 },
    da: { title: 'Ledefyr', text: 'To fyr overet viser vej gennem løbet' },
    en: { title: 'Leading lights', text: 'Two lights in line show the way through the channel' },
    steps: [
      {
        cards: [
          {
            drawings: ['leading-line'],
            da: { title: 'To fyr overet', text: [
              'Ledefyr virker som båker, bare med lys. Forfyret er det nærmeste og sidder lavest. Bagfyret er længere væk og sidder højest.',
              'Står de lodret over hinanden, er du på ledelinjen.',
            ] },
            en: { title: 'Two lights in line', text: [
              'Leading lights work like leading beacons, only with lights. The front light is the nearer one and the lower one. The rear light is further away and higher.',
              'When they are straight above each other, you are on the leading line.',
            ] },
          },
          {
            lights: ['Iso.2s', 'Iso.4s'],
            da: { title: 'Sådan kender du dem', text: [
              'Her er forfyret Iso.2s og bagfyret Iso.4s. Forfyret skifter altså dobbelt så hurtigt.',
              'Sejl mod nord til den grønne søjle ved indsejlingen til Båkeløbet.',
            ], captions: ['Forfyr', 'Bagfyr'] },
            en: { title: 'How to know them', text: [
              'Here the front light is Iso.2s and the rear light Iso.4s. So the front light changes twice as fast.',
              'Sail north to the green column at the entrance of Båkeløbet.',
            ], captions: ['Front', 'Rear'] },
          },
        ],
      },
      {
        at: { x: 255, z: 1125, r: 20 },
        da: { goal: 'Sejl mod nord til den grønne søjle' },
        en: { goal: 'Sail north to the green column' },
        cards: [
          {
            drawings: ['leading-left'],
            look: 'baakeloebet-1-front',
            da: { title: 'Find de to fyr', text: [
              'Mod østnordøst står de to ledefyr. Lige nu står det laveste til venstre for det højeste. Du er altså ikke på ledelinjen endnu.',
              'Sejl videre mod nord, og hold øje med dem. De nærmer sig hinanden, til de står lodret over hinanden.',
              'Til venstre for dem ses også Båkeflak Fyr. Det er Oc.8s og hører ikke til ledelinjen.',
            ] },
            en: { title: 'Find the two lights', text: [
              'To the east-north-east are the two leading lights. Right now the lower one is to the left of the higher one. So you are not on the leading line yet.',
              'Sail on to the north and watch them. They close up until they are straight above each other.',
              'To the left of them you can also see Båkeflak lighthouse. It is Oc.8s and does not belong to the leading line.',
            ] },
          },
        ],
      },
      {
        at: { x: 262, z: 1089, r: 60, inLine: 'baakeloebet-1' },
        look: 'baakeloebet-1-front',
        da: { goal: 'Sejl mod nord, til de to fyr står overet' },
        en: { goal: 'Sail north until the two lights are in line' },
        cards: [
          {
            drawings: ['leading-line'],
            look: 'baakeloebet-1-front',
            da: { title: 'Drej nu', text: [
              'De to fyr står overet, så du er på ledelinjen. Drej til styrbord, til stævnen peger lige mod dem. En stor pil viser vejen.',
              'Løbet er smalt, og der er ingen bøjer. Tag farten af, og hold de to fyr over hinanden.',
            ] },
            en: { title: 'Turn now', text: [
              'The two lights are in line, so you are on the leading line. Turn to starboard until the bow points straight at them. A big arrow shows the way.',
              'The channel is narrow and has no buoys. Slow down and keep the two lights above each other.',
            ] },
          },
          {
            drawings: ['leading-right'],
            answer: 1,
            da: { title: 'Prøv selv', text: ['Du sejler mod fyrene gennem løbet, og så ser du dem sådan her, med det laveste til højre. Hvilken vej drejer du?'],
              options: ['Til bagbord (venstre)', 'Til styrbord (højre)'],
              why: ['Nej. Så kommer du længere væk fra linjen. Prøv igen.', 'Rigtigt. Drej hen mod forfyret, det laveste. Det er samme regel som ved båker.'] },
            en: { title: 'Try it', text: ['You are sailing towards the lights through the channel, and then you see them like this, with the lower one to the right. Which way do you turn?'],
              options: ['To port (left)', 'To starboard (right)'],
              why: ['No. That takes you further away from the line. Try again.', 'Correct. Turn towards the front light, the lower one. It is the same rule as for beacons.'] },
          },
        ],
      },
      {
        at: { x: 475, z: 983, r: 24, hidden: true },
        line: 'baakeloebet-1',
        da: { goal: 'Hold de to fyr overet gennem løbet' },
        en: { goal: 'Keep the two lights in line through the channel' },
        cards: [
          {
            drawings: ['leading-right'],
            look: 'baakeloebet-2-front',
            da: { title: 'Et nyt par ledefyr', text: [
              'Lidt længere fremme drejer løbet mod nord, og et nyt par ledefyr tager over.',
              'Lige nu står det laveste til højre for det højeste. Du er ikke nået hen til den nye linje endnu.',
              'Sejl ligeud, og hold øje med det nye par. Drej først, når de står overet.',
            ] },
            en: { title: 'A new pair of leading lights', text: [
              'A little further on the channel turns north, and a new pair of leading lights takes over.',
              'Right now the lower one is to the right of the higher one. You have not reached the new line yet.',
              'Sail straight on and watch the new pair. Do not turn until they are in line.',
            ] },
          },
        ],
      },
      {
        at: { x: 520, z: 960, r: 60, hidden: true, inLine: 'baakeloebet-2' },
        look: 'baakeloebet-2-front',
        da: { goal: 'Sejl ligeud, til de to nye fyr står overet' },
        en: { goal: 'Sail straight on until the two new lights are in line' },
        cards: [
          {
            drawings: ['leading-line'],
            look: 'baakeloebet-2-front',
            da: { title: 'Drej nu', text: [
              'De to nye fyr står overet, så du er på den nye ledelinje.',
              'Drej til bagbord, til stævnen peger lige mod dem, og hold dem overet.',
            ] },
            en: { title: 'Turn now', text: [
              'The two new lights are in line, so you are on the new leading line.',
              'Turn to port until the bow points straight at them, and keep them in line.',
            ] },
          },
          {
            drawings: ['leading-left'],
            answer: 0,
            da: { title: 'Prøv selv', text: ['Hvis du drejer lidt for sent, kommer du forbi linjen. Du sejler nu mod fyrene og ser dem sådan her. Hvilken vej drejer du?'],
              options: ['Til bagbord (venstre)', 'Til styrbord (højre)'],
              why: ['Rigtigt. Forfyret står til venstre, så du drejer til bagbord, til de er overet igen.', 'Nej. Drej hen mod forfyret, det laveste. Prøv igen.'] },
            en: { title: 'Try it', text: ['If you turn a little too late, you pass the line. You are now sailing towards the lights and see them like this. Which way do you turn?'],
              options: ['To port (left)', 'To starboard (right)'],
              why: ['Correct. The front light is to the left, so you turn to port until they are in line again.', 'No. Turn towards the front light, the lower one. Try again.'] },
          },
        ],
      },
      {
        at: { x: 630, z: 650, r: 30, hidden: true },
        line: 'baakeloebet-2',
        da: { goal: 'Drej til bagbord mod de to nye fyr, og hold dem overet' },
        en: { goal: 'Turn to port towards the two new lights and keep them in line' },
        cards: [
          {
            drawings: ['leading-line', 'sector-white', 'clock'],
            da: { title: 'Så kan du sejle om natten', text: [
              'Ledefyr: hold dem overet, og drej hen mod det laveste.',
              'Vinkelfyr: hold dig i det hvide.',
              'Bøjer: rød og grøn som om dagen, Fl(2+1) er skillemærker, og hvide hurtige blink er kardinalmærker.',
              'Tæl altid karakteren, og find den i søkortet.',
            ], captions: ['Ledefyr', 'Vinkelfyr', 'Kardinal'] },
            en: { title: 'Now you can sail at night', text: [
              'Leading lights: keep them in line and turn towards the lower one.',
              'Sector lights: stay in the white.',
              'Buoys: red and green as by day, Fl(2+1) is a preferred channel mark, and white quick flashes are cardinal marks.',
              'Always time the characteristic and find it on the chart.',
            ], captions: ['Leading', 'Sector', 'Cardinal'] },
          },
        ],
      },
    ],
  },
  // ---------- Skibe: lanterner og dagsignaler (the ships are in js/lesson-ships.js) ----------
  {
    id: 'lanterner',
    lesson: 'skibe',
    part: 1,
    show: ['compass', 'minimap'],
    start: { x: 1050, z: 1900, heading: 270 },
    da: { title: 'Lanterner', text: 'Toplys, sidelys og agterlys: hvilken vej sejler skibet?' },
    en: { title: 'Lights', text: 'Masthead light, sidelights and sternlight: which way is the ship going?' },
    steps: [
      {
        cards: [
          {
            drawings: ['ship-sectors'],
            da: { title: 'Et skibs lanterner', text: [
              'Fra solnedgang til solopgang viser et skib lanterner. Hver lanterne lyser kun i en bestemt vinkel.',
              'Sidelys: rødt om bagbord og grønt om styrbord, 112,5° til hver side.',
              'Toplys: hvidt og højt oppe, 225° fremad. Agterlys: hvidt, 135° agterud.',
              'Derfor kan du se på lysene, hvordan skibet vender.',
            ] },
            en: { title: 'The lights of a ship', text: [
              'From sunset to sunrise a ship shows lights. Each light can only be seen within a certain angle.',
              'Sidelights: red on the port side and green on the starboard side, 112.5° each.',
              'Masthead light: white and high up, 225° ahead. Sternlight: white, 135° astern.',
              'So the lights tell you which way the ship is facing.',
            ] },
          },
          {
            view: 'frida',
            da: { title: 'Kystskibet Frida', text: [
              'Her er Frida i kikkerten. Hun er 45 m lang og ligger stille, men er ikke for anker.',
              'Lige nu er det dag. Se, hvad der sker, når det bliver nat.',
            ] },
            en: { title: 'The coaster Frida', text: [
              'Here is Frida through the binoculars. She is 45 m long and lies still, but is not at anchor.',
              'It is day now. See what happens when night falls.',
            ] },
          },
          {
            view: 'frida',
            night: true,
            da: { title: 'Rødt og grønt på samme tid', text: [
              'Nu ser du begge sidelys og toplyset over dem. Så vender skibet stævnen lige mod dig.',
              'Et skib, der ligger stille uden at være for anker, viser de samme lys, som når det sejler.',
              'Sejl nu rundt om Frida, og se, hvordan lysene skifter.',
            ] },
            en: { title: 'Red and green at the same time', text: [
              'Now you see both sidelights and the masthead light above them. So the ship points straight at you.',
              'A ship that lies still without being at anchor shows the same lights as when it is sailing.',
              'Now sail round Frida and see how the lights change.',
            ] },
          },
        ],
      },
      {
        at: { x: 800, z: 2030, r: 22 },
        look: 'frida',
        da: { goal: 'Sejl til den grønne søjle, og se, hvordan lysene skifter' },
        en: { goal: 'Sail to the green column and see how the lights change' },
        cards: [
          {
            view: 'frida',
            answer: 1,
            da: { title: 'Prøv selv', text: ['Nu ser du toplyset og et grønt lys. Hvilken side af Frida ser du?'],
              options: ['Bagbord side', 'Styrbord side'],
              why: ['Nej. Bagbord sidelys er rødt. Prøv igen.', 'Rigtigt. Grønt er styrbord. Det røde lys er skjult på den anden side.'] },
            en: { title: 'Try it', text: ['Now you see the masthead light and a green light. Which side of Frida do you see?'],
              options: ['Port side', 'Starboard side'],
              why: ['No. The port sidelight is red. Try again.', 'Correct. Green is starboard. The red light is hidden on the other side.'] },
          },
        ],
      },
      {
        at: { x: 655, z: 1900, r: 22 },
        look: 'frida',
        da: { goal: 'Sejl om bag Frida til den grønne søjle' },
        en: { goal: 'Sail round behind Frida to the green column' },
        cards: [
          {
            view: 'frida',
            da: { title: 'Kun ét hvidt lys', text: [
              'Agterfra ser du kun agterlyset. Toplyset og sidelysene kan ikke ses herfra.',
              'Man ser aldrig toplys og agterlys på samme tid: 225° og 135° er tilsammen 360°, hele vejen rundt.',
            ] },
            en: { title: 'Only one white light', text: [
              'From astern you only see the sternlight. The masthead light and the sidelights cannot be seen from here.',
              'You never see masthead light and sternlight at the same time: 225° and 135° make 360°, all the way round.',
            ] },
          },
        ],
      },
      {
        at: { x: 800, z: 1770, r: 22 },
        look: 'frida',
        da: { goal: 'Sejl videre rundt til den sidste side' },
        en: { goal: 'Sail on round to the last side' },
        cards: [
          {
            view: 'frida',
            da: { title: 'Bagbord side', text: [
              'Toplys og rødt sidelys: du ser skibets bagbord side.',
              'Ser du rødt, sejler skibet mod venstre, set fra dig. Ser du grønt, sejler det mod højre.',
              'Der ligger to skibe mere længere fremme. Sejl derhen.',
            ] },
            en: { title: 'The port side', text: [
              'Masthead light and red sidelight: you see the port side of the ship.',
              'If you see red, the ship is going to the left, seen from you. If you see green, it is going to the right.',
              'There are two more ships further on. Sail there.',
            ] },
          },
        ],
      },
      {
        at: { x: 560, z: 1720, r: 22 },
        look: 'karla',
        da: { goal: 'Sejl hen mod det næste skib' },
        en: { goal: 'Sail towards the next ship' },
        cards: [
          {
            view: 'karla',
            answer: 1,
            da: { title: 'Hvilken vej sejler det?', text: ['Se på lysene i kikkerten. Hvilken vej vil skibet sejle, set fra dig?'],
              options: ['Mod venstre', 'Mod højre', 'Lige mod dig'],
              why: ['Nej. Så ville du se det røde sidelys. Prøv igen.', 'Rigtigt. Du ser det grønne sidelys, altså styrbord side. Se selv, nu sejler det.', 'Nej. Så ville du se både rødt og grønt. Prøv igen.'] },
            en: { title: 'Which way is it going?', text: ['Look at the lights in the binoculars. Which way will the ship go, seen from you?'],
              options: ['To the left', 'To the right', 'Straight at you'],
              why: ['No. Then you would see the red sidelight. Try again.', 'Correct. You see the green sidelight, so it is the starboard side. See for yourself, now it is moving.', 'No. Then you would see both red and green. Try again.'] },
          },
        ],
      },
      {
        at: { x: 435, z: 1880, r: 22 },
        look: 'olga',
        da: { goal: 'Sejl hen mod det sidste skib' },
        en: { goal: 'Sail towards the last ship' },
        cards: [
          {
            view: 'olga',
            answer: 2,
            da: { title: 'Prøv igen', text: ['Du ser kun ét hvidt lys. Hvad er det mest sandsynligt?'],
              options: ['Et skib på vej mod dig', 'Et skib på vej forbi', 'Et skib set agterfra'],
              why: ['Nej. Så ville du se rødt, grønt og toplys. Prøv igen.', 'Nej. Så ville du se et sidelys og et toplys. Prøv igen.', 'Rigtigt. Det er agterlyset, og skibet sejler væk fra dig. Indhenter du det, er du den overhalende, og så er det dig, der skal vige.'] },
            en: { title: 'Try again', text: ['You see only one white light. What is it most likely to be?'],
              options: ['A ship coming towards you', 'A ship passing by', 'A ship seen from astern'],
              why: ['No. Then you would see red, green and a masthead light. Try again.', 'No. Then you would see a sidelight and a masthead light. Try again.', 'Correct. It is the sternlight, and the ship is going away from you. If you catch up with it you are overtaking, and then you must keep out of the way.'] },
          },
          {
            drawings: ['ship-sectors'],
            da: { title: 'Det har du lært', text: [
              'Rødt og grønt: skibet kommer lige mod dig.',
              'Kun rødt: du ser bagbord side. Kun grønt: du ser styrbord side.',
              'Kun ét hvidt: du ser det som regel agterfra.',
            ] },
            en: { title: 'What you have learned', text: [
              'Red and green: the ship is coming straight at you.',
              'Only red: you see the port side. Only green: you see the starboard side.',
              'Only one white: you usually see it from astern.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'motor-og-sejl',
    lesson: 'skibe',
    part: 2,
    night: true,
    show: ['compass', 'minimap'],
    start: { x: 330, z: 2080, heading: 265 },
    da: { title: 'Motor eller sejl', text: 'Et eller to toplys, sejlskibe og sejlskib for motor' },
    en: { title: 'Power or sail', text: 'One or two masthead lights, sailing vessels, and sail with engine' },
    steps: [
      {
        cards: [
          {
            view: 'nordhav',
            night: false,
            da: { title: 'Et stort maskindrevet skib', text: [
              'Nordhav er 110 m lang. Et almindeligt maskindrevet skib viser ikke noget dagsignal, når det sejler.',
              'Om natten er der til gengæld forskel på store og små skibe.',
            ] },
            en: { title: 'A big power-driven vessel', text: [
              'Nordhav is 110 m long. An ordinary power-driven vessel shows no day shape when it is sailing.',
              'At night, though, there is a difference between big and small ships.',
            ] },
          },
          {
            view: 'nordhav',
            night: true,
            da: { title: 'To toplys', text: [
              'Er skibet 50 m eller længere, skal det have to toplys. Det agterste sidder højest.',
              'Er det under 50 m, er ét toplys nok, men det må godt have to.',
            ] },
            en: { title: 'Two masthead lights', text: [
              'A ship of 50 m or more must have two masthead lights. The after one is the higher.',
              'Under 50 m one masthead light is enough, but it may have two.',
            ] },
          },
          {
            view: 'nordhav',
            answer: 0,
            da: { title: 'Prøv selv', text: ['Toplysene kan ses, længe før sidelysene. Det laveste er til venstre, og det højeste er til højre. Hvilken vej sejler skibet?'],
              options: ['Mod venstre', 'Mod højre'],
              why: ['Rigtigt. Det forreste toplys er det laveste, så stævnen er til venstre. Det røde sidelys passer med det.', 'Nej. Det højeste toplys sidder agter. Prøv igen.'] },
            en: { title: 'Try it', text: ['The masthead lights can be seen long before the sidelights. The lower one is to the left and the higher one to the right. Which way is the ship going?'],
              options: ['To the left', 'To the right'],
              why: ['Correct. The forward masthead light is the lower one, so the bow is to the left. The red sidelight agrees.', 'No. The higher masthead light is aft. Try again.'] },
          },
        ],
      },
      {
        at: { x: 75, z: 1890, r: 22 },
        look: 'havblik',
        da: { goal: 'Sejl agten om Nordhav til den grønne søjle' },
        en: { goal: 'Sail astern of Nordhav to the green column' },
        cards: [
          {
            view: 'havblik',
            answer: 1,
            da: { title: 'Hvad er det for et skib?', text: ['Du ser et grønt sidelys, men ikke noget toplys. Hvad er det?'],
              options: ['Et maskindrevet skib', 'Et sejlskib'],
              why: ['Nej. Et maskindrevet skib har toplys. Prøv igen.', 'Rigtigt. Et sejlskib viser sidelys og agterlys, men ikke toplys.'] },
            en: { title: 'What kind of vessel is it?', text: ['You see a green sidelight but no masthead light. What is it?'],
              options: ['A power-driven vessel', 'A sailing vessel'],
              why: ['No. A power-driven vessel has a masthead light. Try again.', 'Correct. A sailing vessel shows sidelights and a sternlight, but no masthead light.'] },
          },
          {
            view: 'havblik',
            night: false,
            da: { title: 'Sejlbåden Havblik', text: [
              'Her er hun om dagen. Et sejlskib under sejl har ikke noget dagsignal. Man kan jo se sejlene.',
              'Er sejlbåden under 20 m, må sidelys og agterlys sidde samlet i én lanterne i mastetoppen.',
            ] },
            en: { title: 'The sailing boat Havblik', text: [
              'Here she is by day. A vessel under sail has no day shape. You can see the sails.',
              'If the sailing boat is under 20 m, the sidelights and sternlight may be combined in one lantern at the masthead.',
            ] },
          },
        ],
      },
      {
        at: { x: -60, z: 2040, r: 22 },
        look: 'solvej',
        da: { goal: 'Sejl hen mod den næste sejlbåd' },
        en: { goal: 'Sail towards the next sailing boat' },
        cards: [
          {
            view: 'solvej',
            answer: 1,
            da: { title: 'En sort kegle', text: ['Solvej har sejl oppe. Men foran masten hænger en sort kegle med spidsen nedad. Hvad betyder den?'],
              options: ['Hun ligger for anker', 'Hun bruger også motor', 'Hun fisker'],
              why: ['Nej. Så ville det være en kugle, og sejlene ville være nede. Prøv igen.', 'Rigtigt. Med motoren i gang er hun et maskindrevet skib, også selv om sejlene er oppe. Så skal hun også vige som et maskindrevet skib.', 'Nej. Et fiskeskib viser to kegler med spidserne mod hinanden. Prøv igen.'] },
            en: { title: 'A black cone', text: ['Solvej has a sail up. But in front of the mast hangs a black cone, point down. What does it mean?'],
              options: ['She is at anchor', 'She is also using her engine', 'She is fishing'],
              why: ['No. That would be a ball, and the sails would be down. Try again.', 'Correct. With the engine running she is a power-driven vessel, even with the sails up. So she must also give way like one.', 'No. A fishing vessel shows two cones with their points together. Try again.'] },
          },
          {
            view: 'solvej',
            night: true,
            da: { title: 'Samme båd om natten', text: [
              'Nu viser hun toplys sammen med sidelyset. Du kan altså kende forskel på toplyset.',
              'Toplys betyder motor. Intet toplys betyder sejl.',
            ] },
            en: { title: 'The same boat at night', text: [
              'Now she shows a masthead light together with the sidelight. So the masthead light tells the difference.',
              'Masthead light means engine. No masthead light means sail.',
            ] },
          },
        ],
      },
      {
        at: { x: -230, z: 1890, r: 22 },
        look: 'smut',
        da: { goal: 'Sejl hen mod den lille båd' },
        en: { goal: 'Sail towards the small boat' },
        cards: [
          {
            view: 'smut',
            answer: 2,
            da: { title: 'Prøv selv', text: ['Rødt, grønt og et hvidt lys over. Hvad ser du?'],
              options: ['Et sejlskib på vej mod dig', 'Et maskindrevet skib på vej væk', 'Et maskindrevet skib på vej mod dig'],
              why: ['Nej. Et sejlskib har ikke det hvide lys over sidelysene. Prøv igen.', 'Nej. Så kunne du ikke se sidelysene. Prøv igen.', 'Rigtigt. Rødt og grønt på samme tid: den kommer lige mod dig. Det hvide lys over: den sejler for motor.'] },
            en: { title: 'Try it', text: ['Red, green and a white light above. What do you see?'],
              options: ['A sailing vessel coming towards you', 'A power-driven vessel going away', 'A power-driven vessel coming towards you'],
              why: ['No. A sailing vessel does not have the white light above the sidelights. Try again.', 'No. Then you could not see the sidelights. Try again.', 'Correct. Red and green at the same time: it is coming straight at you. The white light above: it is under power.'] },
          },
          {
            view: 'smut',
            night: false,
            da: { title: 'Små motorbåde', text: [
              'Smut er 8 m lang. Under 12 m må en motorbåd nøjes med sidelys og ét hvidt lys, der kan ses hele vejen rundt.',
              'Det hvide lys gør det ud for både toplys og agterlys.',
            ] },
            en: { title: 'Small motorboats', text: [
              'Smut is 8 m long. Under 12 m a motorboat may make do with sidelights and one white light that can be seen all the way round.',
              'The white light does the work of both masthead light and sternlight.',
            ] },
          },
          {
            drawings: ['shapes:cone-down', 'ship-sectors'],
            da: { title: 'Det har du lært', text: [
              'Toplys: maskindrevet skib. Intet toplys: sejlskib.',
              'To toplys: det forreste er lavest og viser, hvilken vej skibet sejler.',
              'Kegle med spidsen nedad: sejlskib, der også bruger motor.',
            ], captions: ['Sejl og motor', 'Lanterner'] },
            en: { title: 'What you have learned', text: [
              'Masthead light: power-driven vessel. No masthead light: sailing vessel.',
              'Two masthead lights: the forward one is lower and shows which way the ship is going.',
              'Cone, point down: a sailing vessel that is also using her engine.',
            ], captions: ['Sail and engine', 'Lights'] },
          },
        ],
      },
    ],
  },
  {
    id: 'fiskeri-og-anker',
    lesson: 'skibe',
    part: 3,
    show: ['compass', 'minimap'],
    start: { x: -400, z: 2080, heading: 247 },
    da: { title: 'Fiskeskibe og ankerliggere', text: 'Kegler, kugler og lys, der ses hele vejen rundt' },
    en: { title: 'Fishing and anchored vessels', text: 'Cones, balls and all-round lights' },
    steps: [
      {
        cards: [
          {
            view: 'havoern',
            answer: 0,
            da: { title: 'To kegler', text: ['I masten hænger to sorte kegler med spidserne mod hinanden, som et timeglas. Hvad er det for et skib?'],
              options: ['Et fiskeskib, der fisker', 'Et sejlskib for motor', 'Et skib for anker'],
              why: ['Rigtigt. Skibet er i gang med at fiske med redskaber, så det har svært ved at vige. Hold godt klar.', 'Nej. Det viser én kegle med spidsen nedad. Prøv igen.', 'Nej. Det viser en kugle. Prøv igen.'] },
            en: { title: 'Two cones', text: ['In the mast hang two black cones with their points together, like an hourglass. What kind of vessel is it?'],
              options: ['A vessel engaged in fishing', 'A sailing vessel using her engine', 'A vessel at anchor'],
              why: ['Correct. She is fishing with gear out, so it is hard for her to give way. Keep well clear.', 'No. That is one cone, point down. Try again.', 'No. That is a ball. Try again.'] },
          },
          {
            view: 'havoern',
            night: true,
            da: { title: 'Grønt over hvidt: trawler', text: [
              'Om natten viser en trawler grønt over hvidt. De to lys kan ses hele vejen rundt.',
              'Når den sejler, viser den også sidelys og agterlys.',
              'Trawlen slæber langt bagefter, så gå ikke tæt agten om.',
            ] },
            en: { title: 'Green over white: trawler', text: [
              'At night a trawler shows green over white. The two lights can be seen all the way round.',
              'When she is making way she also shows sidelights and a sternlight.',
              'The trawl drags far behind, so do not pass close astern.',
            ] },
          },
        ],
      },
      {
        at: { x: -540, z: 1890, r: 22 },
        look: 'soerine',
        da: { goal: 'Sejl mod nordvest til det næste fiskeskib' },
        en: { goal: 'Sail north-west to the next fishing vessel' },
        cards: [
          {
            view: 'soerine',
            answer: 1,
            da: { title: 'Rødt over hvidt', text: ['Her er det øverste lys rødt. Skibet fisker også. Hvad er forskellen?'],
              options: ['Det trawler også, bare den anden vej', 'Det fisker med andet end trawl, for eksempel garn', 'Det er færdigt med at fiske'],
              why: ['Nej. En trawler viser altid grønt over hvidt. Prøv igen.', 'Rigtigt. Rødt over hvidt er fiskeri med andet end trawl. Der kan stå garn og bøjer i nærheden.', 'Nej. Så ville det vise de samme lys som andre maskindrevne skibe. Prøv igen.'] },
            en: { title: 'Red over white', text: ['Here the upper light is red. This vessel is fishing too. What is the difference?'],
              options: ['She is also trawling, just the other way', 'She is fishing with something other than a trawl, such as nets', 'She has finished fishing'],
              why: ['No. A trawler always shows green over white. Try again.', 'Correct. Red over white is fishing with something other than a trawl. There may be nets and buoys nearby.', 'No. Then she would show the same lights as other power-driven vessels. Try again.'] },
          },
          {
            view: 'soerine',
            night: false,
            da: { title: 'Samme signal om dagen', text: [
              'Om dagen viser alle fiskeskibe, der fisker, de to kegler. Du kan altså ikke se på signalet, om det er trawl eller garn.',
              'Bag Sørine ligger bøjerne på hendes garn.',
            ] },
            en: { title: 'The same signal by day', text: [
              'By day all vessels engaged in fishing show the two cones. So the signal does not tell you whether it is a trawl or nets.',
              'Behind Sørine are the buoys on her nets.',
            ] },
          },
        ],
      },
      {
        at: { x: -740, z: 2050, r: 22 },
        look: 'baltica',
        da: { goal: 'Sejl mod sydvest til det store skib' },
        en: { goal: 'Sail south-west to the big ship' },
        cards: [
          {
            view: 'baltica',
            answer: 2,
            da: { title: 'Én sort kugle', text: ['Baltica har én sort kugle i forskibet. Hvad betyder den?'],
              options: ['Hun kan ikke styre', 'Hun er på grund', 'Hun ligger for anker'],
              why: ['Nej. Det er to kugler. Prøv igen.', 'Nej. Det er tre kugler. Prøv igen.', 'Rigtigt. Én kugle forude betyder, at skibet ligger for anker.'] },
            en: { title: 'One black ball', text: ['Baltica has one black ball in the forepart. What does it mean?'],
              options: ['She cannot steer', 'She is aground', 'She is at anchor'],
              why: ['No. That is two balls. Try again.', 'No. That is three balls. Try again.', 'Correct. One ball forward means that the ship is at anchor.'] },
          },
          {
            view: 'baltica',
            night: true,
            answer: 1,
            da: { title: 'To ankerlys', text: ['Et skib på 50 m eller mere viser to hvide lys, når det ligger for anker. Det forreste sidder højest, altså omvendt af toplys. Hvor er stævnen på Baltica?'],
              options: ['Til venstre', 'Til højre'],
              why: ['Nej. Til venstre er det laveste lys, og det sidder agter. Prøv igen.', 'Rigtigt. Det højeste ankerlys er forrest, og det er til højre. Der er ingen sidelys, for skibet sejler ikke.'] },
            en: { title: 'Two anchor lights', text: ['A ship of 50 m or more shows two white lights when at anchor. The forward one is the higher, the opposite of masthead lights. Where is the bow of Baltica?'],
              options: ['To the left', 'To the right'],
              why: ['No. To the left is the lower light, and that one is aft. Try again.', 'Correct. The higher anchor light is forward, and it is to the right. There are no sidelights, as the ship is not sailing.'] },
          },
        ],
      },
      {
        at: { x: -745, z: 1860, r: 22 },
        look: 'terna',
        da: { goal: 'Sejl mod nord til det enlige hvide lys' },
        en: { goal: 'Sail north to the single white light' },
        cards: [
          {
            view: 'terna',
            answer: 2,
            da: { title: 'Kun ét hvidt lys', text: ['Du ser ét hvidt lys og ikke andet. Hvad kan det være?'],
              options: ['Kun et skib set agterfra', 'Kun et skib for anker', 'Det kan være begge dele'],
              why: ['Næsten. Det kan også være noget andet. Prøv igen.', 'Næsten. Det kan også være noget andet. Prøv igen.', 'Rigtigt. Et agterlys og ankerlyset på et skib under 50 m ser ens ud. Hold øje med, om lyset flytter sig, og hold god afstand.'] },
            en: { title: 'Only one white light', text: ['You see one white light and nothing else. What can it be?'],
              options: ['Only a ship seen from astern', 'Only a ship at anchor', 'It can be either'],
              why: ['Almost. It can also be something else. Try again.', 'Almost. It can also be something else. Try again.', 'Correct. A sternlight and the anchor light of a ship under 50 m look the same. Watch whether the light moves, and keep a good distance.'] },
          },
          {
            view: 'terna',
            night: false,
            da: { title: 'En sejlbåd for anker', text: [
              'Det var Terna, der ligger for anker. Under 50 m er ét hvidt lys nok.',
              'Om dagen viser hun en sort kugle, ligesom de store skibe. Det skal du også huske på din egen båd.',
            ] },
            en: { title: 'A sailing boat at anchor', text: [
              'It was Terna, lying at anchor. Under 50 m one white light is enough.',
              'By day she shows a black ball, just like the big ships. Remember that on your own boat too.',
            ] },
          },
          {
            drawings: ['shapes:cone-down,cone-up', 'lamps:green,white', 'lamps:red,white', 'shapes:ball'],
            da: { title: 'Det har du lært', text: [
              'To kegler med spidserne sammen: et skib, der fisker.',
              'Grønt over hvidt: trawler. Rødt over hvidt: andet fiskeri.',
              'Én kugle: for anker. Om natten ét eller to hvide lys, det forreste højest.',
            ], captions: ['Fisker', 'Trawl', 'Andet', 'Anker'] },
            en: { title: 'What you have learned', text: [
              'Two cones with their points together: a vessel engaged in fishing.',
              'Green over white: trawler. Red over white: other fishing.',
              'One ball: at anchor. At night one or two white lights, the forward one higher.',
            ], captions: ['Fishing', 'Trawl', 'Other', 'Anchor'] },
          },
        ],
      },
    ],
  },
  {
    id: 'begraenset-manoevre',
    lesson: 'skibe',
    part: 4,
    show: ['compass', 'minimap'],
    start: { x: -930, z: 1720, heading: 242 },
    da: { title: 'Skibe, der ikke kan vige', text: 'Ikke under kommando, begrænset manøvreevne, dybgang og på grund' },
    en: { title: 'Ships that cannot give way', text: 'Not under command, restricted, constrained by draught and aground' },
    steps: [
      {
        cards: [
          {
            view: 'kirsten',
            answer: 1,
            da: { title: 'To sorte kugler', text: ['Kirsten viser to kugler over hinanden. Én kugle var et skib for anker. Hvad er to?'],
              options: ['Hun ligger for to ankre', 'Hun er ikke under kommando', 'Hun er på grund'],
              why: ['Nej. Et skib for anker viser altid kun én kugle. Prøv igen.', 'Rigtigt. Noget er gået galt, for eksempel roret eller motoren, så hun kan ikke vige for nogen.', 'Nej. Det er tre kugler. Prøv igen.'] },
            en: { title: 'Two black balls', text: ['Kirsten shows two balls, one above the other. One ball was a ship at anchor. What are two?'],
              options: ['She is lying to two anchors', 'She is not under command', 'She is aground'],
              why: ['No. A ship at anchor always shows just one ball. Try again.', 'Correct. Something has gone wrong, such as the rudder or the engine, so she cannot give way to anyone.', 'No. That is three balls. Try again.'] },
          },
          {
            view: 'kirsten',
            night: true,
            da: { title: 'To røde lys', text: [
              'Om natten viser hun to røde lys over hinanden, hele vejen rundt.',
              'Hun ligger stille i vandet. Gør hun fart, viser hun også sidelys og agterlys, men ikke toplys.',
              'Det er ikke et nødsignal. Hold godt klar af hende.',
            ] },
            en: { title: 'Two red lights', text: [
              'At night she shows two red lights, one above the other, all the way round.',
              'She lies still in the water. When making way she also shows sidelights and a sternlight, but no masthead light.',
              'It is not a distress signal. Keep well clear of her.',
            ] },
          },
        ],
      },
      {
        at: { x: -950, z: 1520, r: 22 },
        look: 'kabel',
        da: { goal: 'Sejl mod nord til det næste skib' },
        en: { goal: 'Sail north to the next ship' },
        cards: [
          {
            view: 'kabel',
            answer: 0,
            da: { title: 'Rødt, hvidt, rødt', text: ['Tre lys over hinanden: rødt, hvidt og rødt. Hvad fortæller de?'],
              options: ['Skibet er optaget af et arbejde og kan ikke vige', 'Skibet er ikke under kommando', 'Skibet fisker'],
              why: ['Rigtigt. Det kaldes begrænset manøvreevne. Lone lægger kabel på havbunden. Det kan også være dykkere eller uddybning.', 'Nej. Det er to røde lys. Prøv igen.', 'Nej. Det er grønt eller rødt over hvidt, kun to lys. Prøv igen.'] },
            en: { title: 'Red, white, red', text: ['Three lights, one above the other: red, white and red. What do they tell you?'],
              options: ['The ship is busy with work and cannot give way', 'The ship is not under command', 'The ship is fishing'],
              why: ['Correct. It is called restricted in her ability to manoeuvre. Lone is laying a cable on the seabed. It can also be divers or dredging.', 'No. That is two red lights. Try again.', 'No. That is green or red over white, only two lights. Try again.'] },
          },
          {
            view: 'kabel',
            night: false,
            da: { title: 'Kugle, diamant, kugle', text: [
              'Om dagen hænger der en kugle, en diamant og en kugle på samme måde som de tre lys.',
              'Lone ligger stille nu. Når hun gør fart, viser hun også toplys, sidelys og agterlys om natten.',
            ] },
            en: { title: 'Ball, diamond, ball', text: [
              'By day there are a ball, a diamond and a ball, arranged like the three lights.',
              'Lone is lying still now. When making way she also shows masthead lights, sidelights and a sternlight at night.',
            ] },
          },
        ],
      },
      {
        at: { x: -1205, z: 1640, r: 22 },
        look: 'atlantic',
        da: { goal: 'Sejl mellem de to skibe til den grønne søjle' },
        en: { goal: 'Sail between the two ships to the green column' },
        cards: [
          {
            view: 'atlantic',
            answer: 2,
            da: { title: 'En cylinder', text: ['Atlantic er tungt lastet og sejler i en smal, dyb rende. Over broen har hun en sort cylinder. Hvad betyder den?'],
              options: ['Hun er på grund', 'Hun slæber noget', 'Hun er hæmmet af sin dybgang'],
              why: ['Nej. Hun sejler, og på grund er tre kugler. Prøv igen.', 'Nej. Et langt slæb viser en diamant. Prøv igen.', 'Rigtigt. Hun stikker så dybt, at hun ikke kan dreje ud af renden. Undgå at komme i vejen for hende.'] },
            en: { title: 'A cylinder', text: ['Atlantic is heavily loaded and is sailing in a narrow, deep channel. Above the bridge she has a black cylinder. What does it mean?'],
              options: ['She is aground', 'She is towing something', 'She is constrained by her draught'],
              why: ['No. She is sailing, and aground is three balls. Try again.', 'No. A long tow shows a diamond. Try again.', 'Correct. She is so deep that she cannot turn out of the channel. Keep out of her way.'] },
          },
          {
            view: 'atlantic',
            night: true,
            da: { title: 'Tre røde lys', text: [
              'Om natten viser hun tre røde lys over hinanden sammen med de almindelige lys: to toplys, sidelys og agterlys.',
              'Husk forskellen: to røde kan ikke styre, tre røde kan ikke forlade det dybe vand.',
            ] },
            en: { title: 'Three red lights', text: [
              'At night she shows three red lights, one above the other, together with the ordinary lights: two masthead lights, sidelights and a sternlight.',
              'Remember the difference: two reds cannot steer, three reds cannot leave the deep water.',
            ] },
          },
        ],
      },
      {
        at: { x: -1235, z: 1850, r: 22 },
        look: 'marie',
        da: { goal: 'Sejl mod syd til det sidste skib' },
        en: { goal: 'Sail south to the last ship' },
        cards: [
          {
            view: 'marie',
            answer: 0,
            da: { title: 'Prøv selv', text: ['To røde lys over hinanden og to hvide ankerlys. Hvad er der sket med Marie?'],
              options: ['Hun er på grund', 'Hun er ikke under kommando', 'Hun ligger bare for anker'],
              why: ['Rigtigt. Ankerlys og to røde lys betyder på grund. Så er der lavt vand, hvor hun ligger. Sejl ikke derhen.', 'Nej. Så ville der ikke være ankerlys. Prøv igen.', 'Nej. Så ville der ikke være røde lys. Prøv igen.'] },
            en: { title: 'Try it', text: ['Two red lights, one above the other, and two white anchor lights. What has happened to Marie?'],
              options: ['She is aground', 'She is not under command', 'She is just at anchor'],
              why: ['Correct. Anchor lights and two red lights mean aground. So the water is shallow where she lies. Do not sail there.', 'No. Then there would be no anchor lights. Try again.', 'No. Then there would be no red lights. Try again.'] },
          },
          {
            view: 'marie',
            night: false,
            da: { title: 'Tre sorte kugler', text: ['Om dagen viser et skib på grund tre kugler over hinanden.'] },
            en: { title: 'Three black balls', text: ['By day a ship aground shows three balls, one above the other.'] },
          },
          {
            drawings: ['shapes:ball', 'shapes:ball,ball', 'shapes:ball,ball,ball', 'shapes:ball,diamond,ball'],
            da: { title: 'Tæl kuglerne', text: [
              'Én kugle: for anker. To: ikke under kommando. Tre: på grund.',
              'Kugle, diamant, kugle: begrænset manøvreevne. Cylinder: hæmmet af sin dybgang.',
              'Om natten: to røde, rødt-hvidt-rødt og tre røde.',
            ], captions: ['Anker', 'Kan ikke styre', 'På grund', 'Arbejder'] },
            en: { title: 'Count the balls', text: [
              'One ball: at anchor. Two: not under command. Three: aground.',
              'Ball, diamond, ball: restricted in her ability to manoeuvre. Cylinder: constrained by her draught.',
              'At night: two reds, red-white-red and three reds.',
            ], captions: ['Anchor', 'Cannot steer', 'Aground', 'Working'] },
          },
        ],
      },
    ],
  },
  {
    id: 'slaeb-og-uddybning',
    lesson: 'skibe',
    part: 5,
    show: ['compass', 'minimap'],
    start: { x: -1255, z: 2130, heading: 170 },
    da: { title: 'Slæb, lods og uddybning', text: 'Diamanter, lodsskib og den frie side ved uddybning' },
    en: { title: 'Towing, pilot and dredging', text: 'Diamonds, pilot vessel and the clear side of a dredger' },
    steps: [
      {
        cards: [
          {
            view: 'bjoern',
            da: { title: 'En diamant', text: [
              'Slæbebåden Bjørn viser en sort diamant. Det betyder, at slæbet er over 200 m langt.',
              'Længden måles fra slæbebådens agterende til agterenden af det sidste, der slæbes. Er slæbet kortere, er der ikke noget dagsignal.',
            ] },
            en: { title: 'A diamond', text: [
              'The tug Bjørn shows a black diamond. It means that the tow is more than 200 m long.',
              'The length is measured from the stern of the tug to the stern of the last thing towed. A shorter tow has no day shape.',
            ] },
          },
          {
            view: 'pram',
            answer: 1,
            da: { title: 'Og her er slæbet', text: ['Langt bagefter kommer prammen. Den viser også en diamant. Der er god plads mellem de to. Må du sejle ind imellem?'],
              options: ['Ja, hvis jeg skynder mig', 'Nej, aldrig'],
              why: ['Nej. Slæbelinen ligger lige i eller under vandet, hvor du ikke kan se den. Prøv igen.', 'Rigtigt. Slæbelinen hænger lige i eller under vandet. Gå altid uden om hele slæbet.'] },
            en: { title: 'And here is the tow', text: ['Far behind comes the barge. It shows a diamond too. There is plenty of room between the two. May you sail in between?'],
              options: ['Yes, if I hurry', 'No, never'],
              why: ['No. The tow line lies just at or under the surface, where you cannot see it. Try again.', 'Correct. The tow line hangs just at or under the surface. Always go round the whole tow.'] },
          },
          {
            view: 'bjoern',
            night: true,
            da: { title: 'Tre toplys', text: [
              'Om natten viser Bjørn tre toplys over hinanden, fordi slæbet er over 200 m. Er det kortere, er der to.',
              'Agter har slæbebåden et gult slæbelys over agterlyset. Det kan kun ses agterfra.',
            ] },
            en: { title: 'Three masthead lights', text: [
              'At night Bjørn shows three masthead lights in a vertical line, because the tow is more than 200 m. For a shorter tow there are two.',
              'Astern the tug has a yellow towing light above the sternlight. It can only be seen from astern.',
            ] },
          },
          {
            view: 'pram',
            study: 'bjoern',
            da: { title: 'Prammen er svær at se', text: [
              'Et skib, der slæbes, viser kun sidelys og agterlys. Det har ikke noget toplys.',
              'Ser du to eller tre toplys over hinanden, så led efter det, der kommer bagefter.',
            ] },
            en: { title: 'The barge is hard to see', text: [
              'A vessel being towed shows only sidelights and a sternlight. It has no masthead light.',
              'If you see two or three masthead lights in a vertical line, look for what comes behind.',
            ] },
          },
        ],
      },
      {
        at: { x: -930, z: 2190, r: 22 },
        look: 'lods',
        da: { goal: 'Sejl mod øst til den grønne søjle, nord om slæbet' },
        en: { goal: 'Sail east to the green column, north of the tow' },
        cards: [
          {
            view: 'lods',
            answer: 0,
            da: { title: 'Hvidt over rødt', text: ['Her er det hvide lys øverst og det røde under. Hvad er det?'],
              options: ['Et lodsskib', 'Et fiskeskib med garn', 'En trawler'],
              why: ['Rigtigt. Et lodsskib i tjeneste viser hvidt over rødt, og når det sejler, også sidelys og agterlys.', 'Nej. Det er omvendt: rødt over hvidt. Prøv igen.', 'Nej. Det er grønt over hvidt. Prøv igen.'] },
            en: { title: 'White over red', text: ['Here the white light is on top and the red one below. What is it?'],
              options: ['A pilot vessel', 'A fishing vessel with nets', 'A trawler'],
              why: ['Correct. A pilot vessel on duty shows white over red, and when under way also sidelights and a sternlight.', 'No. That is the other way round: red over white. Try again.', 'No. That is green over white. Try again.'] },
          },
          {
            view: 'lods',
            night: false,
            da: { title: 'Lodsskibet om dagen', text: [
              'Reglerne kræver ikke noget dagsignal af et lodsskib. Men der står ofte PILOT på siden.',
              'Det har ingen særlige rettigheder. Det skal vige efter de samme regler som andre maskindrevne skibe.',
            ] },
            en: { title: 'The pilot vessel by day', text: [
              'The rules require no day shape of a pilot vessel. But it often has PILOT written on its side.',
              'It has no special rights. It must give way by the same rules as other power-driven vessels.',
            ] },
          },
        ],
      },
      {
        at: { x: -715, z: 2200, r: 22 },
        look: 'graeveren',
        da: { goal: 'Sejl mod øst mod uddybningsfartøjet' },
        en: { goal: 'Sail east towards the dredger' },
        cards: [
          {
            view: 'graeveren',
            answer: 1,
            da: { title: 'Hvilken side er fri?', text: ['Kolding uddyber. Øverst hænger kugle, diamant, kugle. På den ene side er der to kugler og på den anden to diamanter. Hvor må du sejle forbi?'],
              options: ['Til venstre, ved de to kugler', 'Til højre, ved de to diamanter'],
              why: ['Nej. Kuglerne viser, hvor der er en hindring. Her ligger der rør i vandet. Prøv igen.', 'Rigtigt. To diamanter viser den side, hvor man kan passere.'] },
            en: { title: 'Which side is clear?', text: ['Kolding is dredging. At the top are ball, diamond, ball. On one side there are two balls and on the other two diamonds. Where may you pass?'],
              options: ['To the left, by the two balls', 'To the right, by the two diamonds'],
              why: ['No. The balls show where there is an obstruction. Here there are pipes in the water. Try again.', 'Correct. Two diamonds show the side where you can pass.'] },
          },
          {
            view: 'graeveren',
            night: true,
            da: { title: 'Samme signal om natten', text: [
              'Rødt-hvidt-rødt øverst: begrænset manøvreevne. To røde lys: hindring. To grønne lys: her kan du passere.',
              'Sejl forbi på den frie side.',
            ] },
            en: { title: 'The same signal at night', text: [
              'Red-white-red at the top: restricted in her ability to manoeuvre. Two red lights: obstruction. Two green lights: here you can pass.',
              'Sail past on the clear side.',
            ] },
          },
        ],
      },
      {
        at: { x: -570, z: 2255, r: 28, hidden: true },
        look: 'graeveren',
        wrong: {
          at: { x: -570, z: 2150, r: 45 },
          da: 'Du er på siden med de to røde lys. Her ligger der rør i vandet. Sejl tilbage, og gå forbi på siden med de to grønne.',
          en: 'You are on the side with the two red lights. There are pipes in the water here. Sail back and pass on the side with the two green ones.',
        },
        da: { goal: 'Sejl forbi på den side, hvor man kan passere' },
        en: { goal: 'Sail past on the side where you can pass' },
      },
      {
        at: { x: -420, z: 2230, r: 25 },
        da: { goal: 'Godt. Sejl videre mod øst til den grønne søjle' },
        en: { goal: 'Good. Sail on east to the green column' },
        cards: [
          {
            view: 'soeloeven',
            da: { title: 'Tre grønne lys', text: [
              'Langt mod øst ligger en minerydder. Den viser tre grønne lys: ét i mastetoppen og ét ved hver ende af råen.',
              'Der er miner i vandet. Kom aldrig nærmere end 1000 m.',
            ] },
            en: { title: 'Three green lights', text: [
              'Far to the east lies a vessel clearing mines. She shows three green lights: one at the masthead and one at each end of the yard.',
              'There are mines in the water. Never come closer than 1000 m.',
            ] },
          },
          {
            view: 'soeloeven',
            study: false, // she must be given 1000 m
            night: false,
            da: { title: 'Tre kugler i en trekant', text: [
              'Om dagen hænger der tre kugler de samme steder.',
              'Forveksl dem ikke med et skib på grund. Der hænger de tre kugler lige under hinanden.',
            ] },
            en: { title: 'Three balls in a triangle', text: [
              'By day three balls hang in the same places.',
              'Do not confuse them with a ship aground. There the three balls hang in a vertical line.',
            ] },
          },
          {
            drawings: ['lamps:red,white,red'],
            answer: 2,
            da: { title: 'Kan du huske dem?', text: ['Hvad betyder rødt-hvidt-rødt?'],
              options: ['På grund', 'Ikke under kommando', 'Begrænset manøvreevne', 'Hæmmet af sin dybgang'],
              why: ['Nej. Det er to røde lys og ankerlys. Prøv igen.', 'Nej. Det er to røde lys. Prøv igen.', 'Rigtigt. Skibet er i gang med et arbejde og kan ikke vige.', 'Nej. Det er tre røde lys. Prøv igen.'] },
            en: { title: 'Can you remember them?', text: ['What does red-white-red mean?'],
              options: ['Aground', 'Not under command', 'Restricted in her ability to manoeuvre', 'Constrained by her draught'],
              why: ['No. That is two red lights and anchor lights. Try again.', 'No. That is two red lights. Try again.', 'Correct. The ship is busy with work and cannot give way.', 'No. That is three red lights. Try again.'] },
          },
          {
            drawings: ['shapes:ball,ball'],
            answer: 1,
            da: { title: 'Og den her?', text: ['Et skib viser to kugler over hinanden. Hvad er det?'],
              options: ['For anker', 'Ikke under kommando', 'På grund', 'Et langt slæb'],
              why: ['Nej. Det er én kugle. Prøv igen.', 'Rigtigt. Skibet kan ikke vige, så hold klar.', 'Nej. Det er tre kugler. Prøv igen.', 'Nej. Det er en diamant. Prøv igen.'] },
            en: { title: 'And this one?', text: ['A ship shows two balls, one above the other. What is it?'],
              options: ['At anchor', 'Not under command', 'Aground', 'A long tow'],
              why: ['No. That is one ball. Try again.', 'Correct. The ship cannot give way, so keep clear.', 'No. That is three balls. Try again.', 'No. That is a diamond. Try again.'] },
          },
          {
            drawings: ['shapes:diamond', 'lamps:white,white,white', 'lamps:white,red', 'lamps:green,green'],
            da: { title: 'Nu kender du skibene', text: [
              'Diamant og tre toplys: slæb over 200 m. Hvidt over rødt: lodsskib.',
              'Uddybning: gå forbi ved to diamanter eller to grønne lys.',
              'Er du i tvivl om, hvad du ser, så hold god afstand.',
            ], captions: ['Langt slæb', 'Langt slæb', 'Lods', 'Fri side'] },
            en: { title: 'Now you know the ships', text: [
              'Diamond and three masthead lights: a tow of more than 200 m. White over red: pilot vessel.',
              'Dredging: pass by the two diamonds or the two green lights.',
              'If you are in doubt about what you see, keep a good distance.',
            ], captions: ['Long tow', 'Long tow', 'Pilot', 'Clear side'] },
          },
        ],
      },
    ],
  },
  // ---------- Kompas: misvisning og deviation ----------
  // The variation is 4° E in all lessons. The numbers in the texts follow the deviation table in js/nav.js.
  {
    id: 'misvisning',
    lesson: 'kompas-nord',
    part: 1,
    show: ['compass', 'minimap'],
    help: ['signs'],
    compass: 'mv', // no deviation yet
    start: { x: 420, z: 1700, heading: 60 },
    da: { title: 'Misvisning', text: 'Kompasset og søkortet har ikke samme nord' },
    en: { title: 'Variation', text: 'The compass and the chart do not have the same north' },
    steps: [
      {
        cards: [
          {
            drawings: ['norths:22'],
            da: { title: 'To slags nord', text: [
              'Søkortet er tegnet efter den geografiske nordpol. Den retning hedder retvisende nord (R).',
              'Kompasnålen peger mod den magnetiske nordpol. Den ligger et andet sted, og retningen hedder misvisende nord (M).',
              'Vinklen mellem dem er misvisningen, som skrives mv. Tegningerne her er overdrevet, så vinklen kan ses.',
            ] },
            en: { title: 'Two kinds of north', text: [
              'The chart is drawn by the geographic north pole. That direction is called true north (R in the drawing).',
              'The compass needle points to the magnetic north pole. It lies somewhere else, and that direction is called magnetic north (M).',
              'The angle between them is the variation, written mv in Danish. The drawings here are exaggerated so the angle can be seen.',
            ] },
          },
          {
            drawings: ['norths:22', 'norths:-22'],
            da: { title: 'Øst eller vest', text: [
              'Ligger M øst for R, er misvisningen østlig (Ø). Ligger M vest for R, er den vestlig (V).',
              'Øst regnes som plus, og vest regnes som minus.',
              'Misvisningen er forskellig fra sted til sted. I Danmark er den i dag nogle få grader øst.',
            ], captions: ['Ø +', 'V −'] },
            en: { title: 'East or west', text: [
              'If M lies east of R, the variation is easterly (E). If M lies west of R, it is westerly (W).',
              'East counts as plus and west counts as minus.',
              'The variation differs from place to place. In Denmark it is a few degrees east today.',
            ], captions: ['E +', 'W −'] },
          },
          {
            drawings: ['rose:4,2020,12'],
            da: { title: 'Kompasrosen i søkortet', text: [
              'I et rigtigt søkort står misvisningen i kompasrosen. Her er den 4°00\' Ø, målt i 2020.',
              'Den magnetiske nordpol flytter sig, så misvisningen ændrer sig. Tallet i parentes er ændringen pr. år, her 12 minutter mod øst.',
              'I 2026 er der gået 6 år: 6 × 12\' = 72\' = 1°12\'. Misvisningen er blevet 5°12\' Ø, og det rundes af til 5° Ø.',
            ] },
            en: { title: 'The compass rose on the chart', text: [
              'On a real chart the variation is given in the compass rose. Here it is 4°00\' E, measured in 2020.',
              'The magnetic north pole moves, so the variation changes. The number in brackets is the change per year, here 12 minutes to the east.',
              'In 2026, 6 years have passed: 6 × 12\' = 72\' = 1°12\'. The variation has become 5°12\' E, which is rounded to 5° E.',
            ] },
          },
          {
            drawings: ['rose:3,2020,10'],
            answer: 1,
            da: { title: 'Prøv selv', text: ['Hvad er misvisningen i 2026 efter denne kompasrose?'],
              options: ['3° Ø', '4° Ø', '2° Ø', '9° Ø'],
              why: ['Nej. Det var den i 2020. Læg 6 års ændring til, og prøv igen.', 'Rigtigt. 6 × 10\' = 60\' = 1°, og 3° + 1° = 4° Ø. Den misvisning bruger vi her i lektionen.', 'Nej. Ændringen er mod øst, og så bliver en østlig misvisning større. Prøv igen.', 'Nej. Ændringen er i minutter, og der går 60 minutter på en grad. Prøv igen.'] },
            en: { title: 'Try it', text: ['What is the variation in 2026 by this compass rose?'],
              options: ['3° E', '4° E', '2° E', '9° E'],
              why: ['No. That was in 2020. Add 6 years of change and try again.', 'Correct. 6 × 10\' = 60\' = 1°, and 3° + 1° = 4° E. That is the variation we use in this lesson.', 'No. The change is to the east, and that makes an easterly variation larger. Try again.', 'No. The change is in minutes, and there are 60 minutes in a degree. Try again.'] },
          },
          {
            drawings: ['course:90,4'],
            da: { title: 'Samme kurs, to tal', text: [
              'Du vil sejle mod øst, og i søkortet er det 090°. Med 4° Ø misvisning er der kun 086° fra M til din stævn, så kompasset viser 086°.',
              'Fra søkort til kompas trækkes Ø fra, og V lægges til.',
              'Fra kompas til søkort er det omvendt: Ø lægges til, og V trækkes fra.',
            ] },
            en: { title: 'Same course, two numbers', text: [
              'You want to sail east, which is 090° on the chart. With a variation of 4° E there are only 086° from M to your bow, so the compass shows 086°.',
              'From chart to compass, E is subtracted and W is added.',
              'From compass to chart it is the other way round: E is added and W is subtracted.',
            ] },
          },
        ],
      },
      {
        until: { course: 86, within: 2.5, hold: 4, wrong: [
          { course: 90, da: 'Kompasset viser 090°, og så er kursen i søkortet 094°. Træk misvisningen fra 090°.', en: 'The compass shows 090°, so the course on the chart is 094°. Subtract the variation from 090°.' },
          { course: 94, da: 'Du har lagt misvisningen til. Fra søkort til kompas trækkes Ø fra.', en: 'You have added the variation. From chart to compass, E is subtracted.' },
        ] },
        da: { goal: 'Sejl 090° i søkortet: styr 086° på kompasset' },
        en: { goal: 'Sail 090° on the chart: steer 086° on the compass' },
        cards: [
          {
            da: { title: 'Lige mod øst', text: [
              'Kompasset viser 086°, og på minikortet peger pilen lige mod øst, 090°.',
              'Kursen fra søkortet hedder styret kurs retvisende, st.K.rv. Målt fra misvisende nord hedder den st.K.mv.',
            ] },
            en: { title: 'Due east', text: [
              'The compass shows 086°, and on the small chart the arrow points due east, 090°.',
              'The heading by the chart is the true heading, st.K.rv in Danish. Measured from magnetic north it is the magnetic heading, st.K.mv.',
            ] },
          },
          {
            work: ['signs'],
            answer: 2,
            da: { title: 'Fra kompas til søkort', text: ['Kompasset viser 180°. Misvisningen er 4° Ø. Hvad er kursen i søkortet?'],
              options: ['176°', '180°', '184°'],
              why: ['Nej. Du går fra kompas til søkort, og så lægges Ø til. Prøv igen.', 'Nej. Kompasset og søkortet har ikke samme nord. Prøv igen.', 'Rigtigt. Fra kompas til søkort lægges Ø til: 180° + 4° = 184°.'] },
            en: { title: 'From compass to chart', text: ['The compass shows 180°. The variation is 4° E. What is the course on the chart?'],
              options: ['176°', '180°', '184°'],
              why: ['No. You are going from compass to chart, so E is added. Try again.', 'No. The compass and the chart do not have the same north. Try again.', 'Correct. From compass to chart, E is added: 180° + 4° = 184°.'] },
          },
          {
            work: ['signs'],
            answer: 0,
            da: { title: 'Og med vestlig misvisning', text: ['Et andet sted i verden er misvisningen 3° V. Du vil sejle 200° i søkortet. Hvad skal kompasset vise?'],
              options: ['203°', '197°', '200°'],
              why: ['Rigtigt. Fra søkort til kompas lægges V til: 200° + 3° = 203°.', 'Nej. Fra søkort til kompas lægges V til. Prøv igen.', 'Nej. Du skal rette for misvisningen. Prøv igen.'] },
            en: { title: 'And with westerly variation', text: ['Elsewhere in the world the variation is 3° W. You want to sail 200° on the chart. What should the compass show?'],
              options: ['203°', '197°', '200°'],
              why: ['Correct. From chart to compass, W is added: 200° + 3° = 203°.', 'No. From chart to compass, W is added. Try again.', 'No. You must correct for the variation. Try again.'] },
          },
          {
            da: { title: 'Nu uden hjælp', text: [
              'Du skal sejle 135° i søkortet. Misvisningen er stadig 4° Ø.',
              'Regn ud, hvad kompasset skal vise, før du sejler. Styr så den kurs.',
              'Er du i tvivl om, hvad der lægges til og trækkes fra, så tryk på knappen med lommeregneren. Den står ved opgaven, mens du sejler.',
            ] },
            en: { title: 'Now without help', text: [
              'You are to sail 135° on the chart. The variation is still 4° E.',
              'Work out what the compass should show before you sail. Then steer that course.',
              'If you are not sure what to add and what to subtract, press the button with the calculator. It is by the task while you sail.',
            ] },
          },
        ],
      },
      {
        until: { course: 131, within: 2.5, hold: 4, wrong: [
          { course: 135, da: 'Kompasset viser 135°. Det er kursen i søkortet, du skal styre efter. Husk at rette for misvisningen.', en: 'The compass shows 135°, but 135° is the course on the chart. Remember to correct for the variation.' },
          { course: 139, da: 'Du har lagt misvisningen til. Fra søkort til kompas trækkes Ø fra.', en: 'You have added the variation. From chart to compass, E is subtracted.' },
        ] },
        da: { goal: 'Sejl 135° i søkortet. Misvisningen er 4° Ø' },
        en: { goal: 'Sail 135° on the chart. The variation is 4° E' },
        cards: [
          {
            drawings: ['course:90,4'],
            da: { title: 'Det har du lært', text: [
              '135° − 4° = 131°. Du regnede rigtigt.',
              'Misvisningen er vinklen mellem retvisende og misvisende nord. Den står i kompasrosen, og den skal regnes frem til i år.',
              'Fra søkort til kompas: Ø trækkes fra, V lægges til. Fra kompas til søkort er det omvendt.',
            ] },
            en: { title: 'What you have learned', text: [
              '135° − 4° = 131°. You got it right.',
              'The variation is the angle between true and magnetic north. It is given in the compass rose and must be brought up to this year.',
              'From chart to compass: subtract E, add W. From compass to chart it is the other way round.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'deviation',
    lesson: 'kompas-nord',
    part: 2,
    show: ['compass', 'minimap'],
    help: ['dev', 'signs'],
    start: { x: 760, z: 1800, heading: 60 },
    da: { title: 'Deviation', text: 'Båden forstyrrer sit eget kompas' },
    en: { title: 'Deviation', text: 'The boat disturbs its own compass' },
    steps: [
      {
        cards: [
          {
            drawings: ['norths:18,20'],
            da: { title: 'Båden trækker i nålen', text: [
              'Motoren, en jernkøl, ankeret og elektriske ledninger er også magnetiske. De trækker kompasnålen lidt væk fra misvisende nord.',
              'Den retning, nålen så peger, hedder devierende nord (D). Vinklen mellem M og D er deviationen, som skrives dv.',
              'Ligger D øst for M, er deviationen Ø og plus. Ligger D vest for M, er den V og minus.',
            ] },
            en: { title: 'The boat pulls at the needle', text: [
              'The engine, an iron keel, the anchor and electric cables are magnetic too. They pull the compass needle a little away from magnetic north.',
              'The direction the needle then points is called compass north (D in the drawing). The angle between M and D is the deviation, written dv.',
              'If D lies east of M, the deviation is E and plus. If D lies west of M, it is W and minus.',
            ] },
          },
          {
            da: { title: 'Dit kompas er nu med deviation', text: [
              'I sidste del lod vi, som om båden ikke forstyrrede kompasset. Det gør den nu, som i en rigtig båd.',
              'Under kompasset står der st.K.dv. Det er styret kurs devierende, altså det tal, kompasset viser.',
              'Hold øje med dv øverst på skærmen, mens du drejer.',
            ] },
            en: { title: 'Your compass now has deviation', text: [
              'In the last part we pretended that the boat did not disturb the compass. Now it does, as in a real boat.',
              'Below the compass it says st.K.dv. That is the compass heading, the number the compass shows.',
              'Watch dv at the top of the screen while you turn.',
            ] },
          },
        ],
      },
      {
        until: { course: 90, within: 5, hold: 4, dv: true },
        da: { goal: 'Styr 090° på kompasset, og læs deviationen' },
        en: { goal: 'Steer 090° on the compass and read the deviation' },
        cards: [
          {
            da: { title: '3° V mod øst', text: [
              'Når du styrer 090°, er deviationen på denne båd 3° V.',
              'Prøv nu en anden kurs, og se, om den bliver ved med at være det.',
            ] },
            en: { title: '3° W going east', text: [
              'When you steer 090°, the deviation on this boat is 3° W.',
              'Now try another course and see whether it stays that way.',
            ] },
          },
        ],
      },
      {
        until: { course: 180, within: 5, hold: 4, dv: true },
        da: { goal: 'Drej til 180° på kompasset, og se deviationen skifte' },
        en: { goal: 'Turn to 180° on the compass and see the deviation change' },
        cards: [
          {
            da: { title: 'Deviationen skifter med kursen', text: [
              'Nu er deviationen 4° Ø. Når båden drejer, drejer jernet med rundt om kompasset, og så trækker det i nålen fra en anden side.',
              'Misvisningen er den samme på alle kurser. Deviationen er forskellig fra kurs til kurs og fra båd til båd.',
            ] },
            en: { title: 'The deviation changes with the heading', text: [
              'Now the deviation is 4° E. When the boat turns, its iron turns with it round the compass and pulls at the needle from another side.',
              'The variation is the same on all headings. The deviation differs from heading to heading and from boat to boat.',
            ] },
          },
          {
            drawings: ['dev-table:60'],
            da: { title: 'Deviationstabellen', text: [
              'Derfor har hver båd sin egen deviationstabel. Her er et udsnit af din.',
              'Kender du kompassets tal, så slå op under Kurs dv. Kender du den misvisende kurs, så slå op under Kurs mv.',
              'Brug den linje, der er nærmest.',
            ] },
            en: { title: 'The deviation table', text: [
              'That is why every boat has its own deviation table. Here is a part of yours.',
              'If you know the number on the compass, look under Kurs dv (compass). If you know the magnetic course, look under Kurs mv (magnetic).',
              'Use the nearest line.',
            ] },
          },
          {
            work: ['dev', 'signs'],
            drawings: ['dev-table:200'],
            answer: 1,
            da: { title: 'Fra kompas til søkort', text: ['Kompasset viser 230°. Hvad er den misvisende kurs? Fortegnene er de samme som ved misvisning.'],
              options: ['225°', '235°', '230°'],
              why: ['Nej. Fra kompas til søkort lægges Ø til. Prøv igen.', 'Rigtigt. Deviationen er 5° Ø, og 230° + 5° = 235°. Det står også i tabellen under Kurs mv.', 'Nej. Find 230° under Kurs dv, og ret med deviationen. Prøv igen.'] },
            en: { title: 'From compass to chart', text: ['The compass shows 230°. What is the magnetic course? The signs are the same as for variation.'],
              options: ['225°', '235°', '230°'],
              why: ['No. From compass to chart, E is added. Try again.', 'Correct. The deviation is 5° E, and 230° + 5° = 235°. It is also in the table under Kurs mv.', 'No. Find 230° under Kurs dv and correct with the deviation. Try again.'] },
          },
          {
            work: ['dev', 'signs'],
            drawings: ['dev-table:120'],
            answer: 0,
            da: { title: 'Hele vejen fra søkort til kompas', text: ['Du vil sejle 154° i søkortet. Misvisningen er 4° Ø. Ret først for misvisningen, slå så op under Kurs mv, og ret for deviationen. Hvad skal kompasset vise?'],
              options: ['148°', '150°', '152°'],
              why: ['Rigtigt. 154° − 4° = 150° misvisende. Nærmeste linje er 152° med 2° Ø, og 150° − 2° = 148°.', 'Nej. Det er den misvisende kurs. Nu mangler deviationen. Prøv igen.', 'Nej. Deviationen er Ø, så den trækkes fra. Prøv igen.'] },
            en: { title: 'All the way from chart to compass', text: ['You want to sail 154° on the chart. The variation is 4° E. First correct for the variation, then look under Kurs mv and correct for the deviation. What should the compass show?'],
              options: ['148°', '150°', '152°'],
              why: ['Correct. 154° − 4° = 150° magnetic. The nearest line is 152° with 2° E, and 150° − 2° = 148°.', 'No. That is the magnetic course. The deviation is still missing. Try again.', 'No. The deviation is E, so it is subtracted. Try again.'] },
          },
          {
            work: ['dev', 'signs'],
            da: { title: 'Nu regner du selv', text: [
              'Du skal sejle 234° i søkortet. Misvisningen er 4° Ø. Hvad skal kompasset vise?',
              'Regn det ud, og styr så den kurs. Tabellen har du også på turen: tryk på knappen med lommeregneren ved opgaven.',
            ] },
            en: { title: 'Now you work it out', text: [
              'You are to sail 234° on the chart. The variation is 4° E. What should the compass show?',
              'Work it out and then steer that course. You have the table on the way too: press the button with the calculator by the task.',
            ] },
          },
        ],
      },
      {
        until: { course: 225, within: 2.4, hold: 4, wrong: [
          { course: 234, da: 'Kompasset viser den kurs, der står i søkortet. Ret først for misvisningen og så for deviationen.', en: 'The compass shows the course from the chart. Correct for the variation first and then for the deviation.' },
          { course: 230, da: 'Du har rettet for misvisningen. Nu mangler deviationen, 5° Ø.', en: 'You have corrected for the variation. The deviation, 5° E, is still missing.' },
          { course: 243, da: 'Du har lagt til. Fra søkort til kompas trækkes Ø fra.', en: 'You have added. From chart to compass, E is subtracted.' },
        ] },
        da: { goal: 'Sejl 234° i søkortet. mv 4° Ø, dv 5° Ø' },
        en: { goal: 'Sail 234° on the chart. mv 4° E, dv 5° E' },
        cards: [
          {
            da: { title: 'Det har du lært', text: [
              '234° − 4° = 230°, og 230° − 5° = 225°. Uden rettelserne var du sejlet 9° forkert.',
              'Misvisningen kommer fra jorden og står i søkortet. Deviationen kommer fra båden og står i deviationstabellen.',
              'Læg aldrig en telefon, en højttaler eller værktøj ved kompasset. Så passer tabellen ikke længere.',
            ] },
            en: { title: 'What you have learned', text: [
              '234° − 4° = 230°, and 230° − 5° = 225°. Without the corrections you would have sailed 9° wrong.',
              'The variation comes from the earth and is given on the chart. The deviation comes from the boat and is given in the deviation table.',
              'Never put a phone, a loudspeaker or tools near the compass. Then the table is no longer right.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'deviationskontrol',
    lesson: 'kompas-nord',
    part: 3,
    show: ['compass', 'minimap'],
    help: ['dev', 'signs'],
    start: { x: 1060, z: 1760, heading: 45 },
    da: { title: 'Deviationskontrol', text: 'Find deviationen med to båker overet' },
    en: { title: 'Checking the deviation', text: 'Find the deviation with two beacons in line' },
    steps: [
      {
        cards: [
          {
            marks: ['leadingPair'],
            da: { title: 'Passer tabellen?', text: [
              'Deviationen kan ændre sig, fx når du får nyt udstyr om bord. Derfor skal tabellen kontrolleres.',
              'Du skal bruge en retning, du kender helt sikkert. To båker overet er gode til det, for retningen kan måles i søkortet.',
              'Sejl lige mod dem, og læs kompasset. Så kan du regne deviationen ud.',
            ] },
            en: { title: 'Is the table right?', text: [
              'The deviation can change, for example when you get new equipment on board. So the table must be checked.',
              'You need a direction that you know for certain. Two beacons in line are good for that, as the direction can be measured on the chart.',
              'Sail straight towards them and read the compass. Then you can work out the deviation.',
            ] },
          },
        ],
      },
      {
        at: { x: 1120, z: 1590, r: 24 },
        look: 'kontrol-nord-1-front',
        da: { goal: 'Sejl til den grønne søjle. Båkerne står på kysten mod nord' },
        en: { goal: 'Sail to the green column. The beacons stand on the coast to the north' },
        cards: [
          {
            work: ['signs'],
            marks: ['leadingPair'],
            look: 'kontrol-nord-1-front',
            answer: 0,
            da: { title: 'Hvad skulle kompasset vise?', text: ['I søkortet er retningen mod de to båker 000°, det samme som 360°. Misvisningen er 4° Ø. Hvad er den misvisende kurs?'],
              options: ['356°', '004°', '360°'],
              why: ['Rigtigt. 360° − 4° = 356°. Det ville kompasset vise, hvis der ikke var nogen deviation.', 'Nej. Fra søkort til kompas trækkes Ø fra. Prøv igen.', 'Nej. Du skal rette for misvisningen. Prøv igen.'] },
            en: { title: 'What should the compass show?', text: ['On the chart the direction to the two beacons is 000°, the same as 360°. The variation is 4° E. What is the magnetic course?'],
              options: ['356°', '004°', '360°'],
              why: ['Correct. 360° − 4° = 356°. That is what the compass would show if there were no deviation.', 'No. From chart to compass, E is subtracted. Try again.', 'No. You must correct for the variation. Try again.'] },
          },
        ],
      },
      {
        until: { onLine: 'kontrol-nord-1', hold: 4 },
        da: { goal: 'Sejl mod båkerne, hold dem overet, og læs kompasset' },
        en: { goal: 'Sail towards the beacons, keep them in line and read the compass' },
        cards: [
          {
            answer: 1,
            work: ['signs'],
            da: { title: 'Regn deviationen ud', text: ['Båkerne er overet, og kompasset viser ca. 358°. Den misvisende kurs er 356°. Hvad er deviationen?'],
              options: ['2° Ø', '2° V', '4° Ø'],
              why: ['Nej. Kompasset viser for meget, og så er deviationen vestlig. Prøv igen.', 'Rigtigt. Der skal trækkes 2° fra 358° for at få 356°, så deviationen er 2° V.', 'Nej. Det er misvisningen. Sammenlign 358° med 356°, og prøv igen.'] },
            en: { title: 'Work out the deviation', text: ['The beacons are in line, and the compass shows about 358°. The magnetic course is 356°. What is the deviation?'],
              options: ['2° E', '2° W', '4° E'],
              why: ['No. The compass shows too much, and then the deviation is westerly. Try again.', 'Correct. You must subtract 2° from 358° to get 356°, so the deviation is 2° W.', 'No. That is the variation. Compare 358° with 356° and try again.'] },
          },
          {
            drawings: ['dev-table:310'],
            da: { title: 'Sammenlign med tabellen', text: [
              'Tabellen siger 2° V ved 360° på kompasset. Det passer.',
              'Viser kompasset for meget, er deviationen vestlig. Viser det for lidt, er den østlig.',
              'Én kurs er ikke nok, for deviationen skifter. Derfor kontrollerer du nu en kurs mere, mod sydvest.',
            ] },
            en: { title: 'Compare with the table', text: [
              'The table says 2° W at 360° on the compass. That fits.',
              'If the compass shows too much, the deviation is westerly. If it shows too little, it is easterly.',
              'One heading is not enough, as the deviation changes. So now you check one more, to the south-west.',
            ] },
          },
        ],
      },
      {
        at: { x: 1050, z: 1322, r: 24 },
        look: 'kontrol-syd-1-front',
        da: { goal: 'Sejl til den næste grønne søjle' },
        en: { goal: 'Sail to the next green column' },
        cards: [
          {
            work: ['signs'],
            look: 'kontrol-syd-1-front',
            answer: 2,
            da: { title: 'Det næste par', text: ['To båker står på øen mod sydvest. I søkortet er retningen mod dem 220°. Hvad er den misvisende kurs?'],
              options: ['224°', '220°', '216°'],
              why: ['Nej. Fra søkort til kompas trækkes Ø fra. Prøv igen.', 'Nej. Du skal rette for misvisningen på 4° Ø. Prøv igen.', 'Rigtigt. 220° − 4° = 216°. Sejl nu mod båkerne, og se, hvad kompasset viser.'] },
            en: { title: 'The next pair', text: ['Two beacons stand on the island to the south-west. On the chart the direction to them is 220°. What is the magnetic course?'],
              options: ['224°', '220°', '216°'],
              why: ['No. From chart to compass, E is subtracted. Try again.', 'No. You must correct for the variation of 4° E. Try again.', 'Correct. 220° − 4° = 216°. Now sail towards the beacons and see what the compass shows.'] },
          },
        ],
      },
      {
        until: { onLine: 'kontrol-syd-1', hold: 4 },
        da: { goal: 'Sejl mod båkerne, hold dem overet, og læs kompasset' },
        en: { goal: 'Sail towards the beacons, keep them in line and read the compass' },
        cards: [
          {
            answer: 0,
            work: ['signs'],
            da: { title: 'Regn deviationen ud', text: ['Kompasset viser ca. 211°, og den misvisende kurs er 216°. Hvad er deviationen?'],
              options: ['5° Ø', '5° V', '9° Ø'],
              why: ['Rigtigt. Kompasset viser 5° for lidt, så deviationen er 5° Ø.', 'Nej. Kompasset viser for lidt, og så er deviationen østlig. Prøv igen.', 'Nej. Det er misvisning og deviation tilsammen. Sammenlign med den misvisende kurs, og prøv igen.'] },
            en: { title: 'Work out the deviation', text: ['The compass shows about 211°, and the magnetic course is 216°. What is the deviation?'],
              options: ['5° E', '5° W', '9° E'],
              why: ['Correct. The compass shows 5° too little, so the deviation is 5° E.', 'No. The compass shows too little, and then the deviation is easterly. Try again.', 'No. That is variation and deviation together. Compare with the magnetic course and try again.'] },
          },
          {
            drawings: ['dev-table:190'],
            da: { title: 'Tabellen passer', text: [
              'Tabellen siger også 5° Ø ved 210°. Dit kompas er kontrolleret på to kurser.',
              'Sådan gør du: sejl mod to båker overet, find retningen i søkortet, ret for misvisningen, og sammenlign med kompasset.',
              'Passer det ikke, skal båden have en ny deviationstabel.',
            ] },
            en: { title: 'The table is right', text: [
              'The table also says 5° E at 210°. Your compass has been checked on two headings.',
              'This is how: sail towards two beacons in line, find the direction on the chart, correct for the variation, and compare with the compass.',
              'If it does not fit, the boat needs a new deviation table.',
            ] },
          },
        ],
      },
    ],
  },
  // ---------- Vigeregler ----------
  // The ships are placed in front of the boat by js/meetings.js, wherever the boat is, so the meetings need open water only.
  {
    id: 'fare',
    lesson: 'vigeregler',
    part: 1,
    show: ['compass', 'minimap'],
    start: { x: -200, z: 1950, heading: 0 },
    da: { title: 'Er der fare?', text: 'Udkig, sikker fart og pejling til et andet skib' },
    en: { title: 'Is there a risk?', text: 'Look-out, safe speed and the bearing to another ship' },
    steps: [
      {
        cards: [
          {
            da: { title: 'Hold udkig', text: [
              'Der skal altid holdes udkig, med øjne og ører. Husk også at se agterud.',
              'Sejl altid med sikker fart. Du skal kunne nå at vige eller stoppe i tide.',
              'Jo dårligere sigt og jo flere skibe, jo lavere fart.',
            ] },
            en: { title: 'Keep a look-out', text: [
              'A look-out must always be kept, by sight and hearing. Remember to look astern too.',
              'Always sail at a safe speed. You must have time to give way or stop.',
              'The poorer the visibility and the more ships, the lower the speed.',
            ] },
          },
          {
            meet: 'mette',
            view: 'mette',
            study: false,
            da: { title: 'Et skib om styrbord', text: [
              'Mette sejler på en kurs, der krydser din. Er der fare for sammenstød? Det kan du se på pejlingen.',
              'Pejlingen er retningen til skibet. Den står på skærmen, mens du sejler.',
              'Giv gas, og sejl lige ud. Hold øje med, om pejlingen ændrer sig.',
            ] },
            en: { title: 'A ship to starboard', text: [
              'Mette is on a course that crosses yours. Is there a risk of collision? The bearing tells you.',
              'The bearing is the direction to the ship. It is shown on the screen while you sail.',
              'Give throttle and sail straight ahead. Watch whether the bearing changes.',
            ] },
          },
        ],
      },
      {
        until: { meet: 'mette' },
        da: { goal: 'Sejl lige ud, og hold øje med pejlingen til Mette' },
        en: { goal: 'Sail straight ahead and watch the bearing to Mette' },
        cards: [
          {
            answer: 0,
            da: { title: 'Pejlingen ændrede sig', text: ['Tallet blev mindre og mindre, og Mette gik klar foran om dig. Hvad ville det betyde, hvis pejlingen ikke havde ændret sig?'],
              options: ['I ville støde sammen', 'Mette ville gå klar agten om'],
              why: ['Rigtigt. Er pejlingen den samme, mens afstanden bliver mindre, er der fare for sammenstød.', 'Nej. Så ville pejlingen være blevet større. Prøv igen.'] },
            en: { title: 'The bearing changed', text: ['The number became smaller and smaller, and Mette passed clear ahead of you. What would it mean if the bearing had not changed?'],
              options: ['You would collide', 'Mette would pass clear astern'],
              why: ['Correct. If the bearing stays the same while the distance gets smaller, there is a risk of collision.', 'No. Then the bearing would have become larger. Try again.'] },
          },
          {
            meet: 'karen',
            view: 'karen',
            study: false,
            da: { title: 'Og nu Karen', text: [
              'Karen kommer også fra styrbord. Hold igen øje med pejlingen.',
              'Ændrer den sig ikke, så er der fare. Her er det dig, der skal vige.',
              'Drej tydeligt til styrbord, så du går agten om Karen. Vent ikke til sidste øjeblik.',
            ] },
            en: { title: 'And now Karen', text: [
              'Karen also comes from starboard. Watch the bearing again.',
              'If it does not change, there is a risk. Here it is you who must give way.',
              'Turn clearly to starboard so that you pass astern of Karen. Do not wait until the last moment.',
            ] },
          },
        ],
      },
      {
        until: { meet: 'karen' },
        da: { goal: 'Se på pejlingen, og drej til styrbord agten om Karen' },
        en: { goal: 'Watch the bearing and turn to starboard, astern of Karen' },
        cards: [
          {
            da: { title: 'Det har du lært', text: [
              'Pejlingen er den samme, og afstanden bliver mindre: fare for sammenstød. Er du i tvivl, så regn med, at der er fare.',
              'Skal du vige, så gør det i god tid, og drej så meget, at det andet skib kan se det. Undgå mange små drej.',
              'Hold øje med skibet, til det er helt passeret.',
            ] },
            en: { title: 'What you have learned', text: [
              'The bearing stays the same and the distance gets smaller: risk of collision. If you are in doubt, assume there is a risk.',
              'If you must give way, do it in good time and turn so much that the other ship can see it. Avoid many small turns.',
              'Watch the ship until it is well past.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'motor-mod-motor',
    lesson: 'vigeregler',
    part: 2,
    show: ['compass', 'minimap'],
    start: { x: -200, z: 1560, heading: 180 },
    da: { title: 'To motorskibe', text: 'Modsatte kurser og skærende kurser' },
    en: { title: 'Two power-driven vessels', text: 'Head-on and crossing' },
    steps: [
      {
        cards: [
          {
            meet: 'anton',
            view: 'anton',
            study: false,
            answer: 1,
            da: { title: 'Lige imod dig', text: ['Anton kommer lige imod dig. I sejler begge for motor. Hvem viger?'],
              options: ['Det mindste skib', 'Begge drejer til styrbord', 'Begge drejer til bagbord'],
              why: ['Nej. Størrelsen er uden betydning her. Prøv igen.', 'Rigtigt. På modsatte kurser drejer begge til styrbord, så I passerer bagbord mod bagbord.', 'Nej. Det er den anden vej. Prøv igen.'] },
            en: { title: 'Right towards you', text: ['Anton is coming right towards you. You are both under power. Who gives way?'],
              options: ['The smaller vessel', 'Both turn to starboard', 'Both turn to port'],
              why: ['No. Size does not matter here. Try again.', 'Correct. When meeting head-on, both turn to starboard, so you pass port to port.', 'No. It is the other way. Try again.'] },
          },
        ],
      },
      {
        until: { meet: 'anton' },
        da: { goal: 'Sejl frem, og drej til styrbord i god tid for Anton' },
        en: { goal: 'Go ahead and turn to starboard in good time for Anton' },
        cards: [
          {
            da: { title: 'Bagbord mod bagbord', text: [
              'I passerede hinanden med bagbord side mod bagbord side.',
              'Er du i tvivl, om kurserne er helt modsatte, så gå ud fra, at de er det, og drej til styrbord.',
              'Om natten ser du et skib lige forfra, når både det røde og det grønne sidelys er tændt på samme tid.',
            ] },
            en: { title: 'Port to port', text: [
              'You passed each other port side to port side.',
              'If you are in doubt whether you are meeting head-on, assume that you are, and turn to starboard.',
              'At night you see a ship right from ahead when both the red and the green sidelight show at the same time.',
            ] },
          },
          {
            meet: 'bodil',
            view: 'bodil',
            study: false,
            answer: 0,
            da: { title: 'Fra styrbord', text: ['Bodil kommer fra styrbord, og jeres kurser skærer hinanden. Hvem viger?'],
              options: ['Det gør jeg', 'Det gør Bodil', 'Begge'],
              why: ['Rigtigt. Den, der har det andet skib om styrbord, viger, og går helst ikke foran om det.', 'Nej. Du har Bodil på din styrbord side. Prøv igen.', 'Nej. Det gælder kun på modsatte kurser. Prøv igen.'] },
            en: { title: 'From starboard', text: ['Bodil is coming from starboard, and your courses cross. Who gives way?'],
              options: ['I do', 'Bodil does', 'Both'],
              why: ['Correct. The vessel that has the other on her own starboard side gives way, and avoids passing ahead of her.', 'No. You have Bodil on your starboard side. Try again.', 'No. That is only when meeting head-on. Try again.'] },
          },
        ],
      },
      {
        until: { meet: 'bodil' },
        da: { goal: 'Vig for Bodil: drej til styrbord, eller sæt farten ned' },
        en: { goal: 'Give way to Bodil: turn to starboard or slow down' },
        cards: [
          {
            meet: 'clara',
            view: 'clara',
            study: false,
            answer: 1,
            da: { title: 'Fra bagbord', text: ['Clara kommer fra bagbord. Hvad gør du?'],
              options: ['Jeg viger', 'Jeg holder kurs og fart', 'Jeg sejler hurtigere'],
              why: ['Nej. Clara har dig om styrbord, så hun skal vige. Prøv igen.', 'Rigtigt. Clara skal vige. Du holder kurs og fart, så hun ved, hvor du er.', 'Nej. Så ved Clara ikke, hvor du er henne. Prøv igen.'] },
            en: { title: 'From port', text: ['Clara is coming from port. What do you do?'],
              options: ['I give way', 'I keep my course and speed', 'I speed up'],
              why: ['No. Clara has you on her starboard side, so she must give way. Try again.', 'Correct. Clara must give way. You keep your course and speed so that she knows where you will be.', 'No. Then Clara does not know where you will be. Try again.'] },
          },
        ],
      },
      {
        until: { meet: 'clara' },
        da: { goal: 'Hold kurs og fart, og hold øje med Clara' },
        en: { goal: 'Keep your course and speed, and watch Clara' },
        cards: [
          {
            da: { title: 'Hvis den anden ikke viger', text: [
              'Clara drejede agten om dig. Men hvad nu, hvis hun ikke havde gjort det?',
              'Giv mindst fem korte toner. Det betyder: jeg er i tvivl om, hvad du gør.',
              'Du må så selv vige, når det er klart, at den anden ikke gør det. Kan et sammenstød ikke undgås på anden måde, skal du. Drej helst ikke til bagbord for et skib på din bagbord side.',
            ] },
            en: { title: 'If the other does not give way', text: [
              'Clara turned astern of you. But what if she had not?',
              'Give at least five short blasts. That means: I am in doubt about what you are doing.',
              'You may then give way yourself, once it is clear that the other does not. If a collision cannot be avoided in any other way, you must. Avoid turning to port for a vessel on your port side.',
            ] },
          },
          {
            drawings: ['meet:motor,motor,0,180', 'meet:motor,motor,42,270', 'meet:motor,motor,-42,90'],
            da: { title: 'Det har du lært', text: [
              'Modsatte kurser: begge drejer til styrbord.',
              'Skærende kurser: den, der har det andet skib om styrbord, viger.',
              'Den anden holder kurs og fart.',
            ], captions: ['Begge viger', 'Du viger', 'Hold kurs'] },
            en: { title: 'What you have learned', text: [
              'Head-on: both turn to starboard.',
              'Crossing: the vessel that has the other on her starboard side gives way.',
              'The other keeps her course and speed.',
            ], captions: ['Both', 'You give way', 'Stand on'] },
          },
        ],
      },
    ],
  },
  {
    id: 'rangorden',
    lesson: 'vigeregler',
    part: 3,
    show: ['compass', 'minimap'],
    start: { x: -250, z: 1960, heading: 0 },
    da: { title: 'Overhaling og rangorden', text: 'Overhaling, sejlbåd og fiskeskib' },
    en: { title: 'Overtaking and priority', text: 'Overtaking, a sailing vessel and a fishing vessel' },
    steps: [
      {
        cards: [
          {
            meet: 'dagmar',
            view: 'dagmar',
            study: false,
            answer: 0,
            da: { title: 'Du er hurtigst', text: ['Dagmar sejler samme vej som dig, men langsommere. Du vil forbi. Hvem viger?'],
              options: ['Jeg viger, for jeg overhaler', 'Dagmar viger, for hun er langsomst', 'Det afhænger af siden'],
              why: ['Rigtigt. Den, der overhaler, viger altid. Det gælder alle skibe, også sejlbåde.', 'Nej. Dagmar holder kurs og fart. Prøv igen.', 'Nej. Du må vælge side, men reglen er den samme. Prøv igen.'] },
            en: { title: 'You are faster', text: ['Dagmar is sailing the same way as you, but more slowly. You want to get past. Who gives way?'],
              options: ['I do, because I am overtaking', 'Dagmar does, because she is slower', 'It depends on the side'],
              why: ['Correct. The one overtaking always gives way. That goes for all vessels, sailing vessels too.', 'No. Dagmar keeps her course and speed. Try again.', 'No. You may choose the side, but the rule is the same. Try again.'] },
          },
        ],
      },
      {
        until: { meet: 'dagmar' },
        da: { goal: 'Overhal Dagmar med god afstand til siden' },
        en: { goal: 'Overtake Dagmar with plenty of room to the side' },
        cards: [
          {
            da: { title: 'Hvornår overhaler man?', text: [
              'Du overhaler, når du kommer op fra mere end 22,5° agten for tværs. Om natten ser du kun agterlyset, ikke sidelysene.',
              'Er du i tvivl, så gå ud fra, at du overhaler.',
              'Du har vigepligten, til du er helt forbi og klar.',
            ] },
            en: { title: 'When are you overtaking?', text: [
              'You are overtaking when you come up from more than 22.5° abaft the beam. At night you see only the sternlight, not the sidelights.',
              'If you are in doubt, assume that you are overtaking.',
              'You must keep clear until you are well past.',
            ] },
          },
          {
            meet: 'elin',
            view: 'elin',
            study: false,
            da: { title: 'Nu bliver du overhalet', text: [
              'Elin er en speedbåd. Hun kommer op agten for dig med over 30 knob. Hun overhaler, så det er hende, der skal vige.',
              'Sejl lige ud, og hold samme fart, til hun er forbi.',
            ] },
            en: { title: 'Now you are being overtaken', text: [
              'Elin is a speedboat. She is coming up astern of you at more than 30 knots. She is overtaking, so it is she who must give way.',
              'Sail straight ahead and keep the same speed until she is past.',
            ] },
          },
        ],
      },
      {
        until: { meet: 'elin' },
        da: { goal: 'Hold kurs og fart, til Elin er forbi' },
        en: { goal: 'Keep your course and speed until Elin is past' },
        cards: [
          {
            meet: 'freja',
            view: 'freja',
            study: false,
            answer: 0,
            da: { title: 'En sejlbåd fra bagbord', text: ['Freja sejler for sejl og kommer fra bagbord. Du sejler for motor. Hvem viger?'],
              options: ['Det gør jeg', 'Det gør Freja'],
              why: ['Rigtigt. Motor viger for sejl, uanset hvilken side sejlbåden kommer fra.', 'Nej. Reglen om styrbord gælder kun mellem to motorskibe. Prøv igen.'] },
            en: { title: 'A sailing vessel from port', text: ['Freja is under sail and comes from port. You are under power. Who gives way?'],
              options: ['I do', 'Freja does'],
              why: ['Correct. Power gives way to sail, whichever side the sailing vessel comes from.', 'No. The starboard rule only applies between two power-driven vessels. Try again.'] },
          },
        ],
      },
      {
        until: { meet: 'freja' },
        da: { goal: 'Vig for Freja: gå agten om, eller sæt farten ned' },
        en: { goal: 'Give way to Freja: pass astern or slow down' },
        cards: [
          {
            da: { title: 'Sejl med motor', text: [
              'Du viger ved at dreje hen mod det sted, Freja kommer fra, så du går agten om hende.',
              'Har en sejlbåd motoren i gang, regnes den for et motorskib, også selv om sejlene er oppe. Så gælder reglerne for to motorskibe.',
            ] },
            en: { title: 'Sail with an engine', text: [
              'You give way by turning towards where Freja comes from, so that you pass astern of her.',
              'A sailing vessel with her engine running counts as a power-driven vessel, even with her sails up. Then the rules for two power-driven vessels apply.',
            ] },
          },
          {
            meet: 'gerda',
            view: 'gerda',
            study: false,
            answer: 2,
            da: { title: 'To kegler', text: ['Gerda kommer også fra bagbord og har to kegler med spidserne mod hinanden. Hvad gør du?'],
              options: ['Holder kurs og fart', 'Venter på, at Gerda viger', 'Viger'],
              why: ['Nej. Se på signalet: Gerda fisker. Prøv igen.', 'Nej. Et skib, der fisker, er svært at manøvrere med. Prøv igen.', 'Rigtigt. Gerda fisker, og både motorskibe og sejlskibe viger for et skib, der fisker.'] },
            en: { title: 'Two cones', text: ['Gerda also comes from port and has two cones with their points together. What do you do?'],
              options: ['Keep my course and speed', 'Wait for Gerda to give way', 'Give way'],
              why: ['No. Look at the signal: Gerda is fishing. Try again.', 'No. A vessel engaged in fishing is hard to manoeuvre. Try again.', 'Correct. Gerda is fishing, and both power-driven and sailing vessels give way to a vessel engaged in fishing.'] },
          },
        ],
      },
      {
        until: { meet: 'gerda' },
        da: { goal: 'Vig for Gerda' },
        en: { goal: 'Give way to Gerda' },
        cards: [
          {
            drawings: ['ranks'],
            da: { title: 'Rangordenen', text: [
              'Et skib viger for dem, der står under det på listen.',
              'De nederste er skibe, der ikke er under kommando, eller som er begrænset i deres evne til at manøvrere.',
              'Et skib, der er hæmmet af sin dybgang, skal du også give god plads.',
            ] },
            en: { title: 'The order of priority', text: [
              'A vessel gives way to those below her on the list.',
              'At the bottom are vessels not under command and vessels restricted in their ability to manoeuvre.',
              'You must also leave plenty of room for a vessel constrained by her draught.',
            ] },
          },
          {
            da: { title: 'Tre ting går forud', text: [
              'Overhaling: den, der overhaler, viger altid, også en sejlbåd, der overhaler et motorskib.',
              'Snævert løb: hold dig til styrbord. Er din båd under 20 m, eller sejler du for sejl, må du ikke være i vejen for et skib, der kun kan sejle i løbet.',
              'Trafikseparering: her må du heller ikke være i vejen for skibene i ruten.',
            ] },
            en: { title: 'Three things come first', text: [
              'Overtaking: the one overtaking always gives way, even a sailing vessel overtaking a power-driven vessel.',
              'Narrow channel: keep to starboard. If your boat is under 20 m or under sail, you must not be in the way of a vessel that can only navigate in the channel.',
              'Traffic separation: here too you must not be in the way of the vessels in the lane.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'hvem-viger',
    lesson: 'vigeregler',
    part: 4,
    show: ['compass', 'minimap'],
    start: { x: -200, z: 1560, heading: 180 },
    da: { title: 'To sejlbåde, og prøv selv', text: 'Halse, luv og læ, og otte spørgsmål' },
    en: { title: 'Two sailing vessels, and try it', text: 'Tacks, windward and leeward, and eight questions' },
    steps: [
      {
        cards: [
          {
            drawings: ['meet:sail,sail,38,270,-50'],
            da: { title: 'Vinden fra hver sin side', text: [
              'Her er to sejlbåde set ovenfra. Den hvide er dig, og pilen viser vinden.',
              'Har de vinden ind fra hver sin side, viger den, der har vinden ind om bagbord. Man siger, at den sejler for bagbord halse.',
              'Her har du vinden om bagbord, så du viger.',
            ] },
            en: { title: 'The wind on different sides', text: [
              'Here are two sailing vessels from above. The white one is you, and the arrow shows the wind.',
              'If they have the wind on different sides, the one with the wind on her port side gives way. She is said to be on the port tack.',
              'Here you have the wind on your port side, so you give way.',
            ] },
          },
          {
            drawings: ['meet:sail,sail,48,318,75'],
            da: { title: 'Vinden fra samme side', text: [
              'Har begge vinden ind fra samme side, viger den, der er i luv. Luv er den side, vinden kommer fra. Læ er den anden.',
              'Her er den orange båd i luv, så den viger. Du er i læ og holder kurs og fart.',
              'Har du vinden om bagbord og kan ikke se, hvilken side en sejlbåd i luv har vinden på, så vig.',
            ] },
            en: { title: 'The wind on the same side', text: [
              'If both have the wind on the same side, the one to windward gives way. Windward is the side the wind comes from. Leeward is the other.',
              'Here the orange boat is to windward, so she gives way. You are to leeward and keep your course and speed.',
              'If you have the wind on your port side and cannot see which side a sailing vessel to windward has it on, give way.',
            ] },
          },
          {
            drawings: ['meet:sail,sail,-38,90,50'],
            answer: 1,
            da: { title: '1. Hvem viger?', text: ['Begge sejler for sejl. Du er den hvide.'],
              options: ['Jeg viger', 'Den orange viger'],
              why: ['Nej. Se, hvilken side vinden kommer ind fra på hver båd. Prøv igen.', 'Rigtigt. Du har vinden om styrbord, og den orange har den om bagbord.'] },
            en: { title: '1. Who gives way?', text: ['Both are under sail. You are the white one.'],
              options: ['I give way', 'The orange one gives way'],
              why: ['No. See which side the wind is on for each boat. Try again.', 'Correct. You have the wind on your starboard side, and the orange one has it on her port side.'] },
          },
          {
            drawings: ['meet:sail,sail,-48,42,75'],
            answer: 0,
            da: { title: '2. Hvem viger?', text: ['Begge sejler for sejl og har vinden om styrbord.'],
              options: ['Jeg viger', 'Den orange viger'],
              why: ['Rigtigt. Du er i luv, og luv viger for læ.', 'Nej. Find ud af, hvem der er nærmest vinden. Prøv igen.'] },
            en: { title: '2. Who gives way?', text: ['Both are under sail with the wind on their starboard side.'],
              options: ['I give way', 'The orange one gives way'],
              why: ['Correct. You are to windward, and windward gives way to leeward.', 'No. Work out who is closest to the wind. Try again.'] },
          },
          {
            drawings: ['meet:motor,motor,-42,90'],
            answer: 1,
            da: { title: '3. Hvem viger?', text: ['To motorskibe på skærende kurser.'],
              options: ['Jeg viger', 'Den orange viger'],
              why: ['Nej. Du har den orange om bagbord. Prøv igen.', 'Rigtigt. Den orange har dig om styrbord og viger.'] },
            en: { title: '3. Who gives way?', text: ['Two power-driven vessels crossing.'],
              options: ['I give way', 'The orange one gives way'],
              why: ['No. You have the orange one to port. Try again.', 'Correct. The orange one has you to starboard and gives way.'] },
          },
          {
            drawings: ['meet:sail,motor,42,270,-60'],
            answer: 1,
            da: { title: '4. Hvem viger?', text: ['Du sejler for sejl, uden motor. Den orange sejler for motor.'],
              options: ['Jeg viger', 'Den orange viger'],
              why: ['Nej. I er ikke to motorskibe. Prøv igen.', 'Rigtigt. Motor viger for sejl, også når sejlbåden kommer fra bagbord.'] },
            en: { title: '4. Who gives way?', text: ['You are under sail with no engine running. The orange one is under power.'],
              options: ['I give way', 'The orange one gives way'],
              why: ['No. You are not two power-driven vessels. Try again.', 'Correct. Power gives way to sail, also when the sailing vessel comes from port.'] },
          },
          {
            drawings: ['meet:sail,motor,0,0,140'],
            answer: 0,
            da: { title: '5. Hvem viger?', text: ['Du sejler for sejl og er hurtigere end motorskibet foran dig.'],
              options: ['Jeg viger', 'Den orange viger'],
              why: ['Rigtigt. Du overhaler, og den, der overhaler, viger altid.', 'Nej. Overhaling går forud for motor og sejl. Prøv igen.'] },
            en: { title: '5. Who gives way?', text: ['You are under sail and faster than the power-driven vessel ahead of you.'],
              options: ['I give way', 'The orange one gives way'],
              why: ['Correct. You are overtaking, and the one overtaking always gives way.', 'No. Overtaking comes before power and sail. Try again.'] },
          },
          {
            drawings: ['meet:sail,fisher,-42,90,60'],
            answer: 0,
            da: { title: '6. Hvem viger?', text: ['Du sejler for sejl. Den orange fisker og viser to kegler.'],
              options: ['Jeg viger', 'Den orange viger'],
              why: ['Rigtigt. Også sejlskibe viger for et skib, der fisker.', 'Nej. Tænk på rangordenen. Prøv igen.'] },
            en: { title: '6. Who gives way?', text: ['You are under sail. The orange one is fishing and shows two cones.'],
              options: ['I give way', 'The orange one gives way'],
              why: ['Correct. Sailing vessels too give way to a vessel engaged in fishing.', 'No. Think of the order of priority. Try again.'] },
          },
          {
            drawings: ['meet:motor,sailmotor,-42,90,60'],
            answer: 1,
            da: { title: '7. Hvem viger?', text: ['Du sejler for motor. Den orange har sejlene oppe, men viser en kegle med spidsen nedad.'],
              options: ['Jeg viger', 'Den orange viger'],
              why: ['Nej. Keglen betyder, at motoren er i gang. Prøv igen.', 'Rigtigt. Den regnes for et motorskib og har dig om styrbord.'] },
            en: { title: '7. Who gives way?', text: ['You are under power. The orange one has her sails up but shows a cone with its point down.'],
              options: ['I give way', 'The orange one gives way'],
              why: ['No. The cone means that her engine is running. Try again.', 'Correct. She counts as a power-driven vessel and has you to starboard.'] },
          },
          {
            answer: 2,
            da: { title: '8. Den anden viger ikke', text: ['Du skal holde kurs og fart, men det andet skib viger ikke. Hvad gør du først?'],
              options: ['Drejer straks til bagbord', 'Sejler hurtigere', 'Giver mindst fem korte toner'],
              why: ['Nej. Det kan blive værre, især hvis skibet er på din bagbord side. Prøv igen.', 'Nej. Så ved den anden ikke, hvor du er henne. Prøv igen.', 'Rigtigt. Gør dig klar til selv at vige, hvis det ikke hjælper.'] },
            en: { title: '8. The other does not give way', text: ['You are to keep your course and speed, but the other vessel does not give way. What do you do first?'],
              options: ['Turn to port at once', 'Speed up', 'Give at least five short blasts'],
              why: ['No. That can make it worse, especially if the vessel is on your port side. Try again.', 'No. Then the other does not know where you will be. Try again.', 'Correct. Be ready to give way yourself if it does not help.'] },
          },
          {
            da: { title: 'Sådan finder du ud af det', text: [
              'Er der fare? Overhaler nogen? Er I i et snævert løb? Er I to forskellige slags skibe? Er I ens, så brug reglerne for to motorskibe eller to sejlbåde.',
              'Reglerne gælder kun skibe, der kan se hinanden. I tåge skal alle sætte farten ned og passe på.',
              'Og husk: du må aldrig sejle ind i nogen, bare fordi du har retten på din side.',
            ] },
            en: { title: 'How to work it out', text: [
              'Is there a risk? Is anyone overtaking? Are you in a narrow channel? Are you two different kinds of vessel? If you are the same, use the rules for two power-driven or two sailing vessels.',
              'The rules only apply to vessels that can see each other. In fog everyone must slow down and take care.',
              'And remember: you must never run into anyone just because you are in the right.',
            ] },
          },
        ],
      },
    ],
  },
  // ---------- Lydsignaler ----------
  {
    id: 'manoevresignaler',
    lesson: 'lydsignaler',
    part: 1,
    show: ['compass', 'minimap'],
    start: { x: -200, z: 1950, heading: 0 },
    da: { title: 'Når I kan se hinanden', text: 'Signaler for manøvrer, tvivl og overhaling' },
    en: { title: 'When you can see each other', text: 'Signals for manoeuvres, doubt and overtaking' },
    steps: [
      {
        cards: [
          {
            signals: ['s', 'l'],
            da: { title: 'Kort og lang tone', text: [
              'Skibe taler sammen med hornet. Der er kun to slags toner: en kort på ca. 1 sekund og en lang på 4 til 6 sekunder.',
              'Tryk på et billede for at høre signalet. Det kan du også, når lyden i spillet er slået fra.',
            ], captions: ['Kort', 'Lang'] },
            en: { title: 'Short and prolonged blasts', text: [
              'Ships talk to each other with the horn. There are only two kinds of blast: a short one of about 1 second and a prolonged one of 4 to 6 seconds.',
              'Press a picture to hear the signal. You can do so even when the sound of the game is off.',
            ], captions: ['Short', 'Prolonged'] },
          },
          {
            signals: ['s', 'ss', 'sss'],
            da: { title: 'Tre manøvrer', text: [
              'Én kort: jeg drejer til styrbord. To korte: jeg drejer til bagbord. Tre korte: min maskine går bak.',
              'Et motorskib giver signalet, når det kan se et andet skib og manøvrerer for det. Det gælder også en sejlbåd, der går for motor.',
              'Ved tre korte kan skibet stadig have fart fremad.',
            ], captions: ['Styrbord', 'Bagbord', 'Bakker'] },
            en: { title: 'Three manoeuvres', text: [
              'One short: I am turning to starboard. Two short: I am turning to port. Three short: my engine is going astern.',
              'A power-driven vessel gives the signal when she can see another vessel and manoeuvres for her. That includes a sailing vessel using her engine.',
              'With three short blasts the ship may still be moving ahead.',
            ], captions: ['Starboard', 'Port', 'Astern'] },
          },
          {
            meet: 'poul',
            view: 'poul',
            study: false,
            blow: 's',
            da: { title: 'Giv signalet', text: ['Poul kommer lige imod dig, så I skal begge dreje til styrbord. Fortæl det med hornet.'],
              right: 'Rigtigt. Én kort tone: jeg drejer til styrbord.' },
            en: { title: 'Give the signal', text: ['Poul is coming right towards you, so you must both turn to starboard. Say so with the horn.'],
              right: 'Correct. One short blast: I am turning to starboard.' },
          },
        ],
      },
      {
        until: { meet: 'poul' },
        da: { goal: 'Drej til styrbord for Poul, og lyt efter svaret' },
        en: { goal: 'Turn to starboard for Poul and listen for the reply' },
        cards: [
          {
            meet: 'rita',
            view: 'rita',
            study: false,
            da: { title: 'Rita skal vige', text: [
              'Poul gav også én kort tone, da han drejede til styrbord.',
              'Nu kommer Rita fra bagbord. Hun skal vige for dig. Hold kurs og fart, og læg mærke til hendes signal.',
            ] },
            en: { title: 'Rita must give way', text: [
              'Poul also gave one short blast when he turned to starboard.',
              'Now Rita is coming from port. She must give way to you. Keep your course and speed, and notice her signal.',
            ] },
          },
        ],
      },
      {
        until: { meet: 'rita' },
        da: { goal: 'Hold kurs og fart, og lyt efter Ritas signal' },
        en: { goal: 'Keep your course and speed, and listen for Rita\'s signal' },
        cards: [
          {
            answer: 0,
            da: { title: 'Hvad sagde Rita?', text: ['Rita gav én kort tone. Hvad gjorde hun?'],
              options: ['Drejede til styrbord', 'Drejede til bagbord', 'Bakkede'],
              why: ['Rigtigt. Så ved du, at hun har set dig og viger.', 'Nej. Det er to korte. Prøv igen.', 'Nej. Det er tre korte. Prøv igen.'] },
            en: { title: 'What did Rita say?', text: ['Rita gave one short blast. What did she do?'],
              options: ['Turned to starboard', 'Turned to port', 'Went astern'],
              why: ['Correct. So you know that she has seen you and is giving way.', 'No. That is two short. Try again.', 'No. That is three short. Try again.'] },
          },
          {
            blow: 'sssss',
            da: { title: 'Hvis hun ikke viger', text: ['Tænk dig, at Rita bare sejlede videre. Så giver du mindst fem korte og hurtige toner. De betyder: jeg er i tvivl om, hvad du gør.', 'Prøv det med hornet.'],
              right: 'Rigtigt. Alle skibe må give det signal, også sejlbåde.' },
            en: { title: 'If she does not give way', text: ['Imagine that Rita just sailed on. Then you give at least five short, rapid blasts. They mean: I am in doubt about what you are doing.', 'Try it with the horn.'],
              right: 'Correct. Any vessel may give that signal, sailing vessels too.' },
          },
          {
            signals: ['l'],
            da: { title: 'Hvor du ikke kan se om hjørnet', text: [
              'Før et sving i et løb, hvor et andet skib kan være skjult, giver du én lang tone.',
              'Et skib på den anden side, der hører den, svarer med én lang tone.',
            ] },
            en: { title: 'Where you cannot see round the corner', text: [
              'Before a bend in a channel, where another ship may be hidden, you give one prolonged blast.',
              'A ship on the other side that hears it answers with one prolonged blast.',
            ] },
          },
          {
            signals: ['lls', 'llss', 'lsls'],
            da: { title: 'Overhaling i et snævert løb', text: [
              'Skal skibet foran give plads, spørger du først. To lange og én kort: jeg vil overhale på din styrbord side. To lange og to korte: på din bagbord side.',
              'Er det i orden, svarer det lang, kort, lang, kort. Er det i tvivl, svarer det med mindst fem korte.',
            ], captions: ['Styrbord', 'Bagbord', 'I orden'] },
            en: { title: 'Overtaking in a narrow channel', text: [
              'If the ship ahead has to make room, you ask first. Two prolonged and one short: I want to overtake on your starboard side. Two prolonged and two short: on your port side.',
              'If she agrees, she answers prolonged, short, prolonged, short. If she is in doubt, she answers with at least five short blasts.',
            ], captions: ['Starboard', 'Port', 'Agreed'] },
          },
        ],
      },
    ],
  },
  {
    id: 'taagesignaler',
    lesson: 'lydsignaler',
    part: 2,
    show: ['compass', 'minimap'],
    start: { x: -200, z: 1560, heading: 180 },
    da: { title: 'I tåge', text: 'Sejlads i tåge og signalerne, der hører til' },
    en: { title: 'In fog', text: 'Sailing in fog and its signals' },
    steps: [
      {
        cards: [
          {
            fog: 'thick',
            da: { title: 'Tågen kommer', text: [
              'Nu kan du kun se et par hundrede meter. Sæt farten ned, og hav motoren klar, så du hurtigt kan stoppe.',
              'Tænd lanternerne, også om dagen. Hold udkig, og lyt.',
              'Når skibe ikke kan se hinanden, gælder de almindelige vigeregler ikke. Så skal alle passe på.',
            ] },
            en: { title: 'The fog comes', text: [
              'Now you can only see a couple of hundred metres. Slow down and have the engine ready so that you can stop quickly.',
              'Switch on the navigation lights, also by day. Keep a look-out and listen.',
              'When ships cannot see each other, the usual rules for giving way do not apply. Then everyone must take care.',
            ] },
          },
          {
            signals: ['l', 'll', 'lss'],
            da: { title: 'Tågesignaler', text: [
              'Signalet gives mindst hvert andet minut. Én lang: motorskib, der gør fart. To lange: motorskib, der er stoppet, men ikke ligger for anker.',
              'Én lang og to korte: skib, der ikke bare kan vige. Det er sejlskibe, skibe der fisker eller slæber, og skibe der er begrænset i deres evne til at manøvrere, ikke er under kommando eller er hæmmet af dybgangen.',
            ], captions: ['Gør fart', 'Stoppet', 'Sejl, fisk, slæb'] },
            en: { title: 'Fog signals', text: [
              'The signal is given at least every two minutes. One prolonged: power-driven vessel making way. Two prolonged: power-driven vessel that has stopped but is not at anchor.',
              'One prolonged and two short: a vessel that cannot easily give way. That is sailing vessels, vessels fishing or towing, and vessels restricted in their ability to manoeuvre, not under command or constrained by their draught.',
            ], captions: ['Making way', 'Stopped', 'Sail, fish, tow'] },
          },
          {
            blow: 'l',
            da: { title: 'Dit eget signal', text: ['Du sejler for motor og gør fart. Giv dit tågesignal.', 'En båd under 12 m må nøjes med en anden kraftig lyd, men den skal også høres mindst hvert andet minut.'],
              right: 'Rigtigt. Én lang tone.' },
            en: { title: 'Your own signal', text: ['You are under power and making way. Give your fog signal.', 'A boat under 12 m may use another loud sound instead, but it too must be heard at least every two minutes.'],
              right: 'Correct. One prolonged blast.' },
          },
        ],
      },
      {
        until: { kn: [1, 5], hold: 8 },
        da: { goal: 'Sejl langsomt frem: under 5 knob' },
        en: { goal: 'Go slowly ahead: under 5 knots' },
        cards: [
          {
            signals: ['lss'],
            answer: 1,
            da: { title: 'Et signal foran dig', text: ['Du hører det her signal et sted foran dig. Hvad kan det være?'],
              options: ['Et motorskib, der gør fart', 'Et skib, der fisker', 'Et skib for anker'],
              why: ['Nej. Det giver kun én lang tone. Prøv igen.', 'Rigtigt. Det kan også være et sejlskib eller et skib, der slæber.', 'Nej. Det ringer med klokken. Prøv igen.'] },
            en: { title: 'A signal ahead of you', text: ['You hear this signal somewhere ahead of you. What could it be?'],
              options: ['A power-driven vessel making way', 'A vessel engaged in fishing', 'A vessel at anchor'],
              why: ['No. She gives only one prolonged blast. Try again.', 'Correct. It could also be a sailing vessel or a vessel towing.', 'No. She rings her bell. Try again.'] },
          },
          {
            answer: 0,
            da: { title: 'Hvad gør du?', text: ['Signalet kommer et sted forfra, men du kan ikke se skibet.'],
              options: ['Sætter farten helt ned og lytter', 'Drejer til bagbord', 'Holder kurs og fart'],
              why: ['Rigtigt. Sejl kun så hurtigt, at du kan styre, og stop, hvis det er nødvendigt.', 'Nej. Du ved ikke, hvor skibet er, og bagbord skal du helst undgå. Prøv igen.', 'Nej. Den regel gælder kun, når I kan se hinanden. Prøv igen.'] },
            en: { title: 'What do you do?', text: ['The signal comes from somewhere ahead, but you cannot see the ship.'],
              options: ['Slow right down and listen', 'Turn to port', 'Keep my course and speed'],
              why: ['Correct. Go only as fast as you need to steer, and stop if necessary.', 'No. You do not know where the ship is, and turning to port should be avoided. Try again.', 'No. That rule only applies when you can see each other. Try again.'] },
          },
        ],
      },
      {
        until: { kn: [-1, 2], hold: 4 },
        da: { goal: 'Sæt farten ned til under 2 knob, og lyt' },
        en: { goal: 'Slow down to under 2 knots and listen' },
        cards: [
          {
            meet: 'vera',
            view: 'vera',
            study: false,
            da: { title: 'Der er hun', text: [
              'Vera dukker op af tågen om bagbord. Hun fisker, og derfor gav hun én lang og to korte.',
              'Nu kan I se hinanden, så vigereglerne gælder igen: du viger for et skib, der fisker.',
            ] },
            en: { title: 'There she is', text: [
              'Vera appears out of the fog to port. She is fishing, and that is why she gave one prolonged and two short blasts.',
              'Now you can see each other, so the rules for giving way apply again: you give way to a vessel engaged in fishing.',
            ] },
          },
        ],
      },
      {
        until: { meet: 'vera' },
        da: { goal: 'Vig for Vera, og gå agten om hende' },
        en: { goal: 'Give way to Vera and pass astern of her' },
        cards: [
          {
            signals: ['b', 'bg', 'kkkbkkk'],
            da: { title: 'Skibe, der ligger stille', text: [
              'Et skib for anker ringer hurtigt med klokken i ca. 5 sekunder, mindst hvert minut. Er det 100 m eller længere, ringer klokken forude, og derefter lyder en gong agter.',
              'Et skib på grund gør det samme, men med tre tydelige slag på klokken før og efter.',
            ], captions: ['Anker', '100 m+', 'På grund'] },
            en: { title: 'Ships that lie still', text: [
              'A vessel at anchor rings her bell rapidly for about 5 seconds, at least every minute. If she is 100 m or longer, the bell rings forward and then a gong sounds aft.',
              'A vessel aground does the same, but with three distinct strokes on the bell before and after.',
            ], captions: ['Anchor', '100 m+', 'Aground'] },
          },
          {
            signals: ['lsss', 'lssss'],
            da: { title: 'To mere', text: [
              'Et skib, der bliver slæbt og har folk om bord, giver én lang og tre korte, lige efter slæbebådens signal.',
              'En lodsbåd kan give fire korte efter sit almindelige signal.',
              'Hører du et tågehorn, der lyder uden ophold, er det et nødsignal.',
            ], captions: ['Slæbes', 'Lodsbåd'] },
            en: { title: 'Two more', text: [
              'A vessel being towed with people on board gives one prolonged and three short, right after the tug\'s signal.',
              'A pilot vessel may give four short blasts after her usual signal.',
              'If you hear a foghorn sounding without a break, it is a distress signal.',
            ], captions: ['Towed', 'Pilot vessel'] },
          },
        ],
      },
    ],
  },
  {
    id: 'hvad-hoerer-du',
    lesson: 'lydsignaler',
    part: 3,
    show: ['compass', 'minimap'],
    start: { x: -200, z: 1950, heading: 0 },
    da: { title: 'Hvad hører du?', text: 'Otte signaler at lytte til og svare på' },
    en: { title: 'What do you hear?', text: 'Eight signals to listen to and answer' },
    steps: [
      {
        cards: [
          {
            signals: ['ss'],
            answer: 1,
            da: { title: '1. I klart vejr', text: ['Et motorskib i nærheden giver det her signal. Hvad gør det?'],
              options: ['Drejer til styrbord', 'Drejer til bagbord', 'Bakker'],
              why: ['Nej. Det er én kort. Prøv igen.', 'Rigtigt. To korte er bagbord.', 'Nej. Det er tre korte. Prøv igen.'] },
            en: { title: '1. In clear weather', text: ['A power-driven vessel nearby gives this signal. What is she doing?'],
              options: ['Turning to starboard', 'Turning to port', 'Going astern'],
              why: ['No. That is one short. Try again.', 'Correct. Two short is port.', 'No. That is three short. Try again.'] },
          },
          {
            signals: ['sssss'],
            answer: 2,
            da: { title: '2. I klart vejr', text: ['Du er på vej tæt ind foran en coaster, og den giver det her signal. Hvad mener den?'],
              options: ['God tur', 'Jeg stopper', 'Jeg er i tvivl om, hvad du gør'],
              why: ['Nej. Det er en advarsel. Prøv igen.', 'Nej. Prøv igen.', 'Rigtigt. Gør noget tydeligt med det samme.'] },
            en: { title: '2. In clear weather', text: ['You are heading close in front of a coaster, and she gives this signal. What does she mean?'],
              options: ['Have a nice trip', 'I am stopping', 'I am in doubt about what you are doing'],
              why: ['No. It is a warning. Try again.', 'No. Try again.', 'Correct. Do something clear at once.'] },
          },
          {
            signals: ['lls'],
            answer: 0,
            da: { title: '3. I et snævert løb', text: ['Et skib agten for dig giver det her signal. Hvad vil det?'],
              options: ['Overhale på min styrbord side', 'Overhale på min bagbord side', 'Have mig til at stoppe'],
              why: ['Rigtigt. Den sidste korte tone er som ved et drej: én er styrbord.', 'Nej. Det er to lange og to korte. Prøv igen.', 'Nej. Prøv igen.'] },
            en: { title: '3. In a narrow channel', text: ['A ship astern of you gives this signal. What does she want?'],
              options: ['To overtake on my starboard side', 'To overtake on my port side', 'Me to stop'],
              why: ['Correct. The last short blast is as for a turn: one is starboard.', 'No. That is two prolonged and two short. Try again.', 'No. Try again.'] },
          },
          {
            fog: 'thick',
            signals: ['ll'],
            answer: 1,
            da: { title: '4. I tåge', text: ['Hvad hører du?'],
              options: ['Motorskib, der gør fart', 'Motorskib, der er stoppet', 'Skib for anker'],
              why: ['Nej. Det er én lang. Prøv igen.', 'Rigtigt. Det ligger stille, men ikke for anker.', 'Nej. Det bruger klokken. Prøv igen.'] },
            en: { title: '4. In fog', text: ['What do you hear?'],
              options: ['Power-driven vessel making way', 'Power-driven vessel, stopped', 'Vessel at anchor'],
              why: ['No. That is one prolonged. Try again.', 'Correct. She lies still, but not at anchor.', 'No. She uses her bell. Try again.'] },
          },
          {
            signals: ['b'],
            answer: 2,
            da: { title: '5. I tåge', text: ['Hvad hører du?'],
              options: ['Skib på grund', 'Skib, der slæbes', 'Skib for anker'],
              why: ['Nej. Så er der tre slag før og efter. Prøv igen.', 'Nej. Det giver én lang og tre korte. Prøv igen.', 'Rigtigt. Det er under 100 m, for der er ingen gong.'] },
            en: { title: '5. In fog', text: ['What do you hear?'],
              options: ['Vessel aground', 'Vessel being towed', 'Vessel at anchor'],
              why: ['No. Then there are three strokes before and after. Try again.', 'No. She gives one prolonged and three short. Try again.', 'Correct. She is under 100 m, because there is no gong.'] },
          },
          {
            signals: ['lss', 'lsss'],
            answer: 0,
            da: { title: '6. I tåge', text: ['Først hører du det ene signal og lige efter det andet. Hvad er det?'],
              options: ['Et slæb', 'To sejlbåde', 'En lodsbåd'],
              why: ['Rigtigt. Først slæbebåden, så skibet, der slæbes. Hold dig langt væk, der er en slæbeline imellem dem.', 'Nej. De giver begge én lang og to korte. Prøv igen.', 'Nej. Den kan give fire korte til sidst. Prøv igen.'], captions: ['Først', 'Så'] },
            en: { title: '6. In fog', text: ['First you hear one signal and right after it the other. What is it?'],
              options: ['A tow', 'Two sailing vessels', 'A pilot vessel'],
              why: ['Correct. First the tug, then the vessel being towed. Keep well away, there is a towline between them.', 'No. They both give one prolonged and two short. Try again.', 'No. She may give four short at the end. Try again.'], captions: ['First', 'Then'] },
          },
          {
            blow: 'l',
            da: { title: '7. Din tur', text: ['Du er i en sejlbåd på 13 m i tåge. Sejlene er oppe, og motoren trækker båden frem. Hvilket signal giver du?'],
              right: 'Rigtigt. Når motoren er i brug, er du et motorskib: én lang.' },
            en: { title: '7. Your turn', text: ['You are in a 13 m sailing boat in fog. The sails are up, and the engine is driving the boat ahead. Which signal do you give?'],
              right: 'Correct. With the engine in use you are a power-driven vessel: one prolonged.' },
          },
          {
            blow: 'lss',
            da: { title: '8. Din tur', text: ['Nu slukker du motoren og sejler for sejl alene, stadig i tåge. Hvilket signal giver du?'],
              right: 'Rigtigt. Én lang og to korte.' },
            en: { title: '8. Your turn', text: ['Now you switch off the engine and use only the sails, still in fog. Which signal do you give?'],
              right: 'Correct. One prolonged and two short.' },
          },
          {
            fog: 'none',
            da: { title: 'Det har du lært', text: [
              'I klart vejr: én kort er styrbord, to er bagbord, tre er bak, og mindst fem er tvivl.',
              'I tåge: én lang er motorskib med fart, to lange er stoppet, én lang og to korte er blandt andet sejl og fiskeri. Klokke er anker eller grund.',
              'Og i tåge: sæt farten ned, lyt, og vær klar til at stoppe.',
            ] },
            en: { title: 'What you have learned', text: [
              'In clear weather: one short is starboard, two is port, three is astern, and at least five is doubt.',
              'In fog: one prolonged is a power-driven vessel making way, two prolonged is stopped, one prolonged and two short is among others sail and fishing. A bell is anchor or aground.',
              'And in fog: slow down, listen and be ready to stop.',
            ] },
          },
        ],
      },
    ],
  },
  // ---------- Nødsignaler ----------
  // The ships in distress are in js/lesson-ships.js, and what they show is drawn in js/distress.js.
  {
    id: 'roede-signaler',
    lesson: 'noedsignaler',
    part: 1,
    show: ['compass', 'minimap'],
    start: { x: 250, z: 2250, heading: 0 },
    da: { title: 'De røde signaler', text: 'Raket, håndblus, orange røg og flammer' },
    en: { title: 'The red signals', text: 'Rocket, hand flare, orange smoke and flames' },
    steps: [
      {
        cards: [
          {
            drawings: ['distress:rocket'],
            da: { title: 'Hvornår er det nød?', text: [
              'Nødsignaler bruger du kun, når mennesker er i fare, og I har brug for hjælp med det samme. Det er føreren, der bestemmer det.',
              'Det er forbudt at bruge dem ellers. Du kan blive straffet og komme til at betale for redningen.',
            ] },
            en: { title: 'When is it distress?', text: [
              'You only use distress signals when people are in danger and you need help at once. The skipper decides.',
              'Using them for anything else is forbidden. You can be punished and have to pay for the rescue.',
            ] },
          },
          {
            drawings: ['distress:rocket', 'distress:flare', 'distress:smoke', 'distress:flames'],
            distress: { sille: ['rocket'] },
            da: { title: 'Røde, ses og høres', text: [
              'Husk nødsignalerne i tre grupper med fire i hver: de røde, dem man ser, og dem man hører. Her er de røde.',
              'Det her er en øvelse. Et sted på vandet ligger båden Sille og skyder en raket op. Hold udkig.',
            ], captions: ['Raket', 'Håndblus', 'Orange røg', 'Flammer'] },
            en: { title: 'Red, seen and heard', text: [
              'Remember the distress signals in three groups of four: the red ones, those you see and those you hear. Here are the red ones.',
              'This is an exercise. Somewhere on the water the boat Sille is firing a rocket. Keep a look-out.',
            ], captions: ['Rocket', 'Hand flare', 'Orange smoke', 'Flames'] },
          },
        ],
      },
      {
        until: { towards: 'sille', hold: 3 },
        look: false,
        da: { goal: 'Find den røde raket, og drej stævnen mod den' },
        en: { goal: 'Find the red rocket and turn the bow towards it' },
        cards: [
          {
            drawings: ['distress:rocket', 'distress:stars'],
            da: { title: 'Rød raket', text: [
              'En faldskærmsraket går op i ca. 300 meters højde og lyser rødt i omkring 40 sekunder, mens den daler. Derfor kan den ses langt væk.',
              'Andre raketter kaster røde stjerner. Dem skyder man af én ad gangen med korte mellemrum.',
              'Har du kun få raketter, så gem dem, til du tror, at nogen kan se dem.',
            ], captions: ['Faldskærm', 'Stjerner'] },
            en: { title: 'Red rocket', text: [
              'A parachute rocket climbs to about 300 metres and burns red for around 40 seconds as it comes down. That is why it can be seen far away.',
              'Other rockets throw red stars. They are fired one at a time at short intervals.',
              'If you only have a few rockets, save them until you think someone can see them.',
            ], captions: ['Parachute', 'Stars'] },
          },
        ],
      },
      {
        at: { x: -485, z: 2058, r: 35 },
        da: { goal: 'Sejl hen mod Sille' },
        en: { goal: 'Sail towards Sille' },
        cards: [
          {
            view: 'sille',
            study: false,
            distress: { sille: ['flare'] },
            da: { title: 'Håndblus', text: [
              'Et rødt håndblus brænder i ca. 1 minut og kan ses et par sømil væk. Brug det, når hjælpen er tæt på, så de kan finde dig.',
              'Hold det ud over siden i læ, så gløderne ikke falder ned i båden.',
              'Et hvidt håndblus er ikke et nødsignal. Det bruger du for at blive set, så ingen sejler ind i dig.',
            ] },
            en: { title: 'Hand flare', text: [
              'A red hand flare burns for about 1 minute and can be seen a couple of nautical miles away. Use it when help is near, so they can find you.',
              'Hold it out over the lee side so that the embers do not fall into the boat.',
              'A white hand flare is not a distress signal. You use it to be seen, so that nobody runs into you.',
            ] },
          },
          {
            view: 'sille',
            study: false,
            distress: { sille: ['smoke'] },
            da: { title: 'Orange røg', text: [
              'Et røgsignal flyder på vandet og giver tyk orange røg i ca. 3 minutter.',
              'Det virker kun om dagen. Det er godt, når der kommer en helikopter, for røgen viser også, hvor vinden kommer fra.',
            ] },
            en: { title: 'Orange smoke', text: [
              'A smoke signal floats on the water and gives off thick orange smoke for about 3 minutes.',
              'It only works by day. It is good when a helicopter is coming, because the smoke also shows where the wind is from.',
            ] },
          },
          {
            drawings: ['distress:flames'],
            da: { title: 'Flammer om bord', text: [
              'Det sidste røde signal er flammer, fx fra en tønde med tjære eller olie.',
              'Det er et gammelt signal. Brug det ikke i en fritidsbåd, men kend det, hvis du ser det.',
            ] },
            en: { title: 'Flames on board', text: [
              'The last red signal is flames, for example from a barrel of tar or oil.',
              'It is an old signal. Do not use it in a pleasure boat, but know it if you see it.',
            ] },
          },
          {
            answer: 1,
            da: { title: 'Helikopteren kommer', text: ['Det er dag, og du kan høre redningshelikopteren tæt på. Hvad bruger du?'],
              options: ['En faldskærmsraket', 'Orange røg', 'Et hvidt håndblus'],
              why: ['Nej. En raket er farlig for helikopteren, når den er tæt på. Prøv igen.', 'Rigtigt. Den ses godt oppefra og viser vinden.', 'Nej. Det er ikke et nødsignal. Prøv igen.'] },
            en: { title: 'The helicopter is coming', text: ['It is day, and you can hear the rescue helicopter close by. What do you use?'],
              options: ['A parachute rocket', 'Orange smoke', 'A white hand flare'],
              why: ['No. A rocket is dangerous to the helicopter when it is close. Try again.', 'Correct. It is easy to see from above and shows the wind.', 'No. That is not a distress signal. Try again.'] },
          },
          {
            distress: {},
            da: { title: 'Rødt og orange er nød', text: [
              'Raketten ses længst væk. Håndblusset viser, hvor du er, når hjælpen er tæt på. Røgen er til om dagen.',
              'Øvelsen er slut, og alle på Sille har det godt.',
            ] },
            en: { title: 'Red and orange mean distress', text: [
              'The rocket is seen furthest away. The hand flare shows where you are when help is near. The smoke is for daytime.',
              'The exercise is over, and everyone on Sille is fine.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'ses-og-hoeres',
    lesson: 'noedsignaler',
    part: 2,
    show: ['compass', 'minimap'],
    start: { x: -430, z: 1860, heading: 0 },
    da: { title: 'Dem man ser og hører', text: 'Flag, arme, SOS, skud og tågehorn' },
    en: { title: 'Those you see and hear', text: 'Flags, arms, SOS, shots and foghorn' },
    steps: [
      {
        cards: [
          {
            drawings: ['distress:flags', 'distress:square', 'distress:arms', 'distress:sos'],
            distress: { rikke: ['flags'] },
            da: { title: 'Fire, du ser', text: [
              'De næste fire virker, når nogen er tæt nok på til at se dig. Du kan bruge dem, selv om du ikke har raketter om bord.',
              'Sejlbåden Rikke viser dem for dig.',
            ], captions: ['N over C', 'Flag, kugle', 'Arme', 'SOS'] },
            en: { title: 'Four you see', text: [
              'The next four work when someone is near enough to see you. You can use them even if you have no rockets on board.',
              'The sailing boat Rikke will show them to you.',
            ], captions: ['N over C', 'Flag, ball', 'Arms', 'SOS'] },
          },
        ],
      },
      {
        at: { x: -290, z: 1630, r: 30 },
        da: { goal: 'Sejl hen til Rikke' },
        en: { goal: 'Sail to Rikke' },
        cards: [
          {
            view: 'rikke',
            study: false,
            da: { title: 'Flag N over flag C', text: [
              'N er ternet i blåt og hvidt. C har striber: blå, hvid, rød, hvid og blå.',
              'Sammen, med N øverst, betyder de: jeg er i nød og har brug for hjælp med det samme.',
            ] },
            en: { title: 'Flag N over flag C', text: [
              'N is chequered in blue and white. C has stripes: blue, white, red, white and blue.',
              'Together, with N on top, they mean: I am in distress and need help at once.',
            ] },
          },
          {
            view: 'rikke',
            study: false,
            distress: { rikke: ['square'] },
            da: { title: 'Firkantet flag og kugle', text: [
              'Et firkantet flag med en kugle over eller under sig er også nød. Flaget må have alle farver.',
              'Kuglen behøver bare at ligne en kugle. Det kan være en rund fender.',
            ] },
            en: { title: 'Square flag and ball', text: [
              'A square flag with a ball above or below it also means distress. The flag may be any colour.',
              'The ball only has to look like a ball. It can be a round fender.',
            ] },
          },
          {
            view: 'rikke',
            study: false,
            aim: { x: 0.5, y: 1.9, z: 3.4, h: 4.6 },
            distress: { rikke: ['arms'] },
            da: { title: 'Arme op og ned', text: [
              'Stræk armene ud til hver side, og løft og sænk dem langsomt, igen og igen.',
              'Vinker du bare med den ene arm, tror de andre, at du siger hej.',
            ] },
            en: { title: 'Arms up and down', text: [
              'Stretch your arms out to each side and raise and lower them slowly, again and again.',
              'If you just wave one arm, the others think you are saying hello.',
            ] },
          },
          {
            view: 'rikke',
            study: false,
            night: true,
            aim: { x: 0.5, y: 2.2, z: 3.4, h: 7 },
            distress: { rikke: ['sos'] },
            da: { title: 'SOS med lys', text: [
              'Om natten kan du blinke SOS med en lygte: tre korte, tre lange, tre korte. Hold en pause, og begynd forfra.',
            ] },
            en: { title: 'SOS with a light', text: [
              'At night you can flash SOS with a torch: three short, three long, three short. Pause, and begin again.',
            ] },
          },
          {
            night: false,
            distress: { tove: ['horn'] },
            fog: 'thick',
            signals: ['x', 'c', '...---...'],
            da: { title: 'Fire, du hører', text: [
              'Skud eller knald med ca. 1 minut imellem. Et tågehorn, der lyder uden ophold. SOS med horn eller fløjte. Tryk på billederne, og hør dem.',
              'Den fjerde er MAYDAY i radioen. Den kommer i næste del.',
              'Nu bliver det tåget. Et sted forude lyder et horn.',
            ], captions: ['Skud', 'Tågehorn', 'SOS'] },
            en: { title: 'Four you hear', text: [
              'Shots or bangs about 1 minute apart. A foghorn sounding without a break. SOS with a horn or whistle. Press the pictures to hear them.',
              'The fourth is MAYDAY on the radio. It comes in the next part.',
              'Now fog is coming. Somewhere ahead a horn is sounding.',
            ], captions: ['Shot', 'Foghorn', 'SOS'] },
          },
        ],
      },
      {
        at: { x: -580, z: 1422, r: 35 },
        look: false,
        da: { goal: 'Sejl langsomt gennem tågen hen mod hornet' },
        en: { goal: 'Sail slowly through the fog towards the horn' },
        cards: [
          {
            view: 'tove',
            study: false,
            da: { title: 'Et horn uden ophold', text: [
              'Et almindeligt tågesignal kommer mindst hvert andet minut, og der er stille imellem.',
              'Toves horn holder ikke op. Derfor ved du, at det er et nødsignal.',
            ] },
            en: { title: 'A horn without a break', text: [
              'An ordinary fog signal comes at least every two minutes, with silence in between.',
              'Tove\'s horn does not stop. That is how you know it is a distress signal.',
            ] },
          },
          {
            distress: {},
            blow: 'ssslllsss',
            da: { title: 'Giv SOS med hornet', text: ['Prøv selv: tre korte, tre lange og tre korte. Hold de lange i mindst 4 sekunder.'],
              right: 'Rigtigt. Det kan alle kende.' },
            en: { title: 'Give SOS with the horn', text: ['Try it yourself: three short, three long and three short. Hold the long ones for at least 4 seconds.'],
              right: 'Correct. Everyone knows that one.' },
          },
          {
            fog: 'none',
            da: { title: 'Otte af tolv', text: [
              'Ses: N over C, firkantet flag med kugle, arme op og ned, SOS med lys.',
              'Høres: skud hvert minut, tågehorn uden ophold, SOS med horn og MAYDAY i radioen.',
              'Radioen er den bedste af dem alle, for den når længst. Den lærer du nu.',
            ] },
            en: { title: 'Eight of twelve', text: [
              'Seen: N over C, square flag with ball, arms up and down, SOS with a light.',
              'Heard: a shot every minute, foghorn without a break, SOS with a horn and MAYDAY on the radio.',
              'The radio is the best of them all because it reaches furthest. You will learn it now.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'kald-hjaelp',
    lesson: 'noedsignaler',
    part: 3,
    show: ['compass', 'minimap'],
    start: { x: -760, z: 1560, heading: 270 },
    da: { title: 'Kald hjælp', text: 'DISTRESS-knappen, MAYDAY, 112 og nødsendere' },
    en: { title: 'Calling for help', text: 'The DISTRESS button, MAYDAY, 112 and beacons' },
    steps: [
      {
        cards: [
          {
            da: { title: 'Radio eller telefon?', text: [
              'VHF-radio: både Lyngby Radio og skibene omkring dig hører dig. Et skib i nærheden kan måske være hos dig om få minutter.',
              'Mobil, 112: kun alarmcentralen hører dig, og kun hvor der er dækning. Til gengæld får de som regel din position med opkaldet.',
              'Har du begge dele, så begynd med VHF.',
            ] },
            en: { title: 'Radio or phone?', text: [
              'VHF radio: both Lyngby Radio and the ships around you hear you. A ship nearby may be with you in a few minutes.',
              'Mobile, 112: only the emergency centre hears you, and only where there is coverage. On the other hand they usually get your position with the call.',
              'If you have both, begin with VHF.',
            ] },
          },
          {
            answer: 1,
            da: { title: 'Tænk, hvis det var dig', text: ['Du har ramt noget i vandet. Båden tager vand ind hurtigere, end I kan øse. Hvad gør du?'],
              options: ['Øser videre og venter med at kalde', 'Får veste på alle og kalder hjælp nu', 'Ringer hjem'],
              why: ['Nej. Kald, mens radioen stadig virker. Prøv igen.', 'Rigtigt. Bliver det ikke så slemt, kan du melde det bagefter.', 'Nej. Brug tiden på dem, der kan hjælpe. Prøv igen.'] },
            en: { title: 'Imagine it was you', text: ['You have hit something in the water. The boat takes in water faster than you can bail. What do you do?'],
              options: ['Keep bailing and wait before calling', 'Get life jackets on everyone and call for help now', 'Phone home'],
              why: ['No. Call while the radio still works. Try again.', 'Correct. If it turns out less serious, you can report that afterwards.', 'No. Spend the time on those who can help. Try again.'] },
          },
          {
            distressButton: true,
            da: { title: 'DISTRESS-knappen', text: [
              'En VHF med DSC har en rød knap under et låg. Den sender en digital nødalarm på kanal 70. Er GPS\'en koblet til, sendes din position med.',
              'Hold knappen nede i ca. 5 sekunder.',
            ],
              short: 'Du slap for tidligt. Hold den nede, til alarmen er sendt.',
              right: 'Rigtigt. Nu ved de, hvem du er, og hvor du er. Gå videre på kanal 16, og fortæl resten.' },
            en: { title: 'The DISTRESS button', text: [
              'A VHF radio with DSC has a red button under a cover. It sends a digital distress alert on channel 70. If the GPS is connected, your position goes with it.',
              'Hold the button down for about 5 seconds.',
            ],
              short: 'You let go too soon. Hold it down until the alert has been sent.',
              right: 'Correct. Now they know who you are and where you are. Go on to channel 16 and tell them the rest.' },
          },
          {
            order: true,
            da: { title: 'MAYDAY på kanal 16', text: ['Båden hedder Ternen. Sæt meldingen sammen: tryk på linjerne i den rækkefølge, du vil sige dem.'],
              lines: ['MAYDAY, MAYDAY, MAYDAY', 'Her er Ternen, Ternen, Ternen. Kaldesignal og MMSI-nummer', 'Vores position er {pos}', 'Vi tager vand ind og er ved at synke', 'Vi har brug for hjælp med det samme', 'Vi er 3 om bord i en hvid motorbåd. Skifter'],
              wrong: 'Ikke endnu. Først at det er nød, så hvem, hvor, hvad der er sket, hvad I har brug for, og til sidst hvor mange I er.',
              right: 'Rigtigt: nød, hvem, hvor, hvad, hvilken hjælp, hvor mange. Navnet siger du tre gange, så det kan høres gennem støj.' },
            en: { title: 'MAYDAY on channel 16', text: ['The boat is called Ternen. Put the message together: press the lines in the order you would say them.'],
              lines: ['MAYDAY, MAYDAY, MAYDAY', 'This is Ternen, Ternen, Ternen. Call sign and MMSI number', 'Our position is {pos}', 'We are taking in water and sinking', 'We need help at once', 'We are 3 on board a white motorboat. Over'],
              wrong: 'Not yet. First that it is distress, then who, where, what has happened, what you need, and last how many you are.',
              right: 'Correct: distress, who, where, what, which help, how many. You say the name three times so that it can be heard through noise.' },
          },
          {
            da: { title: 'Når du har kaldt', text: [
              'Slip knappen på mikrofonen, og lyt. Bliv på kanal 16, og svar på det, de spørger om.',
              'Får du ikke svar, så giv hele meldingen igen.',
              'Bliv ved båden, så længe den flyder. Den er lettere at finde end et menneske i vandet.',
            ] },
            en: { title: 'When you have called', text: [
              'Let go of the microphone button and listen. Stay on channel 16 and answer their questions.',
              'If you get no answer, give the whole message again.',
              'Stay with the boat as long as it floats. It is easier to find than a person in the water.',
            ] },
          },
          {
            answer: 2,
            da: { title: 'Ring 112', text: ['Du har kun en telefon. Forbindelsen er dårlig og kan blive afbrudt. Hvad siger du lige efter, at det er en søulykke?'],
              options: ['Hvad båden er værd', 'Hvordan det skete', 'Hvor I er'],
              why: ['Nej. Prøv igen.', 'Nej, ikke først. Bliver I afbrudt, skal de vide, hvor de skal sejle hen. Prøv igen.', 'Rigtigt. Derefter hvad der er sket, hvor mange I er, og hvordan båden ser ud.'] },
            en: { title: 'Phone 112', text: ['You only have a phone. The connection is poor and may be cut off. What do you say right after telling them it is an accident at sea?'],
              options: ['What the boat is worth', 'How it happened', 'Where you are'],
              why: ['No. Try again.', 'No, not first. If you are cut off, they must know where to go. Try again.', 'Correct. Then what has happened, how many you are and what the boat looks like.'] },
          },
          {
            drawings: ['distress:epirb', 'distress:plb'],
            da: { title: 'Nødsendere', text: [
              'De sender et nødsignal og din position til en satellit og virker i hele verden, også uden radio og telefon.',
              'EPIRB hører til båden og begynder selv at sende, når den kommer i vandet. Den sender i mindst 48 timer.',
              'PLB er lille og kan sidde på vesten. Den tænder du selv, og den sender i mindst 24 timer.',
            ], captions: ['EPIRB', 'PLB'] },
            en: { title: 'Distress beacons', text: [
              'They send a distress signal and your position to a satellite and work all over the world, even without radio or phone.',
              'An EPIRB belongs to the boat and starts sending by itself when it gets into the water. It sends for at least 48 hours.',
              'A PLB is small and can sit on your life jacket. You switch it on yourself, and it sends for at least 24 hours.',
            ], captions: ['EPIRB', 'PLB'] },
          },
          {
            answer: 0,
            da: { title: 'Det var en fejl', text: ['Et barn om bord har trykket på DISTRESS-knappen, og alarmen er sendt. Hvad gør du?'],
              options: ['Kalder på kanal 16 og siger, at det var en fejl', 'Slukker radioen', 'Ingenting, det opdager de nok'],
              why: ['Rigtigt. Ellers leder de efter dig, mens andre måske har brug for hjælp.', 'Nej. Så tror de, at båden er sunket. Prøv igen.', 'Nej. De sender hjælp af sted. Prøv igen.'] },
            en: { title: 'It was a mistake', text: ['A child on board has pressed the DISTRESS button, and the alert has been sent. What do you do?'],
              options: ['Call on channel 16 and say that it was a mistake', 'Switch off the radio', 'Nothing, they will find out'],
              why: ['Correct. Otherwise they search for you while others may need help.', 'No. Then they think the boat has sunk. Try again.', 'No. They will send help. Try again.'] },
          },
          {
            da: { title: 'Husk', text: [
              'DISTRESS i 5 sekunder. Så MAYDAY på kanal 16: nød, hvem, hvor, hvad, hvilken hjælp, hvor mange.',
              'Uden radio: 112, og begynd med hvor I er.',
              'Du skal have et certifikat for at bruge VHF til hverdag. Lær alligevel alle om bord at kalde hjælp, hvis der sker dig noget.',
            ] },
            en: { title: 'Remember', text: [
              'DISTRESS for 5 seconds. Then MAYDAY on channel 16: distress, who, where, what, which help, how many.',
              'Without a radio: 112, and begin with where you are.',
              'You need a certificate to use VHF every day. Even so, teach everyone on board to call for help in case something happens to you.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'noed-eller-ej',
    lesson: 'noedsignaler',
    part: 4,
    show: ['compass', 'minimap'],
    start: { x: -900, z: 1640, heading: 200 },
    da: { title: 'Nød eller ej?', text: 'Otte signaler, og ikke alle betyder nød' },
    en: { title: 'Distress or not?', text: 'Eight signals, and not all mean distress' },
    steps: [
      {
        cards: [
          {
            drawings: ['distress:rocket-green', 'distress:rocket-white', 'distress:rope'],
            da: { title: 'Når det ikke er nød', text: [
              'Er motoren gået i stå, men ingen er i fare, så bruger du et opmærksomhedssignal i stedet.',
              'Grøn raket om dagen eller hvid om natten: jeg vil gerne i kontakt med jer. Sving med en tovende: jeg vil gerne slæbes.',
            ], captions: ['Grøn', 'Hvid', 'Tovende'] },
            en: { title: 'When it is not distress', text: [
              'If the engine has stopped but nobody is in danger, you use a signal to attract attention instead.',
              'Green rocket by day or white at night: I would like to contact you. Swinging a rope end: I would like a tow.',
            ], captions: ['Green', 'White', 'Rope end'] },
          },
          {
            drawings: ['distress:rocket-green'],
            answer: 1,
            da: { title: '1. Grøn raket', text: ['Er det et nødsignal?'],
              options: ['Ja, alle raketter er nød', 'Nej, de vil i kontakt med nogen'],
              why: ['Nej. Kun røde raketter er nød. Prøv igen.', 'Rigtigt. Sejl alligevel nærmere, eller kald dem på VHF, hvis du kan.'] },
            en: { title: '1. Green rocket', text: ['Is it a distress signal?'],
              options: ['Yes, all rockets mean distress', 'No, they want to contact someone'],
              why: ['No. Only red rockets mean distress. Try again.', 'Correct. Still, go closer or call them on VHF if you can.'] },
          },
          {
            drawings: ['distress:smoke'],
            answer: 0,
            da: { title: '2. Orange røg', text: ['Er det et nødsignal?'],
              options: ['Ja', 'Nej, det er en øvelse'],
              why: ['Rigtigt. Orange røg er altid nød.', 'Det kan du ikke vide. Gå ud fra, at det er alvor. Prøv igen.'] },
            en: { title: '2. Orange smoke', text: ['Is it a distress signal?'],
              options: ['Yes', 'No, it is an exercise'],
              why: ['Correct. Orange smoke always means distress.', 'You cannot know that. Assume it is real. Try again.'] },
          },
          {
            drawings: ['distress:flag-v'],
            answer: 1,
            da: { title: '3. Flag V', text: ['Hvidt flag med rødt kryds. Det betyder: jeg har brug for hjælp. Er det et nødsignal?'],
              options: ['Ja', 'Nej'],
              why: ['Nej. De har brug for hjælp, men ingen er i livsfare. Prøv igen.', 'Rigtigt. Nød med flag er N over C, eller et firkantet flag med en kugle.'] },
            en: { title: '3. Flag V', text: ['White flag with a red cross. It means: I require assistance. Is it a distress signal?'],
              options: ['Yes', 'No'],
              why: ['No. They need help, but no lives are in danger. Try again.', 'Correct. Distress with flags is N over C, or a square flag with a ball.'] },
          },
          {
            drawings: ['distress:square'],
            answer: 0,
            da: { title: '4. I masten', text: ['Hvad betyder det her?'],
              options: ['De er i nød', 'De ligger for anker', 'De fisker'],
              why: ['Rigtigt. Firkantet flag og kugle.', 'Nej. Så er der kun en kugle. Prøv igen.', 'Nej. Det er to kegler med spidserne mod hinanden. Prøv igen.'] },
            en: { title: '4. In the mast', text: ['What does this mean?'],
              options: ['They are in distress', 'They are at anchor', 'They are fishing'],
              why: ['Correct. Square flag and ball.', 'No. Then there is only a ball. Try again.', 'No. That is two cones with their points together. Try again.'] },
          },
          {
            signals: ['sssss'],
            answer: 2,
            da: { title: '5. Lyt', text: ['Et skib giver det her signal. Hvad betyder det?'],
              options: ['Nød', 'Det drejer til bagbord', 'Det er i tvivl om, hvad du gør'],
              why: ['Nej. I et nødsignal lyder hornet uden ophold, eller det giver SOS. Prøv igen.', 'Nej. Det er to korte. Prøv igen.', 'Rigtigt. Vis tydeligt, hvad du vil.'] },
            en: { title: '5. Listen', text: ['A ship gives this signal. What does it mean?'],
              options: ['Distress', 'She is turning to port', 'She is in doubt about what you are doing'],
              why: ['No. In distress the horn sounds without a break or gives SOS. Try again.', 'No. That is two short. Try again.', 'Correct. Show clearly what you intend.'] },
          },
          {
            signals: ['c'],
            answer: 0,
            da: { title: '6. Lyt igen', text: ['Hornet bliver bare ved. Hvad er det?'],
              options: ['Et nødsignal', 'Et motorskib i tåge', 'Et skib for anker'],
              why: ['Rigtigt. Et tågehorn uden ophold er nød.', 'Nej. Det giver én lang tone mindst hvert andet minut. Prøv igen.', 'Nej. Det ringer med klokken. Prøv igen.'] },
            en: { title: '6. Listen again', text: ['The horn just goes on. What is it?'],
              options: ['A distress signal', 'A power-driven vessel in fog', 'A vessel at anchor'],
              why: ['Correct. A foghorn without a break means distress.', 'No. She gives one prolonged blast at least every two minutes. Try again.', 'No. She rings her bell. Try again.'] },
          },
          {
            answer: 1,
            da: { title: '7. Motoren er gået i stå', text: ['Det er stille vejr midt på dagen. Motoren vil ikke starte, og du driver langsomt ud på åbent vand. Alle har det godt. Hvad gør du?'],
              options: ['Skyder en rød raket op', 'Kalder en redningstjeneste eller en båd i nærheden', 'Sender MAYDAY'],
              why: ['Nej. Ingen er i fare. Prøv igen.', 'Rigtigt. Kast også anker, hvis du kan. Bliver det farligt, må du bruge nødsignaler.', 'Nej. MAYDAY er kun, når nogen er i fare. Prøv igen.'] },
            en: { title: '7. The engine has stopped', text: ['It is calm weather in the middle of the day. The engine will not start, and you drift slowly out into open water. Everyone is fine. What do you do?'],
              options: ['Fire a red rocket', 'Call a rescue service or a boat nearby', 'Send MAYDAY'],
              why: ['No. Nobody is in danger. Try again.', 'Correct. Drop the anchor too if you can. If it becomes dangerous, you may use distress signals.', 'No. MAYDAY is only when someone is in danger. Try again.'] },
          },
          {
            drawings: ['distress:arms'],
            answer: 0,
            da: { title: '8. En mand i en jolle', text: ['Han står op og løfter og sænker begge arme langsomt. Hvad gør du?'],
              options: ['Sejler hen til ham', 'Vinker tilbage', 'Holder god afstand'],
              why: ['Rigtigt. Det er et nødsignal.', 'Nej. Han hilser ikke. Prøv igen.', 'Nej. Han er i nød. Prøv igen.'] },
            en: { title: '8. A man in a dinghy', text: ['He is standing up, slowly raising and lowering both arms. What do you do?'],
              options: ['Sail over to him', 'Wave back', 'Keep well clear'],
              why: ['Correct. It is a distress signal.', 'No. He is not greeting you. Try again.', 'No. He is in distress. Try again.'] },
          },
          {
            da: { title: 'De tolv nødsignaler', text: [
              'Røde: raket, håndblus, orange røg, flammer.',
              'Ses: N over C, firkantet flag med kugle, arme op og ned, SOS med lys.',
              'Høres: skud hvert minut, tågehorn uden ophold, SOS med horn, MAYDAY.',
              'Dertil kommer DISTRESS-knappen og nødsendere som EPIRB.',
            ] },
            en: { title: 'The twelve distress signals', text: [
              'Red: rocket, hand flare, orange smoke, flames.',
              'Seen: N over C, square flag with ball, arms up and down, SOS with a light.',
              'Heard: a shot every minute, foghorn without a break, SOS with a horn, MAYDAY.',
              'In addition there are the DISTRESS button and beacons such as EPIRB.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'raket-i-natten',
    lesson: 'noedsignaler',
    part: 5,
    night: true,
    show: ['compass', 'minimap'],
    start: { x: -900, z: 1860, heading: 180 },
    da: { title: 'En raket i natten', text: 'Nogen er i nød, og du er tættest på' },
    en: { title: 'A rocket in the night', text: 'Someone is in distress, and you are nearest' },
    steps: [
      {
        cards: [
          {
            distress: { signe: ['rocket'] },
            da: { title: 'På vej hjem', text: [
              'Det er nat, og vandet er roligt. Du er på vej hjem.',
              'Så ser du noget rødt i øjenkrogen.',
            ] },
            en: { title: 'On the way home', text: [
              'It is night, and the sea is calm. You are on your way home.',
              'Then you see something red out of the corner of your eye.',
            ] },
          },
        ],
      },
      {
        until: { towards: 'signe', hold: 3 },
        look: false,
        da: { goal: 'Find det røde lys, og drej stævnen mod det' },
        en: { goal: 'Find the red light and turn the bow towards it' },
        cards: [
          {
            answer: 2,
            da: { title: 'Hvad gør du først?', text: ['Det er en rød faldskærmsraket.'],
              options: ['Sejler videre, for andre har nok set den', 'Skyder selv en rød raket op', 'Melder det på kanal 16 eller 112 og sejler derhen'],
              why: ['Nej. Måske er du den eneste. Prøv igen.', 'Nej. Så tror alle, at du også er i nød. Prøv igen.', 'Rigtigt. Fortæl, hvad du så, hvor du er, og i hvilken retning.'] },
            en: { title: 'What do you do first?', text: ['It is a red parachute rocket.'],
              options: ['Sail on, others have probably seen it', 'Fire a red rocket yourself', 'Report it on channel 16 or 112 and go there'],
              why: ['No. You may be the only one. Try again.', 'No. Then everyone thinks you are in distress too. Try again.', 'Correct. Tell them what you saw, where you are and in which direction.'] },
          },
          {
            da: { title: 'Du har pligt til at hjælpe', text: [
              'Alle skal hjælpe mennesker i nød, når de kan gøre det uden alvorlig fare for sig selv og deres egen båd.',
              'Læs kursen på kompasset nu. Raketten går ud om lidt, og så kan du stadig finde retningen.',
            ] },
            en: { title: 'You have a duty to help', text: [
              'Everyone must help people in distress when they can do so without serious danger to themselves and their own boat.',
              'Read the course on the compass now. The rocket will soon go out, and then you can still find the direction.',
            ] },
          },
        ],
      },
      {
        at: { x: -310, z: 2310, r: 50, hidden: true },
        look: false,
        da: { goal: 'Sejl mod det røde lys, og hold udkig' },
        en: { goal: 'Sail towards the red light and keep a look-out' },
        cards: [
          {
            view: 'signe',
            study: false,
            distress: { signe: ['flare'] },
            da: { title: 'De har set dig', text: [
              'Nu har de tændt et håndblus, så du kan finde det sidste stykke.',
              'Sæt farten ned. Der kan være mennesker eller tovværk i vandet.',
            ] },
            en: { title: 'They have seen you', text: [
              'Now they have lit a hand flare so that you can find the last stretch.',
              'Slow down. There may be people or ropes in the water.',
            ] },
          },
        ],
      },
      {
        until: { kn: [-1, 1], hold: 3 },
        look: 'signe',
        da: { goal: 'Stop båden her, et stykke fra dem' },
        en: { goal: 'Stop the boat here, a little way from them' },
        cards: [
          {
            view: 'signe',
            study: false,
            distress: { signe: ['sos'] },
            da: { title: 'Bliv hos dem', text: [
              'Råb til dem, og få at vide, hvor mange de er, og om nogen er kommet til skade. Meld det på kanal 16.',
              'Læg dig kun langs siden, hvis det er sikkert. Ellers kan du kaste en line eller noget, der flyder.',
              'Bliv her, til redningen er kommet, eller til de siger, at du kan sejle.',
            ] },
            en: { title: 'Stay with them', text: [
              'Call out to them and find out how many they are and whether anyone is hurt. Report it on channel 16.',
              'Only go alongside if it is safe. Otherwise you can throw a line or something that floats.',
              'Stay here until the rescue has come or until they say you can go.',
            ] },
          },
          {
            distress: {},
            da: { title: 'Det har du lært', text: [
              'Du kan kende de tolv nødsignaler og sige, hvad der ikke er nød.',
              'Du kan sende en nødalarm og en MAYDAY.',
              'Og ser du et nødsignal, så melder du det og hjælper, så godt du kan.',
            ] },
            en: { title: 'What you have learned', text: [
              'You know the twelve distress signals and can tell what is not distress.',
              'You can send a distress alert and a MAYDAY.',
              'And if you see a distress signal, you report it and help as well as you can.',
            ] },
          },
        ],
      },
    ],
  },
  // ---------- Brand ----------
  // The fires on the cards are in js/lesson-fire.js, the smoke and flames on the water in js/distress.js.
  {
    id: 'brandtrekanten',
    lesson: 'brand',
    part: 1,
    show: ['compass', 'minimap'],
    start: { x: -300, z: 2050, heading: 0 },
    da: { title: 'Brandtrekanten', text: 'Hvad en brand lever af, og hvordan den undgås' },
    en: { title: 'The fire triangle', text: 'What a fire lives on and how to avoid one' },
    steps: [
      {
        cards: [
          {
            fire: 'triangle',
            da: { title: 'Tre ting skal være der', text: ['En brand har brug for varme, ilt og noget, der kan brænde. Fjern siderne én ad gangen, og se, hvad der sker.'],
              heat: 'Du køler, fx med vand. Uden varme går ilden ud.',
              oxygen: 'Du kvæler ilden, fx med et brandtæppe eller ved at lukke en luge. Uden ilt går den ud.',
              fuel: 'Du fjerner det, der brænder. Luk for gassen, eller smid den brændende hynde over bord.' },
            en: { title: 'Three things must be there', text: ['A fire needs heat, oxygen and something that can burn. Take the sides away one at a time and see what happens.'],
              heat: 'You cool it, for example with water. Without heat the fire goes out.',
              oxygen: 'You smother the fire, for example with a fire blanket or by closing a hatch. Without oxygen it goes out.',
              fuel: 'You remove what is burning. Turn off the gas or throw the burning cushion overboard.' },
          },
          {
            da: { title: 'Ilden er hurtig', text: [
              'En brand breder sig opad på sekunder, til siderne på minutter og nedad på timer.',
              'Derfor tæller de første øjeblikke. Alle om bord skal vide, hvor slukkeren og brandtæppet er.',
            ] },
            en: { title: 'Fire is fast', text: [
              'A fire spreads upwards in seconds, sideways in minutes and downwards in hours.',
              'That is why the first moments count. Everyone on board must know where the extinguisher and the fire blanket are.',
            ] },
          },
          {
            da: { title: 'Hvor begynder det?', text: [
              'Gas og komfur: gas er tungere end luft og samler sig i bunden af båden. Luk for flasken, når du er færdig.',
              'Motorrum: olie, utætte slanger og olieklude, der kan antænde sig selv. Hold det rent.',
              'Benzin: dampene er det farlige. El: løse forbindelser slår gnister. Og ryg aldrig i køjen.',
            ] },
            en: { title: 'Where does it start?', text: [
              'Gas and cooker: gas is heavier than air and collects in the bottom of the boat. Turn off the bottle when you have finished.',
              'Engine room: oil, leaking hoses and oily rags that can catch fire by themselves. Keep it clean.',
              'Petrol: the vapour is the danger. Electrics: loose connections make sparks. And never smoke in your bunk.',
            ] },
          },
          {
            answer: 0,
            da: { title: 'Det lugter af gas', text: ['Du kommer ned i kahytten, og der lugter af gas. Hvad gør du?'],
              options: ['Lukker for flasken og lufter ud', 'Tænder lyset for at finde hullet', 'Starter motoren, så båden kan sejle hjem'],
              why: ['Rigtigt. Rør ikke kontakter, og tænd ikke ild, før gassen er væk.', 'Nej. En kontakt kan slå en gnist. Prøv igen.', 'Nej. Starteren kan antænde gassen. Prøv igen.'] },
            en: { title: 'You smell gas', text: ['You go down into the cabin and smell gas. What do you do?'],
              options: ['Turn off the bottle and air the boat', 'Switch on the light to find the leak', 'Start the engine to get the boat home'],
              why: ['Correct. Touch no switches and light nothing until the gas is gone.', 'No. A switch can make a spark. Try again.', 'No. The starter can ignite the gas. Try again.'] },
          },
          {
            answer: 1,
            da: { title: 'Efter tankning', text: ['Du har lige fyldt benzin på en båd med indenbords motor. Hvad gør du, før du starter?'],
              options: ['Lukker alle luger, så der ikke kommer damp ind', 'Tørrer spild op og lufter motorrummet godt ud', 'Starter med det samme, så dampen blæser væk'],
              why: ['Nej. Så bliver dampen inde i båden. Prøv igen.', 'Rigtigt. Der skal meget lidt benzindamp i luften til, før den kan brænde.', 'Nej. Starteren kan antænde dampen. Prøv igen.'] },
            en: { title: 'After refuelling', text: ['You have just filled petrol in a boat with an inboard engine. What do you do before starting?'],
              options: ['Close all hatches so that no vapour gets in', 'Wipe up spills and air the engine room well', 'Start at once so that the vapour blows away'],
              why: ['No. Then the vapour stays inside the boat. Try again.', 'Correct. It takes very little petrol vapour in the air before it can burn.', 'No. The starter can ignite the vapour. Try again.'] },
          },
          {
            da: { title: 'Husk trekanten', text: [
              'Køl, kvæl, eller fjern det, der brænder. De fleste slukkere gør en af de tre ting.',
              'I næste del vælger du selv, hvad du slukker med.',
            ] },
            en: { title: 'Remember the triangle', text: [
              'Cool, smother or remove what is burning. Most extinguishers do one of these three.',
              'In the next part you choose what to put the fire out with.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'hvilken-slukker',
    lesson: 'brand',
    part: 2,
    show: ['compass', 'minimap'],
    start: { x: -420, z: 1960, heading: 330 },
    da: { title: 'Hvilken slukker?', text: 'Sluk fire brande med det rigtige' },
    en: { title: 'Which extinguisher?', text: 'Put out four fires with the right thing' },
    steps: [
      {
        cards: [
          {
            da: { title: 'Brandklasser', text: [
              'A er faste stoffer: træ, sejl og hynder. B er væsker: benzin, diesel og olie. C er gas.',
              'Bogstaverne står på slukkeren. Et ABC-pulver kan altså bruges til alle tre.',
              'Ild i det elektriske kaldes ofte E i Danmark. Slå strømmen fra først.',
            ] },
            en: { title: 'Classes of fire', text: [
              'A is solid materials: wood, sails and cushions. B is liquids: petrol, diesel and oil. C is gas.',
              'The letters are on the extinguisher. So an ABC powder can be used for all three.',
              'Electrical fires are often called E in Denmark. Switch off the power first.',
            ] },
          },
          {
            fire: { thing: 'cushion', ok: ['water', 'powder', 'foam'] },
            da: { title: 'Hynden brænder', text: ['Nogen har tabt en cigaret. Hvad slukker du med?'],
              water: 'Rigtigt. Vand køler og når ind til gløderne. Smid hynden over bord, hvis du kan komme til det.',
              powder: 'Rigtigt, hvis der står A på slukkeren. Hæld vand på bagefter, for der er gløder inde i hynden.',
              foam: 'Rigtigt. Skum kvæler og køler. Hæld også vand på bagefter.',
              blanket: 'Det dæmper flammerne, men hynden gløder videre indeni. Vælg noget, der køler.',
              co2: 'Flammerne forsvinder, men CO2 køler ikke gløderne, så det brænder igen. Vælg noget andet.' },
            en: { title: 'The cushion is on fire', text: ['Someone has dropped a cigarette. What do you put it out with?'],
              water: 'Correct. Water cools and reaches the embers. Throw the cushion overboard if you can.',
              powder: 'Correct, if it says A on the extinguisher. Pour water on afterwards, because there are embers inside the cushion.',
              foam: 'Correct. Foam smothers and cools. Pour water on afterwards too.',
              blanket: 'It damps the flames, but the cushion goes on glowing inside. Choose something that cools.',
              co2: 'The flames disappear, but CO2 does not cool the embers, so it burns again. Choose something else.' },
          },
          {
            fire: { thing: 'pan', ok: ['blanket'] },
            da: { title: 'Olie på panden', text: ['Der er gået ild i olien i pantryet. Hvad gør du?'],
              water: 'Nej! Vandet bliver til damp på et øjeblik og slynger brændende olie ud over det hele.',
              blanket: 'Rigtigt. Læg det over, sluk for blusset, og lad det ligge, til panden er kold.',
              powder: 'Det kan slukke, men trykket kan sprede den brændende olie. Der er noget, der er bedre.',
              foam: 'Kun hvis slukkeren er mærket til madolie. Der er noget, der er bedre.',
              co2: 'Trykket kan blæse den brændende olie ud af panden. Der er noget, der er bedre.' },
            en: { title: 'Oil in the pan', text: ['The oil has caught fire in the galley. What do you do?'],
              water: 'No! The water turns to steam in an instant and throws burning oil all over the place.',
              blanket: 'Correct. Lay it over the pan, turn off the burner and leave it until the pan is cold.',
              powder: 'It can put it out, but the pressure can spread the burning oil. There is something better.',
              foam: 'Only if the extinguisher is marked for cooking oil. There is something better.',
              co2: 'The pressure can blow the burning oil out of the pan. There is something better.' },
          },
          {
            fire: { thing: 'panel', ok: ['co2', 'powder'] },
            da: { title: 'Ild i eltavlen', text: ['Du har slået hovedafbryderen fra, men landstrømmen sidder måske stadig i. Hvad slukker du med?'],
              water: 'Nej. Vand leder strøm, og landstrømmen er 230 volt.',
              blanket: 'Nej. Ilden sidder inde mellem ledningerne, så tæppet slutter ikke tæt.',
              powder: 'Rigtigt. Det slukker, men pulveret ødelægger elektronikken.',
              foam: 'Kun hvis der står på slukkeren, at den må bruges til el. Vælg noget sikrere.',
              co2: 'Rigtigt. CO2 leder ikke strøm og efterlader ikke noget. Luft ud bagefter, for CO2 fortrænger ilten.' },
            en: { title: 'Fire in the switchboard', text: ['You have turned off the main switch, but shore power may still be connected. What do you use?'],
              water: 'No. Water conducts electricity, and shore power is 230 volts.',
              blanket: 'No. The fire is in between the wires, so the blanket cannot seal it.',
              powder: 'Correct. It puts the fire out, but the powder ruins the electronics.',
              foam: 'Only if it says on the extinguisher that it may be used on electrics. Choose something safer.',
              co2: 'Correct. CO2 does not conduct electricity and leaves no mess. Air the boat afterwards, because CO2 displaces the oxygen.' },
          },
          {
            fire: { thing: 'engine', ok: ['powder', 'foam', 'co2'] },
            da: { title: 'Benzin i motorrummet', text: ['Spildt benzin brænder under motoren. Hvad slukker du med?'],
              water: 'Nej. Benzinen flyder oven på vandet, og ilden breder sig.',
              blanket: 'Nej. Branden er for stor til et tæppe.',
              powder: 'Rigtigt. Åbn kun lugen på klem, og sprøjt ind. En stor åbning giver ilden luft.',
              foam: 'Rigtigt. Skummet lægger sig som et låg over benzinen.',
              co2: 'Rigtigt. CO2 virker bedst i et lukket rum som det her. Gå ikke selv derind bagefter, før der er luftet ud.' },
            en: { title: 'Petrol in the engine room', text: ['Spilt petrol is burning under the engine. What do you put it out with?'],
              water: 'No. The petrol floats on the water, and the fire spreads.',
              blanket: 'No. The fire is too large for a blanket.',
              powder: 'Correct. Open the hatch only a crack and spray in. A large opening gives the fire air.',
              foam: 'Correct. The foam lies like a lid over the petrol.',
              co2: 'Correct. CO2 works best in a closed space like this. Do not go in afterwards until it has been aired.' },
          },
          {
            answer: 1,
            da: { title: 'Gassen brænder', text: ['Der står en flamme ud af en utæt gasslange. Hvad gør du først?'],
              options: ['Puster til flammen', 'Lukker for gasflasken', 'Hælder vand på flammen'],
              why: ['Nej. Går flammen ud, mens gassen strømmer, kan hele båden eksplodere. Prøv igen.', 'Rigtigt. Så er der ikke mere, der kan brænde. Køl flasken med vand, hvis den er blevet varm.', 'Nej. Gassen strømmer stadig ud. Prøv igen.'] },
            en: { title: 'The gas is burning', text: ['There is a flame from a leaking gas hose. What do you do first?'],
              options: ['Blow at the flame', 'Turn off the gas bottle', 'Pour water on the flame'],
              why: ['No. If the flame goes out while the gas is flowing, the whole boat may explode. Try again.', 'Correct. Then there is nothing more to burn. Cool the bottle with water if it has become hot.', 'No. The gas is still flowing. Try again.'] },
          },
          {
            order: true,
            da: { title: 'Sådan bruger du slukkeren', text: ['Sæt det i rækkefølge. En slukker på 2 kg er tom efter ca. 10 sekunder, så gør det rigtigt fra starten.'],
              lines: ['Tag slukkeren ned, og træk sikringen ud', 'Gå mod ilden med vinden i ryggen', 'Ret strålen mod den forreste kant af ilden', 'Fej fra side til side, og arbejd dig fremad', 'Hold øje med gløder, og køl med vand, hvis det er muligt'],
              wrong: 'Ikke endnu. Tænk på, hvad du skal gøre for overhovedet at komme i gang, og hvor du stiller dig.',
              right: 'Rigtigt. Og hav altid en vej ud bag dig.' },
            en: { title: 'How to use the extinguisher', text: ['Put it in order. A 2 kg extinguisher is empty after about 10 seconds, so do it right from the start.'],
              lines: ['Take it down and pull out the pin', 'Go towards the fire with the wind at your back', 'Aim at the near edge of the fire', 'Sweep from side to side and work forwards', 'Watch for embers, and cool with water if possible'],
              wrong: 'Not yet. Think of what you must do to get started at all, and where you stand.',
              right: 'Correct. And always have a way out behind you.' },
          },
          {
            da: { title: 'Om bord', text: [
              'Har du komfur, så hav mindst et brandtæppe og en slukker på 2 kg. Hæng dem, hvor du kan nå dem uden at skulle forbi ilden.',
              'Vand er til faste stoffer. Brug det aldrig på olie, benzin eller el.',
            ] },
            en: { title: 'On board', text: [
              'If you have a cooker, carry at least a fire blanket and a 2 kg extinguisher. Hang them where you can reach them without passing the fire.',
              'Water is for solid materials. Never use it on oil, petrol or electrics.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'brand-om-bord',
    lesson: 'brand',
    part: 3,
    show: ['compass', 'minimap'],
    start: { x: -520, z: 1860, heading: 30 },
    maxKn: 10,
    da: { title: 'Brand om bord', text: 'Røg fra motorrummet, og en båd i flammer' },
    en: { title: 'Fire on board', text: 'Smoke from the engine room, and a boat in flames' },
    steps: [
      {
        cards: [
          {
            drift: { wind: [255, 5] },
            da: { title: 'En almindelig tur', text: [
              'Vinden er vestlig, 5 meter i sekundet. Vimplen på masten viser, hvor den blæser hen.',
              'Hold øje med den, for du får brug for vinden om lidt.',
            ] },
            en: { title: 'An ordinary trip', text: [
              'The wind is westerly, 5 metres a second. The pennant on the mast shows where it is blowing to.',
              'Keep an eye on it, because you will need the wind in a moment.',
            ] },
          },
        ],
      },
      {
        until: { kn: [4, 99], hold: 5 },
        da: { goal: 'Sejl frem med over 4 knob' },
        en: { goal: 'Go ahead at more than 4 knots' },
        cards: [
          {
            distress: { own: ['engineSmoke'] },
            da: { title: 'Der kommer røg agterfra', text: [
              'Det ryger fra motorrummet, og motorrummet ligger agter.',
              'Røg og flammer følger vinden. De skal væk fra båden og fra jer.',
            ] },
            en: { title: 'Smoke from aft', text: [
              'There is smoke from the engine room, and the engine room is aft.',
              'Smoke and flames go with the wind. They must be kept away from the boat and from you.',
            ] },
          },
          {
            answer: 0,
            da: { title: 'Hvilken vej drejer du?', text: ['Ilden er agter i båden. Hvordan lægger du båden i forhold til vinden?'],
              options: ['Med stævnen op mod vinden', 'Med hækken mod vinden', 'Det er lige meget'],
              why: ['Rigtigt. Så blæser røgen ud over hækken. Brænder det forude, gør du det modsatte.', 'Nej. Så blæser ild og røg frem over jer. Prøv igen.', 'Nej. Vinden bestemmer, hvor ilden breder sig hen. Prøv igen.'] },
            en: { title: 'Which way do you turn?', text: ['The fire is aft in the boat. How do you place the boat to the wind?'],
              options: ['With the bow into the wind', 'With the stern to the wind', 'It does not matter'],
              why: ['Correct. Then the smoke blows out over the stern. If the fire is forward, you do the opposite.', 'No. Then fire and smoke blow forward over you. Try again.', 'No. The wind decides where the fire spreads. Try again.'] },
          },
        ],
      },
      {
        until: { course: 255, within: 20, hold: 4 },
        look: false,
        da: { goal: 'Drej stævnen op mod vinden (vest)' },
        en: { goal: 'Turn the bow into the wind (west)' },
        cards: [
          {
            order: true,
            da: { title: 'Hvad så?', text: ['Røgen blæser væk fra jer. Sæt resten i rækkefølge.'],
              lines: ['Råb brand, og få alle op med vest på', 'Stop motoren, og luk for brændstof og luft', 'Kald hjælp på VHF eller 112', 'Sluk ilden gennem en lille åbning', 'Hold rummet lukket, og vent, til det er kølet af'],
              wrong: 'Ikke endnu. Først menneskene, så stop det, der giver ilden næring, så hjælp, og så slukningen.',
              right: 'Rigtigt. Er I flere, så gør I flere af tingene på samme tid. Er ilden meget lille, så sluk den med det samme.' },
            en: { title: 'What next?', text: ['The smoke is blowing away from you. Put the rest in order.'],
              lines: ['Shout fire, and get everyone up with life jackets on', 'Stop the engine and shut off fuel and air', 'Call for help on VHF or 112', 'Put out the fire through a small opening', 'Keep the space closed and wait until it has cooled'],
              wrong: 'Not yet. People first, then stop what feeds the fire, then help, and then the extinguishing.',
              right: 'Correct. If there are several of you, do several things at once. If the fire is very small, put it out at once.' },
          },
          {
            distress: { liva: ['fire'] },
            da: { title: 'Ilden er slukket', text: [
              'Din egen brand er slukket, og motoren kan starte igen.',
              'Men se mod nord: der brænder en anden båd, Liva. Besætningen er sprunget i vandet.',
            ] },
            en: { title: 'The fire is out', text: [
              'Your own fire is out, and the engine will start again.',
              'But look north: another boat, Liva, is on fire. The crew have jumped into the water.',
            ] },
          },
          {
            answer: 1,
            da: { title: 'Fra hvilken side?', text: ['Du vil hjælpe. Hvordan nærmer du dig den brændende båd?'],
              options: ['Fra læ, så røgen skjuler mig', 'Fra luv, hvor vinden kommer fra', 'Helt tæt langs siden'],
              why: ['Nej. I læ får du røg, varme og gnister. Prøv igen.', 'Rigtigt. Her er luften ren, og du kan se dem i vandet.', 'Nej. Gas og brændstof kan eksplodere. Prøv igen.'] },
            en: { title: 'From which side?', text: ['You want to help. How do you approach the burning boat?'],
              options: ['From leeward, so that the smoke hides me', 'From windward, where the wind comes from', 'Close alongside'],
              why: ['No. To leeward you get smoke, heat and sparks. Try again.', 'Correct. Here the air is clean, and you can see them in the water.', 'No. Gas and fuel may explode. Try again.'] },
          },
        ],
      },
      {
        at: { x: -610, z: 1500, r: 30 },
        look: 'liva',
        wrong: {
          at: { x: -440, z: 1460, r: 95 },
          da: 'Du er i læ og får røgen ned over dig. Sejl uden om til den side, vinden kommer fra.',
          en: 'You are to leeward and get the smoke over you. Go round to the side the wind comes from.',
        },
        da: { goal: 'Sejl hen til Liva fra luv, og hold dig ude af røgen' },
        en: { goal: 'Approach Liva from windward and stay out of the smoke' },
        cards: [
          {
            view: 'liva',
            study: false,
            da: { title: 'Hold afstand', text: [
              'Gå ikke tættere på. Der kan stadig være gas og brændstof om bord.',
              'Kast en line til dem i vandet, og få dem om bord hos dig. Stop skruen, når de er tæt på.',
            ] },
            en: { title: 'Keep your distance', text: [
              'Do not go closer. There may still be gas and fuel on board.',
              'Throw a line to those in the water and get them on board your boat. Stop the propeller when they are close.',
            ] },
          },
        ],
      },
      {
        until: { kn: [-1, 1], hold: 3 },
        look: 'liva',
        da: { goal: 'Stop båden' },
        en: { goal: 'Stop the boat' },
        cards: [
          {
            da: { title: 'Alle er reddet', text: [
              'De er våde, men uskadte. Hjælpen er på vej.',
              'Husk: mennesker først. Vend båden, så vinden fører røgen væk. Luk for luft og brændstof, og sluk med det rigtige.',
            ] },
            en: { title: 'Everyone is safe', text: [
              'They are wet but unhurt. Help is on the way.',
              'Remember: people first. Turn the boat so that the wind carries the smoke away. Shut off air and fuel, and use the right extinguisher.',
            ] },
          },
        ],
      },
    ],
  },
  // ---------- Kursretteskemaet ----------
  // The numbers in the schemas are worked out in js/nav.js (schemaRows) with the nearest line of the deviation table.
  // Parts 3 and 4: at 10 knots the current (1.05 kn) sets the boat about 6° and the wind (13 m/s) about 5° when they are abeam.
  {
    id: 'soekort-kompas',
    lesson: 'kursretteskema',
    part: 1,
    show: ['compass', 'minimap'],
    help: ['dev', 'signs'],
    start: { x: 0, z: 1900, heading: 0 },
    da: { title: 'Fra søkort til kompas', text: 'Hvad skal du styre for at følge kursen i søkortet?' },
    en: { title: 'From chart to compass', text: 'What must you steer to follow the course on the chart?' },
    steps: [
      {
        cards: [
          {
            drawings: ['norths:18,20'],
            da: { title: 'Samme kurs, tre navne', text: [
              'Styret kurs er den vej, stævnen peger. Den har tre tal, for der er tre slags nord.',
              'st.K.rv er retvisende, som i søkortet. st.K.mv er misvisende. st.K.dv er devierende, og det er tallet på dit kompas.',
              'Kursretteskemaet holder styr på dem, så du kan regne fra det ene til det andet.',
            ] },
            en: { title: 'Same course, three names', text: [
              'The heading is the way the bow points. It has three numbers, as there are three kinds of north.',
              'st.K.rv is the true heading, as on the chart. st.K.mv is the magnetic heading. st.K.dv is the compass heading, the number on your compass.',
              'The course correction table (kursretteskema) keeps track of them, so you can work from one to the other.',
            ] },
          },
          {
            schema: { start: 90, mv: 4 },
            da: { title: 'Læs skemaet oppefra', text: [
              'Øverst står kursen fra søkortet, og nederst står det, du skal styre på kompasset.',
              'På vejen ned er v plus og ø minus. 090° − 4° = 086°.',
              'Deviationen findes under Kurs mv i tabellen. Ved 086° er den 3° V, og 086° + 3° = 089°.',
            ] },
            en: { title: 'Read the table from the top', text: [
              'At the top is the course from the chart, and at the bottom what you must steer on the compass.',
              'On the way down W is plus and E is minus. 090° − 4° = 086°.',
              'The deviation is found under Kurs mv in the deviation table. At 086° it is 3° W, and 086° + 3° = 089°.',
            ] },
          },
          {
            schema: { start: 270, mv: 4, ask: true },
            drawings: ['dev-table:240'],
            da: { title: 'Udfyld skemaet', text: [
              'Du vil sejle 270° i søkortet. Misvisningen er 4° Ø.',
              'Begynd øverst, og tag én linje ad gangen.',
            ] },
            en: { title: 'Fill in the table', text: [
              'You want to sail 270° on the chart. The variation is 4° E.',
              'Begin at the top and take one line at a time.',
            ] },
          },
        ],
      },
      {
        until: { course: 262, within: 2.4, hold: 4, wrong: [
          { course: 270, da: 'Kompasset viser den kurs, der står i søkortet. Styr det tal, der stod nederst i skemaet.', en: 'The compass shows the course from the chart. Steer the number at the bottom of the table.' },
          { course: 266, da: 'Det er st.K.mv. Du mangler at rette for deviationen.', en: 'That is st.K.mv. You still have to correct for the deviation.' },
        ] },
        da: { goal: 'Sejl 270° i søkortet: styr st.K.dv {dv}° fra dit skema' },
        en: { goal: 'Sail 270° on the chart: steer st.K.dv {dv}° from your table' },
        cards: [
          {
            da: { title: 'Lige mod vest', text: [
              'Kompasset viser 262°, og på minikortet peger pilen lige mod vest, 270°.',
              'Du sejler den kurs, du ville, selv om tallet på kompasset er et andet.',
            ] },
            en: { title: 'Due west', text: [
              'The compass shows 262°, and on the small chart the arrow points due west, 270°.',
              'You are sailing the course you wanted, though the number on the compass is another.',
            ] },
          },
          {
            schema: { start: 10, mv: 4, ask: true },
            drawings: ['dev-table:0'],
            da: { title: 'Mod nord', text: [
              'Du vil sejle 010° i søkortet. Misvisningen er stadig 4° Ø.',
              'Hold øje med fortegnet på deviationen denne gang.',
            ] },
            en: { title: 'Going north', text: [
              'You want to sail 010° on the chart. The variation is still 4° E.',
              'Watch the sign of the deviation this time.',
            ] },
          },
          {
            schema: { start: 189, mv: 4, ask: true },
            drawings: ['dev-table:160'],
            da: { title: 'Og nu mod syd', text: [
              'Du vil sejle 189° i søkortet. Misvisningen er 4° Ø.',
              'Husk tallet nederst. Det skal du styre bagefter.',
            ] },
            en: { title: 'And now south', text: [
              'You want to sail 189° on the chart. The variation is 4° E.',
              'Remember the number at the bottom. You are to steer it afterwards.',
            ] },
          },
        ],
      },
      {
        until: { course: 181, within: 2.4, hold: 4, wrong: [
          { course: 189, da: 'Kompasset viser den kurs, der står i søkortet. Styr det tal, der stod nederst i skemaet.', en: 'The compass shows the course from the chart. Steer the number at the bottom of the table.' },
          { course: 185, da: 'Det er st.K.mv. Du mangler at rette for deviationen, 4° Ø.', en: 'That is st.K.mv. You still have to correct for the deviation, 4° E.' },
          { course: 197, da: 'Du har lagt til. Fra søkort til kompas er ø minus.', en: 'You have added. From chart to compass, E is minus.' },
        ] },
        da: { goal: 'Sejl 189° i søkortet: styr st.K.dv {dv}° fra dit skema' },
        en: { goal: 'Sail 189° on the chart: steer st.K.dv {dv}° from your table' },
        cards: [
          {
            schema: { start: 189, mv: 4 },
            da: { title: 'Det har du lært', text: [
              'Fra søkort til kompas læses skemaet oppefra og ned: først misvisning, så deviation.',
              'På vejen ned er v plus og ø minus.',
              'Deviationen slås op under Kurs mv, på den nærmeste linje.',
            ] },
            en: { title: 'What you have learned', text: [
              'From chart to compass the table is read from the top down: first variation, then deviation.',
              'On the way down W is plus and E is minus.',
              'The deviation is looked up under Kurs mv, on the nearest line.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'kompas-soekort',
    lesson: 'kursretteskema',
    part: 2,
    show: ['compass', 'minimap'],
    help: ['dev', 'signs'],
    start: { x: -150, z: 2000, heading: 180 },
    da: { title: 'Fra kompas til søkort', text: 'Hvor fører kompaskursen dig hen?' },
    en: { title: 'From compass to chart', text: 'Where does the compass course take you?' },
    steps: [
      {
        cards: [
          {
            da: { title: 'Den anden vej', text: [
              'Nogle gange kender du tallet på kompasset og vil vide, hvor du kommer hen. Så skal kursen tegnes i søkortet.',
              'Så begynder du med kompasset og regner mod søkortet.',
              'Nu bytter fortegnene: v er minus, og ø er plus.',
            ] },
            en: { title: 'The other way', text: [
              'Sometimes you know the number on the compass and want to know where it takes you. Then the course must be drawn on the chart.',
              'Then you begin with the compass and work towards the chart.',
              'Now the signs change: W is minus and E is plus.',
            ] },
          },
          {
            schema: { up: true, start: 180, mv: 4 },
            da: { title: 'Skemaet vendes', text: [
              'Kompasset står nu øverst og søkortet nederst. Deviationen kommer først.',
              'Du kender kompassets tal, så slå op under Kurs dv. Ved 180° er deviationen 4° Ø, og 180° + 4° = 184°.',
              'Så misvisningen: 184° + 4° = 188°. Den kurs tegnes i søkortet.',
            ] },
            en: { title: 'The table is turned round', text: [
              'The compass is now at the top and the chart at the bottom. The deviation comes first.',
              'You know the number on the compass, so look under Kurs dv. At 180° the deviation is 4° E, and 180° + 4° = 184°.',
              'Then the variation: 184° + 4° = 188°. That is the course to draw on the chart.',
            ] },
          },
        ],
      },
      {
        until: { course: 230, within: 2.4, hold: 5 },
        da: { goal: 'Styr 230° på kompasset, og se på minikortet, hvor pilen peger hen' },
        en: { goal: 'Steer 230° on the compass and see on the small chart where the arrow points' },
        cards: [
          {
            schema: { up: true, start: 230, mv: 4, ask: true },
            drawings: ['dev-table:200'],
            da: { title: 'Hvor sejler du hen?', text: [
              'Kompasset viser 230°. Misvisningen er 4° Ø.',
              'Hvilken kurs skal du tegne i søkortet?',
            ] },
            en: { title: 'Where are you going?', text: [
              'The compass shows 230°. The variation is 4° E.',
              'Which course should you draw on the chart?',
            ] },
          },
          {
            schema: { up: true, start: 80, mv: 4, ask: true },
            drawings: ['dev-table:50'],
            da: { title: 'En kurs mere', text: [
              'En anden dag viser kompasset 080°. Misvisningen er 4° Ø.',
            ] },
            en: { title: 'One more course', text: [
              'On another day the compass shows 080°. The variation is 4° E.',
            ] },
          },
          {
            da: { title: 'De ophævede hinanden', text: [
              '080° på kompasset er også 080° i søkortet. Deviationen var 4° V og misvisningen 4° Ø, så de gik lige op.',
              'Det er kun på nogle få kurser. Regn det altid ud.',
            ] },
            en: { title: 'They cancelled out', text: [
              '080° on the compass is also 080° on the chart. The deviation was 4° W and the variation 4° E, so they came out even.',
              'That only happens on a few courses. Always work it out.',
            ] },
          },
          {
            answer: 1,
            da: { title: 'Hvilken vej?', text: ['Du har målt kursen til næste havn i søkortet til 145°. Du vil vide, hvad du skal styre. Hvilken vej skal du regne?'],
              options: ['Fra kompas til søkort', 'Fra søkort til kompas'],
              why: ['Nej. Du har tallet fra søkortet og mangler kompassets. Prøv igen.', 'Rigtigt. Du begynder med søkortets kurs og ender med st.K.dv.'] },
            en: { title: 'Which way?', text: ['You have measured the course to the next harbour on the chart: 145°. You want to know what to steer. Which way do you work?'],
              options: ['From compass to chart', 'From chart to compass'],
              why: ['No. You have the number from the chart and need the one for the compass. Try again.', 'Correct. You begin with the course from the chart and end with st.K.dv.'] },
          },
          {
            answer: 0,
            da: { title: 'Og her?', text: ['Du har styret 300° på kompasset i en halv time. Nu vil du tegne turen i søkortet. Under hvilken kolonne slår du deviationen op?'],
              options: ['Kurs dv', 'Kurs mv'],
              why: ['Rigtigt. Du kender kompassets tal, så du regner fra kompas til søkort og slår op under Kurs dv.', 'Nej. Den misvisende kurs kender du ikke endnu. Prøv igen.'] },
            en: { title: 'And here?', text: ['You have steered 300° on the compass for half an hour. Now you want to draw the trip on the chart. Under which column do you look up the deviation?'],
              options: ['Kurs dv', 'Kurs mv'],
              why: ['Correct. You know the number on the compass, so you work from compass to chart and look under Kurs dv.', 'No. You do not know the magnetic course yet. Try again.'] },
          },
          {
            schema: { up: true, start: 300, mv: 4, ask: true },
            drawings: ['dev-table:280'],
            da: { title: 'Regn den ud', text: [
              'Kompasset viste 300°, og misvisningen er 4° Ø. Hvilken kurs tegner du i søkortet?',
            ] },
            en: { title: 'Work it out', text: [
              'The compass showed 300°, and the variation is 4° E. Which course do you draw on the chart?',
            ] },
          },
          {
            schema: { up: true, start: 300, mv: 4 },
            da: { title: 'Det har du lært', text: [
              'Fra kompas til søkort: først deviation, så misvisning. v er minus, og ø er plus.',
              'Fra søkort til kompas er det omvendt: først misvisning, så deviation, og v er plus, og ø er minus.',
              'Kender du kompassets tal, så brug Kurs dv. Kender du den misvisende kurs, så brug Kurs mv.',
            ] },
            en: { title: 'What you have learned', text: [
              'From compass to chart: first deviation, then variation. W is minus and E is plus.',
              'From chart to compass it is the other way round: first variation, then deviation, and W is plus and E is minus.',
              'If you know the number on the compass, use Kurs dv. If you know the magnetic course, use Kurs mv.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'stroem-afdrift',
    lesson: 'kursretteskema',
    part: 3,
    show: ['compass', 'minimap'],
    help: ['sides', 'dev'],
    maxKn: 10,
    start: { x: -400, z: 2000, heading: 90 },
    da: { title: 'Strøm og afdrift', text: 'Båden sejler ikke altid derhen, hvor stævnen peger' },
    en: { title: 'Current and leeway', text: 'The boat does not always go where the bow points' },
    steps: [
      {
        cards: [
          {
            drawings: ['three-courses'],
            da: { title: 'Tre kurser', text: [
              'Styret kurs (st.K) er den vej, stævnen peger.',
              'Vinden skubber båden sidelæns. Det hedder afdrift. Bådens vej gennem vandet er sejlet kurs (sejl.K).',
              'Strømmen flytter selve vandet. Bådens vej over grunden er beholden kurs (beh.K), og det er den, du tegner i søkortet.',
            ] },
            en: { title: 'Three courses', text: [
              'The heading (st.K) is the way the bow points.',
              'The wind pushes the boat sideways. That is called leeway. The way of the boat through the water is the course through the water (sejl.K).',
              'The current moves the water itself. The way of the boat over the ground is the course over ground (beh.K), and that is the one you draw on the chart.',
            ] },
          },
          {
            drawings: ['drift:90,180,'],
            drift: { current: [180, 1.05] },
            da: { title: 'Nu er der strøm', text: [
              'Strømmen er sydgående. En strøm har navn efter den vej, vandet løber: her kommer det fra nord og løber mod syd.',
              'Båden sejler højst 10 knob i denne del, så tallene passer. Giv fuld gas.',
              'Styr 089° på kompasset. Så peger stævnen lige mod øst, 090°. Hold øje med beh.K.rv øverst.',
            ] },
            en: { title: 'Now there is a current', text: [
              'The current is setting south. A current is named after the way the water runs: here it comes from the north and runs south.',
              'The boat does at most 10 knots in this part, so the numbers fit. Give full throttle.',
              'Steer 089° on the compass. Then the bow points due east, 090°. Watch beh.K.rv in the goal line.',
            ] },
          },
        ],
      },
      {
        until: { course: 89, within: 2.4, hold: 12, track: true },
        da: { goal: 'Fuld gas. Styr 089° på kompasset, og se, hvad beh.K.rv bliver' },
        en: { goal: 'Full throttle. Steer 089° on the compass and see what beh.K.rv becomes' },
        cards: [
          {
            drawings: ['drift:90,180,,sides'],
            da: { title: 'Sat mod syd', text: [
              'Stævnen pegede mod 090°, men beholden kurs blev ca. 096°. Strømmen satte dig 6° mod syd. Det kan også ses på den prikkede linje på minikortet.',
              'Sejler du mod øst, er nord til venstre. Strømmen kom altså ind fra bagbord, BB.',
              'I skemaet skriver man altid den side, strømmen eller vinden kommer ind fra.',
            ] },
            en: { title: 'Set to the south', text: [
              'The bow pointed towards 090°, but the course over ground was about 096°. The current set you 6° to the south. It also shows in the dotted line on the small chart.',
              'When you sail east, north is on your left. So the current came in from port, P (BB in Danish).',
              'In the table you always write the side the current or the wind comes in from.',
            ] },
          },
          {
            da: { title: 'Styr op mod strømmen', text: [
              'Vil du over grunden mod 090°, skal stævnen pege lidt op mod strømmen.',
              'Prøv dig frem: drej lidt mod nord, til beh.K.rv er 090°. Læg mærke til, hvad kompasset så viser.',
            ] },
            en: { title: 'Steer up into the current', text: [
              'If you want to go 090° over the ground, the bow must point a little up into the current.',
              'Try it out: turn a little to the north until beh.K.rv is 090°. Notice what the compass shows then.',
            ] },
          },
        ],
      },
      {
        until: { over: 90, course: 84, within: 2, hold: 6, track: true },
        da: { goal: 'Fuld gas. Styr op mod strømmen, til beh.K.rv er 090°' },
        en: { goal: 'Full throttle. Steer up into the current until beh.K.rv is 090°' },
        cards: [
          {
            da: { title: '6° op mod strømmen', text: [
              'Kompasset viser ca. 084°, og båden holder 090° over grunden. Stævnen peger ca. 6° op mod strømmen.',
              'Fra søkort til kompas trækkes 6° altså fra, når strømmen kommer ind fra BB. Kommer den ind fra SB, lægges den til.',
              'Fra kompas til søkort er det omvendt: BB er plus, og SB er minus.',
            ] },
            en: { title: '6° up into the current', text: [
              'The compass shows about 084°, and the boat makes 090° over the ground. The bow points about 6° up into the current.',
              'So from chart to compass, 6° is subtracted when the current comes in from port. If it comes in from starboard, it is added.',
              'From compass to chart it is the other way round: port is plus and starboard is minus.',
            ] },
          },
          {
            drawings: ['drift:270,180,'],
            answer: 1,
            da: { title: 'Fra hvilken side?', text: ['Du sejler mod vest, og strømmen er stadig sydgående. Fra hvilken side kommer den ind?'],
              options: ['Bagbord', 'Styrbord'],
              why: ['Nej. Sejler du mod vest, er nord til højre. Prøv igen.', 'Rigtigt. Den kommer fra nord, og det er styrbord side, når du sejler mod vest. Så den lægges til fra søkort til kompas.'] },
            en: { title: 'From which side?', text: ['You are sailing west, and the current is still setting south. From which side does it come in?'],
              options: ['Port', 'Starboard'],
              why: ['No. When you sail west, north is on your right. Try again.', 'Correct. It comes from the north, which is the starboard side when you sail west. So it is added from chart to compass.'] },
          },
          {
            drawings: ['drift:90,,0'],
            drift: { wind: [0, 13] },
            da: { title: 'Nu kommer vinden', text: [
              'Strømmen er væk, men nu blæser det 13 m/s fra nord. Vind har navn efter det sted, den kommer fra. Det er omvendt af strøm.',
              'Vinden skubber båden mod syd, så den får afdrift. Den retter du for på samme måde: styr op mod vinden.',
              'Hold beh.K.rv på 090° igen.',
            ] },
            en: { title: 'Now comes the wind', text: [
              'The current is gone, but now the wind is 13 m/s from the north. A wind is named after where it comes from. That is the opposite of a current.',
              'The wind pushes the boat south, so it makes leeway. You correct for that in the same way: steer up into the wind.',
              'Keep beh.K.rv at 090° again.',
            ] },
          },
        ],
      },
      {
        until: { over: 90, course: 84, within: 2, hold: 6, track: true },
        da: { goal: 'Fuld gas. Styr op mod vinden, til beh.K.rv er 090°' },
        en: { goal: 'Full throttle. Steer up into the wind until beh.K.rv is 090°' },
        cards: [
          {
            da: { title: 'Afdrift på 5°', text: [
              'Stævnen peger ca. 5° op mod vinden, for vinden giver ca. 5° afdrift.',
              'Sejler du langsommere, bliver både afdrift og strøm til flere grader, for så har de længere tid til at flytte båden.',
              'På en rigtig tur skønner du, hvor mange grader det er. Tegn altid en lille skitse, så du får siden rigtigt.',
            ] },
            en: { title: 'A leeway of 5°', text: [
              'The bow points about 5° up into the wind, as the wind gives about 5° of leeway.',
              'If you go slower, both leeway and current become more degrees, as they have longer to move the boat.',
              'On a real trip you estimate how many degrees it is. Always make a small sketch, so you get the side right.',
            ] },
          },
          {
            work: ['sides'],
            drawings: ['drift:180,,270'],
            answer: 1,
            da: { title: 'Vind fra vest', text: ['Du vil sejle mod syd, og vinden er fra vest. Fra søkort til kompas: skal afdriften lægges til eller trækkes fra?'],
              options: ['Trækkes fra', 'Lægges til'],
              why: ['Nej. Sejler du mod syd, er vest på styrbord side. Prøv igen.', 'Rigtigt. Vinden kommer ind fra styrbord, og SB er plus. Stævnen drejes mod vest, op mod vinden.'] },
            en: { title: 'Wind from the west', text: ['You want to sail south, and the wind is from the west. From chart to compass: is the leeway added or subtracted?'],
              options: ['Subtracted', 'Added'],
              why: ['No. When you sail south, west is on the starboard side. Try again.', 'Correct. The wind comes in from starboard, and starboard is plus. The bow is turned west, up into the wind.'] },
          },
          {
            drawings: ['drift:0,90,90'],
            answer: 2,
            da: { title: 'Strøm og vind på én gang', text: ['Du sejler mod nord. Strømmen er østgående, og vinden er fra øst. Fra hvilke sider kommer de ind?'],
              options: ['Begge fra bagbord', 'Begge fra styrbord', 'Strøm fra bagbord, vind fra styrbord', 'Strøm fra styrbord, vind fra bagbord'],
              why: ['Nej. En østenvind kommer fra øst. Prøv igen.', 'Nej. En østgående strøm kommer fra vest. Prøv igen.', 'Rigtigt. Strømmen løber mod øst og kommer fra vest. Vinden kommer fra øst.', 'Nej. Det er lige omvendt. Prøv igen.'] },
            en: { title: 'Current and wind together', text: ['You are sailing north. The current is setting east, and the wind is from the east. From which sides do they come in?'],
              options: ['Both from port', 'Both from starboard', 'Current from port, wind from starboard', 'Current from starboard, wind from port'],
              why: ['No. An easterly wind comes from the east. Try again.', 'No. A current setting east comes from the west. Try again.', 'Correct. The current runs east and comes from the west. The wind comes from the east.', 'No. It is the other way round. Try again.'] },
          },
          {
            drawings: ['three-courses'],
            da: { title: 'Det har du lært', text: [
              'Styret kurs er stævnens retning. Afdrift giver sejlet kurs, og strøm giver beholden kurs.',
              'Vind har navn efter, hvor den kommer fra. Strøm har navn efter, hvor den løber hen.',
              'Fra søkort til kompas styrer du op imod: ind fra BB er minus, ind fra SB er plus. Fra kompas til søkort er det omvendt.',
            ] },
            en: { title: 'What you have learned', text: [
              'The heading is the direction of the bow. Leeway gives the course through the water, and current gives the course over ground.',
              'A wind is named after where it comes from. A current is named after where it runs to.',
              'From chart to compass you steer up against them: in from port is minus, in from starboard is plus. From compass to chart it is the other way round.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'hele-skemaet',
    lesson: 'kursretteskema',
    part: 4,
    show: ['compass', 'minimap'],
    help: ['dev', 'sides'],
    maxKn: 10,
    start: { x: 330, z: 1950, heading: 90 },
    da: { title: 'Hele skemaet', text: 'Sejl til to søjler, du ikke kan se, med strøm og vind' },
    en: { title: 'The whole table', text: 'Sail to two columns you cannot see, with current and wind' },
    steps: [
      {
        cards: [
          {
            schema: { start: 90, mv: 4, current: -6, leeway: 5 },
            da: { title: 'Alle linjer', text: [
              'Nu er hele skemaet med. Øverst står beholden kurs, den kurs du har målt i søkortet.',
              'Rækkefølgen er fast: strøm, afdrift, misvisning, deviation.',
              'Her kommer strømmen ind fra BB og trækkes fra. Vinden kommer ind fra SB og lægges til.',
            ] },
            en: { title: 'All the lines', text: [
              'Now the whole table is used. At the top is the course over ground, the course you have measured on the chart.',
              'The order is fixed: current, leeway, variation, deviation.',
              'Here the current comes in from port and is subtracted. The wind comes in from starboard and is added.',
            ] },
          },
          {
            schema: { start: 270, mv: 4, current: 6, leeway: 5, ask: true },
            drawings: ['drift:270,180,0', 'dev-table:240'],
            drift: { current: [180, 1.05], wind: [0, 13] },
            da: { title: 'Første tur: 270°', text: [
              'Den første søjle ligger 600 m væk. I søkortet er kursen 270°, men søjlen kan først ses, når du er tæt på.',
              'Strømmen er sydgående og sætter 6°. Vinden er fra nord og giver 5° afdrift. Misvisningen er 4° Ø.',
              'Husk tallet nederst.',
            ] },
            en: { title: 'First trip: 270°', text: [
              'The first column is 600 m away. On the chart the course is 270°, but the column cannot be seen until you are close.',
              'The current is setting south and sets you 6°. The wind is from the north and gives 5° of leeway. The variation is 4° E.',
              'Remember the number at the bottom.',
            ] },
          },
        ],
      },
      {
        at: { x: -270, z: 1950, r: 26, near: 85 },
        da: { goal: 'Fuld gas. Styr st.K.dv {dv}° fra dit skema (beh.K.rv 270°)', miss: 'Du er sejlet forbi søjlen. Kursen passede ikke helt. Nu kan søjlen ses, så vend om, og sejl hen til den.' },
        en: { goal: 'Full throttle. Steer st.K.dv {dv}° from your table (beh.K.rv 270°)', miss: 'You have sailed past the column. The course was not quite right. The column can be seen now, so turn round and sail to it.' },
        cards: [
          {
            da: { title: 'Fundet', text: [
              '274° på kompasset gav 270° over grunden. Se på den prikkede linje på minikortet: den går lige mod vest, selv om stævnen pegede op mod nord.',
            ] },
            en: { title: 'Found', text: [
              '274° on the compass gave 270° over the ground. Look at the dotted line on the small chart: it runs due west, though the bow pointed up to the north.',
            ] },
          },
          {
            schema: { start: 120, mv: 4, current: -5, leeway: -5, ask: true },
            drawings: ['drift:120,180,0', 'dev-table:80'],
            da: { title: 'Anden tur: 120°', text: [
              'Den næste søjle ligger 550 m væk, og kursen i søkortet er 120°.',
              'Strøm og vind er de samme, men kommer mere skråt ind nu. Regn med 5° for strømmen og 5° afdrift. Misvisningen er 4° Ø.',
            ] },
            en: { title: 'Second trip: 120°', text: [
              'The next column is 550 m away, and the course on the chart is 120°.',
              'Current and wind are the same, but now come in more at a slant. Reckon with 5° for the current and 5° of leeway. The variation is 4° E.',
            ] },
          },
        ],
      },
      {
        at: { x: 206, z: 2225, r: 26, near: 85 },
        da: { goal: 'Fuld gas. Styr st.K.dv {dv}° fra dit skema (beh.K.rv 120°)', miss: 'Du er sejlet forbi søjlen. Kursen passede ikke helt. Nu kan søjlen ses, så vend om, og sejl hen til den.' },
        en: { goal: 'Full throttle. Steer st.K.dv {dv}° from your table (beh.K.rv 120°)', miss: 'You have sailed past the column. The course was not quite right. The column can be seen now, so turn round and sail to it.' },
        cards: [
          {
            da: { title: 'Også den', text: [
              'Denne gang kom både strøm og vind ind fra BB, så du styrede 108°.',
              'Samme strøm og vind kan altså være plus på én kurs og minus på en anden. Tegn en skitse hver gang.',
            ] },
            en: { title: 'That one too', text: [
              'This time both current and wind came in from port, so you steered 108°.',
              'So the same current and wind can be plus on one course and minus on another. Make a sketch every time.',
            ] },
          },
          {
            schema: { up: true, start: 290, mv: 4, current: -6, leeway: -5, ask: true },
            drawings: ['drift:296,0,180', 'dev-table:260'],
            da: { title: 'Fra kompas til søkort', text: [
              'En anden dag har du styret 290° på kompasset. Vinden var fra syd og gav 5° afdrift. Strømmen var nordgående og satte 6°. Misvisningen er 4° Ø.',
              'Hvilken kurs tegner du i søkortet? Læg mærke til, at BB nu er plus.',
            ] },
            en: { title: 'From compass to chart', text: [
              'On another day you have steered 290° on the compass. The wind was from the south and gave 5° of leeway. The current was setting north and set you 6°. The variation is 4° E.',
              'Which course do you draw on the chart? Notice that port is plus now.',
            ] },
          },
          {
            schema: { start: 270, mv: 4, current: 6, leeway: 5 },
            da: { title: 'Det har du lært', text: [
              'Fra søkort til kompas: strøm, afdrift, misvisning, deviation. BB minus, SB plus, v plus, ø minus.',
              'Fra kompas til søkort: samme linjer nedefra og op, og alle fortegn byttes om.',
              'I spillet på det store kort kan du slå kursretteskemaet til og se tallene skifte, mens du sejler.',
            ] },
            en: { title: 'What you have learned', text: [
              'From chart to compass: current, leeway, variation, deviation. Port minus, starboard plus, W plus, E minus.',
              'From compass to chart: the same lines from the bottom up, with all the signs changed.',
              'In the game on the main map you can turn on the course correction table and see the numbers change as you sail.',
            ] },
          },
        ],
      },
    ],
  },
  // ---------- Pejling og stedbestemmelse (on the coast map, js/lesson-coast.js) ----------
  {
    id: 'stedlinjer',
    lesson: 'pejling',
    part: 1,
    show: ['compass', 'minimap'],
    start: { x: 160, z: -110, heading: 275 },
    da: { title: 'Stedlinjer', text: 'To ting i samme retning viser, hvor du er' },
    en: { title: 'Position lines', text: 'Two things in the same direction show where you are' },
    steps: [
      {
        cards: [
          {
            drawings: ['lines:transit', 'lines:bearing', 'lines:distance'],
            da: { title: 'Hvor er jeg?', captions: ['Mærke', 'Pejling', 'Afstand'], text: [
              'En stedlinje er en linje i søkortet, som du ved, du er på.',
              'Du kan få den af et mærke, en pejling eller en afstand.',
              'Én stedlinje er ikke nok til at vide, hvor du er. Du skal bruge to, der krydser hinanden.',
            ] },
            en: { title: 'Where am I?', captions: ['Transit', 'Bearing', 'Distance'], text: [
              'A position line is a line on the chart that you know you are on.',
              'You get one from a transit, a bearing or a distance.',
              'One position line is not enough to know where you are. You need two that cross.',
            ] },
          },
          {
            look: 'skorstenen',
            drawings: ['lines:transit'],
            da: { title: 'Et mærke', text: [
              'Når to ting ligger i samme retning, er de overét. Det kalder man et mærke.',
              'Inde ved Bugtby står en skorsten ved vandet og en kirke længere inde. Lige nu står de ikke på linje.',
              'Sejl mod vest, og hold øje med dem. Knappen med øjet holder dem i syne.',
            ] },
            en: { title: 'A transit', text: [
              'When two things lie in the same direction, they are in line. That is called a transit.',
              'At Bugtby there is a chimney by the water and a church farther inland. Right now they are not in line.',
              'Sail west and watch them. The button with the eye keeps them in view.',
            ] },
          },
        ],
      },
      {
        until: { transit: ['skorstenen', 'bugtby-kirke'] },
        look: 'skorstenen',
        da: { goal: 'Sejl mod vest, til skorstenen og kirken er overét' },
        en: { goal: 'Sail west until the chimney and the church are in line' },
        cards: [
          {
            look: 'skorstenen',
            da: { title: 'Overét', text: [
              'Nu står skorstenen lige foran kirken. Tegner du en linje gennem dem i søkortet, ligger du på den linje.',
              'Et mærke er den mest nøjagtige stedlinje. Du behøver hverken kompas eller regnestykke.',
              'Står de ikke helt på linje, siger man, at der er skel i mærket.',
            ] },
            en: { title: 'In line', text: [
              'Now the chimney is right in front of the church. Draw a line through them on the chart, and you are on that line.',
              'A transit is the most accurate position line. You need neither a compass nor a sum.',
              'If they are not quite in line, the transit is said to be open.',
            ] },
          },
          {
            answer: 2,
            da: { title: 'Den bedste stedlinje', text: ['Du kan vælge mellem tre stedlinjer. Hvilken stoler du mest på?'],
              options: ['Et fyr i en gættet afstand', 'En pejling af en mølle', 'To båker overét'],
              why: ['Nej. En afstand er den mest usikre. Prøv igen.', 'Nej. En pejling er god, men du kan komme til at aflæse eller regne forkert. Prøv igen.', 'Rigtigt. Først mærke, så pejling, og til sidst afstand.'] },
            en: { title: 'The best position line', text: ['You can choose between three position lines. Which one do you trust the most?'],
              options: ['A lighthouse at a guessed distance', 'A bearing of a windmill', 'Two beacons in line'],
              why: ['No. A distance is the least certain. Try again.', 'No. A bearing is good, but you may read it or work it out wrongly. Try again.', 'Correct. First a transit, then a bearing, and last a distance.'] },
          },
          {
            answer: 1,
            da: { title: 'Hvad med bøjer?', text: ['To bøjer ligger overét. Hvorfor skal du være forsigtig med det mærke?'],
              options: ['Bøjer er for små til at sigte efter', 'En bøje kan være flyttet', 'Bøjer står ikke i søkortet'],
              why: ['Nej. Du kan godt sigte efter en bøje. Prøv igen.', 'Rigtigt. Is, storm eller en påsejling kan flytte en bøje. Brug hellere noget, der står fast på land.', 'Jo, bøjer står i søkortet. Prøv igen.'] },
            en: { title: 'What about buoys?', text: ['Two buoys are in line. Why should you be careful with that transit?'],
              options: ['Buoys are too small to aim at', 'A buoy may have moved', 'Buoys are not on the chart'],
              why: ['No. You can aim at a buoy. Try again.', 'Correct. Ice, a storm or a collision can move a buoy. Rather use something fixed on land.', 'Yes they are. Try again.'] },
          },
        ],
      },
    ],
  },
  {
    id: 'pejling-fyr',
    lesson: 'pejling',
    part: 2,
    show: ['compass', 'minimap', 'sight', 'chartTools'],
    help: ['signs'],
    start: { x: -160, z: -170, heading: 60 },
    da: { title: 'Tag en pejling', text: 'Pejl, ret for misvisning, og tegn linjen i søkortet' },
    en: { title: 'Take a bearing', text: 'Take it, correct for variation and draw the line on the chart' },
    steps: [
      {
        cards: [
          {
            drawings: ['lines:bearing'],
            da: { title: 'At pejle', text: [
              'At pejle er at måle retningen til noget, der står i søkortet, for eksempel et fyr, en kirke eller en mølle.',
              'Du bruger et håndpejlekompas. Det peger mod magnetisk nord, så tallet er misvisende: Pejl.mv.',
              'I søkortet skal du bruge den retvisende pejling: Pejl.rv.',
            ] },
            en: { title: 'Taking a bearing', text: [
              'Taking a bearing means measuring the direction to something on the chart, such as a lighthouse, a church or a windmill.',
              'You use a hand bearing compass. It points to magnetic north, so the number is magnetic: Pejl.mv.',
              'On the chart you need the true bearing: Pejl.rv.',
            ] },
          },
          {
            work: ['signs'],
            answer: 0,
            da: { title: 'Fra Pejl.mv til Pejl.rv', text: [
              'Fra kompas til søkort lægger du øst til og trækker vest fra. Misvisningen er 4° Ø.',
              'Du pejler et fyr i Pejl.mv 140°. Hvad er Pejl.rv?',
            ], options: ['144°', '136°', '140°'],
              why: ['Rigtigt. 140° + 4° = 144°.', 'Nej. Øst skal lægges til, når du går fra kompas til søkort. Prøv igen.', 'Nej. Du skal rette for misvisningen. Prøv igen.'] },
            en: { title: 'From Pejl.mv to Pejl.rv', text: [
              'From compass to chart you add east and subtract west. The variation is 4° E.',
              'You take a bearing of a lighthouse: Pejl.mv 140°. What is Pejl.rv?',
            ], options: ['144°', '136°', '140°'],
              why: ['Correct. 140° + 4° = 144°.', 'No. East is added when you go from compass to chart. Try again.', 'No. You must correct for variation. Try again.'] },
          },
          {
            look: 'oestmoellen',
            da: { title: 'Prøv selv', text: [
              'Ude mod øst står Østmøllen på kysten. Den skal du pejle.',
              'Tryk på Pejl under kompasset. Træk, til den røde streg står midt på møllen, og tryk Tag pejling.',
              'Med + og − ser du tættere på. Hånden ryster lidt, så vent på et roligt øjeblik.',
            ] },
            en: { title: 'Try it', text: [
              'To the east Østmøllen, a windmill, stands on the coast. Take a bearing of it.',
              'Press Bearing under the compass. Drag until the red line is in the middle of the windmill, then press Take bearing.',
              'With + and − you look closer. Your hand shakes a little, so wait for a calm moment.',
            ] },
          },
        ],
      },
      {
        until: { bearing: ['oestmoellen'] },
        look: 'oestmoellen',
        da: { goal: 'Tryk på Pejl, og pejl Østmøllen' },
        en: { goal: 'Press Bearing and take a bearing of Østmøllen' },
        cards: [
          {
            da: { title: 'Tegn linjen', text: [
              'Du pejlede Østmøllen i Pejl.mv {pmv}°. Misvisningen er 4° Ø. Regn Pejl.rv ud.',
              'Tryk på minikortet, så åbner søkortet. Tryk på Tegn pejlelinje og derefter på Østmøllen ude mod øst.',
              'Vælg din pejling på listen, og skriv Pejl.rv.',
            ] },
            en: { title: 'Draw the line', text: [
              'You took the bearing of Østmøllen: Pejl.mv {pmv}°. The variation is 4° E. Work out Pejl.rv.',
              'Press the small chart to open the chart. Press Plot bearing line, then press Østmøllen in the east.',
              'Choose your bearing in the list and type Pejl.rv.',
            ] },
          },
        ],
      },
      {
        until: { plot: ['oestmoellen'] },
        look: 'oestmoellen',
        da: { goal: 'Åbn søkortet, og tegn pejlelinjen fra Østmøllen' },
        en: { goal: 'Open the chart and draw the bearing line from Østmøllen' },
        cards: [
          {
            drawings: ['lines:bearing'],
            da: { title: 'En stedlinje', text: [
              'Pejl.rv blev {prv}°. Linjen går gennem møllen og gennem dig.',
              'Du tegner den fra møllen, altså den modsatte vej af den, du kiggede.',
              'Du er et sted på linjen, men du ved ikke hvor. Det kræver en stedlinje mere.',
            ] },
            en: { title: 'A position line', text: [
              'Pejl.rv was {prv}°. The line goes through the windmill and through you.',
              'You draw it from the windmill, that is, the opposite way from where you looked.',
              'You are somewhere on the line, but you do not know where. That takes one more position line.',
            ] },
          },
          {
            answer: 1,
            da: { title: 'Pejling over styrekompasset', text: ['Styrekompasset har deviation. Du styrer 090° og pejler et fyr i 180° over det. Hvilken deviation skal du bruge?'],
              options: ['Den for 180°, som du pejlede', 'Den for 090°, som du styrer', 'Slet ingen'],
              why: ['Nej. Deviationen afhænger af, hvordan båden vender, ikke af hvor du kigger hen. Prøv igen.', 'Rigtigt. Deviationen kommer fra båden, så det er den styrede kurs, du slår op.', 'Nej. Styrekompasset har deviation. Prøv igen.'] },
            en: { title: 'A bearing over the steering compass', text: ['The steering compass has deviation. You steer 090° and take a bearing of a lighthouse over it: 180°. Which deviation do you use?'],
              options: ['The one for 180°, the bearing', 'The one for 090°, your course', 'None at all'],
              why: ['No. The deviation depends on how the boat is heading, not on where you look. Try again.', 'Correct. The deviation comes from the boat, so you look up the course you steer.', 'No. The steering compass has deviation. Try again.'] },
          },
          {
            da: { title: 'Håndpejlekompasset', text: [
              'Et håndpejlekompas er ikke bygget ind i båden, så deviationstabellen gælder ikke for det.',
              'Stå et sted væk fra motor, jern og højttalere, når du pejler. Så er det nok at rette for misvisningen.',
              'Vælg helst noget, der er tæt på. Så betyder en lille fejl i pejlingen mindre.',
            ] },
            en: { title: 'The hand bearing compass', text: [
              'A hand bearing compass is not built into the boat, so the deviation table does not apply to it.',
              'Stand away from the engine, iron and loudspeakers when you take a bearing. Then it is enough to correct for variation.',
              'Preferably choose something close by. Then a small error in the bearing matters less.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'krydspejling',
    lesson: 'pejling',
    part: 3,
    show: ['compass', 'minimap', 'sight', 'chartTools'],
    help: ['signs'],
    start: { x: 230, z: -300, heading: 20 },
    da: { title: 'Krydspejling', text: 'To pejlinger giver et observeret sted' },
    en: { title: 'Cross bearings', text: 'Two bearings give an observed position' },
    steps: [
      {
        cards: [
          {
            blind: true,
            drawings: ['lines:cross,84', 'lines:cross,24'],
            da: { title: 'To linjer, der krydser', captions: ['90°', '25°'], text: [
              'Med to pejlinger er du dér, hvor linjerne krydser hinanden. Det kalder man en krydspejling.',
              'De gule felter viser, hvor linjerne kan ligge, når pejlingen er et par grader forkert.',
              'Linjerne skal helst krydse omkring 90°, mindst 60° og højst 120°. Ellers bliver stedet usikkert.',
            ] },
            en: { title: 'Two lines that cross', captions: ['90°', '25°'], text: [
              'With two bearings you are where the lines cross. That is called a cross bearing.',
              'The yellow fields show where the lines may be when the bearing is a few degrees wrong.',
              'The lines should cross at about 90°, at least 60° and at most 120°. Otherwise the position is uncertain.',
            ] },
          },
          {
            answer: 2,
            da: { title: 'Vælg to ting', text: ['Du har allerede pejlet en kirke i Pejl.rv 010°. Hvad skal den næste pejling helst være?'],
              options: ['En skorsten i 025°', 'Et fyr i 185°', 'En mølle i 095°'],
              why: ['Nej. Så er der kun 15° mellem linjerne. Prøv igen.', 'Nej. 185° ligger næsten lige modsat 010°, så linjerne falder næsten sammen. Prøv igen.', 'Rigtigt. Der er 85° mellem dem, så linjerne krydser tydeligt.'] },
            en: { title: 'Choose two things', text: ['You have already taken a bearing of a church: Pejl.rv 010°. What should the next bearing preferably be?'],
              options: ['A chimney in 025°', 'A lighthouse in 185°', 'A windmill in 095°'],
              why: ['No. Then there is only 15° between the lines. Try again.', 'No. 185° is almost opposite 010°, so the lines nearly coincide. Try again.', 'Correct. There is 85° between them, so the lines cross clearly.'] },
          },
          {
            da: { title: 'Nu er båden væk', text: [
              'Fra nu af vises båden ikke i søkortet. Du skal selv finde ud af, hvor den er.',
              'Lad båden ligge stille. Pejl Nordpynt Fyr mod nord og Østmøllen mod øst.',
              'Tag de to pejlinger lige efter hinanden, så båden ikke når at flytte sig.',
            ] },
            en: { title: 'Now the boat is gone', text: [
              'From now on the boat is not shown on the chart. You must find out where it is yourself.',
              'Keep the boat still. Take a bearing of Nordpynt Fyr in the north and of Østmøllen in the east.',
              'Take the two bearings right after each other, so the boat does not move in between.',
            ] },
          },
        ],
      },
      {
        until: { bearing: ['nordpynt-fyr', 'oestmoellen'] },
        look: 'nordpynt-fyr',
        da: { goal: 'Pejl Nordpynt Fyr og Østmøllen' },
        en: { goal: 'Take bearings of Nordpynt Fyr and Østmøllen' },
        cards: [
          {
            da: { title: 'Tegn begge linjer', text: [
              'Læg misvisningen, 4° Ø, til begge pejlinger.',
              'Tryk på minikortet, og tegn en pejlelinje fra fyret og en fra møllen.',
              'Dine pejlinger står på listen i søkortet. Den første er fra det, du pejlede først.',
            ] },
            en: { title: 'Draw both lines', text: [
              'Add the variation, 4° E, to both bearings.',
              'Press the small chart and draw a bearing line from the lighthouse and one from the windmill.',
              'Your bearings are in the list on the chart. The first is of what you aimed at first.',
            ] },
          },
        ],
      },
      {
        until: { plot: ['nordpynt-fyr', 'oestmoellen'] },
        look: false,
        da: { goal: 'Tegn begge pejlelinjer i søkortet' },
        en: { goal: 'Draw both bearing lines on the chart' },
        cards: [
          {
            da: { title: 'Observeret sted', text: [
              'Dér, hvor linjerne krydser, er dit observerede sted. Du markerer det med en cirkel og skriver klokkeslæt og log ved.',
              'Åbn søkortet igen. Tryk på Observeret sted, og tryk så dér, hvor linjerne krydser. Klokkeslæt og log kommer på af sig selv.',
            ] },
            en: { title: 'Observed position', text: [
              'Where the lines cross is your observed position. Mark it with a circle and write the time and the log beside it.',
              'Open the chart again. Press Observed position, then press where the lines cross. The time and the log are added by themselves.',
            ] },
          },
        ],
      },
      {
        until: { fix: 45 },
        look: false,
        da: { goal: 'Sæt et observeret sted dér, hvor linjerne krydser' },
        en: { goal: 'Mark an observed position where the lines cross' },
        cards: [
          {
            blind: false,
            da: { title: 'Så tæt kom du', text: [
              'Din cirkel ligger {off} m fra båden. Nu kan du igen se båden i søkortet og sammenligne.',
              'Hånden ryster, og du aflæser hele grader. Derfor rammer du sjældent helt præcist.',
            ] },
            en: { title: 'This is how close you got', text: [
              'Your circle is {off} m from the boat. The boat is on the chart again, so you can compare.',
              'Your hand shakes and you read whole degrees. That is why you seldom hit the exact spot.',
            ] },
          },
          {
            drawings: ['lines:three'],
            answer: 1,
            da: { title: 'Tre pejlinger', text: ['Du tager en tredje pejling, og linjerne danner en lille trekant. Hvad betyder det?'],
              options: ['Én af pejlingerne skal slettes', 'Du er omkring trekanten, og den viser, hvor sikkert stedet er', 'Du skal bruge den linje, du tegnede sidst'],
              why: ['Nej. Du kan ikke vide, hvilken der er forkert. Prøv igen.', 'Rigtigt. En lille trekant er helt normal. Er den stor, er der en fejl, og så pejler du igen.', 'Nej. Linjerne er lige gode. Prøv igen.'] },
            en: { title: 'Three bearings', text: ['You take a third bearing, and the lines form a small triangle. What does it mean?'],
              options: ['One of the bearings must be deleted', 'You are around the triangle, and it shows how certain the position is', 'You must use the line you drew last'],
              why: ['No. You cannot know which one is wrong. Try again.', 'Correct. A small triangle is quite normal. If it is large there is a mistake, and you take the bearings again.', 'No. The lines are equally good. Try again.'] },
          },
        ],
      },
    ],
  },
  {
    id: 'kiming',
    lesson: 'pejling',
    part: 4,
    night: true,
    show: ['compass', 'minimap', 'sight'],
    start: { x: 60, z: -220, heading: 280 },
    da: { title: 'Kiming', text: 'Afstanden til et fyr, der lige dukker op' },
    en: { title: 'The horizon', text: 'The distance to a light that has just come up' },
    steps: [
      {
        cards: [
          {
            da: { title: 'Kimingen', text: [
              'Kimingen er linjen, hvor hav og himmel mødes. Jorden er rund, så det, der er langt væk, er gemt bag den.',
              'Når et fyr lige dukker op over kimingen, kan du regne ud, hvor langt der er til det.',
              'Afstanden er en cirkel om fyret, og den cirkel er en stedlinje.',
            ] },
            en: { title: 'The horizon', text: [
              'The horizon, kimingen in Danish, is the line where sea and sky meet. The Earth is round, so things far away are hidden behind it.',
              'When a light has just come up over the horizon, you can work out how far away it is.',
              'The distance is a circle round the light, and that circle is a position line.',
            ] },
          },
          {
            horizon: { flame: 17, eye: 2 },
            da: { title: 'Find afstanden', text: [
              'Fyret er 17 m højt, og dine øjne er 2 m over vandet. Du er på vej mod fyret.',
              'Træk i knappen, og stop, lige når lyset dukker op over kimingen.',
            ],
              under: 'Fyret er stadig skjult bag kimingen. Sejl lidt tættere på.',
              over: 'Du er for tæt på. Fyret er allerede kommet op. Gå lidt tilbage.',
              right: 'Rigtigt. Lyset dukker op, når der er 11,5 sm til fyret.' },
            en: { title: 'Find the distance', text: [
              'The light is 17 m high, and your eyes are 2 m above the water. You are heading for the light.',
              'Drag the button and stop just as the light comes up over the horizon.',
            ],
              under: 'The light is still hidden behind the horizon. Sail a little closer.',
              over: 'You are too close. The light has already come up. Go back a little.',
              right: 'Correct. The light comes up when it is 11.5 NM away.' },
          },
          {
            drawings: ['kiming-table'],
            da: { title: 'Kimingstabellen', text: [
              'Du slår to højder op i kimingstabellen: fyrets flammehøjde, som står i søkortet, og din egen øjenhøjde. Så lægger du afstandene sammen.',
              '17 m giver 8,6 sm, og 2 m giver 2,9 sm. I alt 11,5 sm.',
              'Uden tabel: tag kvadratroden af højden i meter, og gang med 2.',
            ] },
            en: { title: 'The horizon table', text: [
              'Look up two heights in the table: the height of the light, which is on the chart, and the height of your own eyes. Then add the distances.',
              '17 m gives 8.6 NM, and 2 m gives 2.9 NM. In all 11.5 NM.',
              'Without a table: take the square root of the height in metres and multiply by 2.',
            ] },
          },
          {
            drawings: ['kiming-table'],
            answer: 1,
            da: { title: 'Regn selv', text: ['Et fyr har flammehøjden 20 m. Din øjenhøjde er 2,5 m. Fyret er lige dukket op. Hvor langt er der til det?'],
              options: ['9,3 sm', '12,6 sm', '6,0 sm'],
              why: ['Nej. Du mangler din egen øjenhøjde. Prøv igen.', 'Rigtigt. 9,3 + 3,3 = 12,6 sm.', 'Nej. De to afstande skal lægges sammen. Prøv igen.'] },
            en: { title: 'Work it out', text: ['A light is 20 m high. Your eyes are 2.5 m above the water. The light has just come up. How far away is it?'],
              options: ['9.3 NM', '12.6 NM', '6.0 NM'],
              why: ['No. You left out the height of your own eyes. Try again.', 'Correct. 9.3 + 3.3 = 12.6 NM.', 'No. The two distances must be added. Try again.'] },
          },
          {
            answer: 0,
            drawings: ['kiming-table'],
            da: { title: 'Lysvidden', text: ['I søkortet står "Fl.5s 17m 8M". Lysvidden er altså 8 sm. Din øjenhøjde er 2 m. Hvornår ser du fyret første gang en klar nat?'],
              options: ['Ved 8 sm', 'Ved 11,5 sm', 'Ved 19,5 sm'],
              why: ['Rigtigt. Fyret er over kimingen fra 11,5 sm, men lyset rækker kun 8 sm. Så her kan kimingen ikke bruges.', 'Nej. Så langt rækker lyset ikke. Prøv igen.', 'Nej. Lysvidden skal ikke lægges til. Prøv igen.'] },
            en: { title: 'The range of the light', text: ['The chart says "Fl.5s 17m 8M", so the range of the light is 8 NM. Your eyes are 2 m above the water. When do you first see the light on a clear night?'],
              options: ['At 8 NM', 'At 11.5 NM', 'At 19.5 NM'],
              why: ['Correct. The light is above the horizon from 11.5 NM, but it only reaches 8 NM. So the horizon cannot be used here.', 'No. The light does not reach that far. Try again.', 'No. The range is not to be added. Try again.'] },
          },
          {
            inStepWith: 'vestpynt-fyr',
            da: { title: 'Pejling og afstand', text: [
              'Lad os sige, at Vestpynt Fyr ude mod vest lige er dukket op over kimingen. Så kender du afstanden.',
              'Pejler du det samme fyr, har du to stedlinjer: en cirkel og en linje.',
              'Pejl Vestpynt Fyr. Det blinker én gang hvert 5. sekund.',
            ] },
            en: { title: 'Bearing and distance', text: [
              'Let us say that Vestpynt Fyr in the west has just come up over the horizon. Then you know the distance.',
              'If you take a bearing of the same light, you have two position lines: a circle and a line.',
              'Take a bearing of Vestpynt Fyr. It flashes once every 5 seconds.',
            ] },
          },
        ],
      },
      {
        until: { bearing: ['vestpynt-fyr'] },
        look: 'vestpynt-fyr',
        da: { goal: 'Tryk på Pejl, og pejl Vestpynt Fyr' },
        en: { goal: 'Press Bearing and take a bearing of Vestpynt Fyr' },
        cards: [
          {
            drawings: ['lines:distance', 'lines:bearing'],
            da: { title: 'Ét fyr, to stedlinjer', captions: ['Kiming', 'Pejling'], text: [
              'Pejl.mv blev {pmv}°, så Pejl.rv er {prv}°. Afsæt afstanden på den linje, så har du et sted.',
              'Men kiming er en meget usikker afstand. Luften bøjer lyset, og bølger gør det svært at se, hvornår fyret dukker op.',
              'Brug derfor stedet som et skøn, og find et bedre, så snart du kan pejle to ting.',
            ] },
            en: { title: 'One light, two position lines', captions: ['Horizon', 'Bearing'], text: [
              'Pejl.mv was {pmv}°, so Pejl.rv is {prv}°. Mark off the distance on that line, and you have a position.',
              'But the horizon gives a very uncertain distance. The air bends the light, and waves make it hard to see when the light comes up.',
              'So use the position as an estimate, and find a better one as soon as you can take bearings of two things.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'find-dig-selv',
    lesson: 'pejling',
    part: 5,
    show: ['compass', 'minimap', 'sight', 'chartTools'],
    help: ['signs'],
    start: { x: -120, z: -160, heading: 300 },
    da: { title: 'Find dig selv', text: 'Tågen letter. Hvor er du?' },
    en: { title: 'Find yourself', text: 'The fog lifts. Where are you?' },
    steps: [
      {
        cards: [
          {
            blind: true,
            fog: 'thick',
            da: { title: 'Tåge', text: [
              'Tågen er kommet, og du har sejlet længe uden at kunne se land. Du ved ikke længere, hvor du er.',
              'Vent, til tågen letter.',
            ] },
            en: { title: 'Fog', text: [
              'The fog has come, and you have sailed for a long time without seeing land. You no longer know where you are.',
              'Wait until the fog lifts.',
            ] },
          },
          {
            fog: 'none',
            move: { x: -430, z: -330, heading: 95 },
            da: { title: 'Tågen er lettet', text: [
              'Nu kan du se land igen. Båden vises ikke i søkortet.',
              'Vælg selv to eller tre ting at pejle. Du kan bruge kirken, skorstenen, møllen og de to fyr. Se på søkortet, hvor de står.',
              'Vestpynt Fyr og Nordpynt Fyr ligner hinanden om dagen. Se også på, hvad der ellers er omkring dem.',
            ] },
            en: { title: 'The fog has lifted', text: [
              'Now you can see land again. The boat is not shown on the chart.',
              'Choose two or three things to take bearings of. You can use the church, the chimney, the windmill and the two lighthouses. See on the chart where they are.',
              'Vestpynt Fyr and Nordpynt Fyr look alike by day. Look at what else is around them too.',
            ] },
          },
        ],
      },
      {
        until: { fix: 60 },
        look: false,
        da: { goal: 'Pejl, tegn linjerne, og sæt dit observerede sted i søkortet' },
        en: { goal: 'Take bearings, draw the lines and mark your observed position on the chart' },
        cards: [
          {
            blind: false,
            da: { title: 'Du fandt dig selv', text: [
              'Din cirkel ligger {off} m fra båden. Nu ved du igen, hvor du er.',
              'Et sted, du har fundet på én måde, skal altid kontrolleres på en anden måde.',
            ] },
            en: { title: 'You found yourself', text: [
              'Your circle is {off} m from the boat. Now you know where you are again.',
              'A position found in one way must always be checked in another way.',
            ] },
          },
          {
            answer: 1,
            da: { title: 'Kontrol', text: ['Du har lige lavet en krydspejling. Hvad er en god kontrol?'],
              options: ['Regne det samme regnestykke igen', 'Sammenligne dybden på ekkoloddet med søkortet', 'Pejle det samme fyr en gang til'],
              why: ['Nej. Så opdager du ikke, hvis du har pejlet et forkert fyr. Prøv igen.', 'Rigtigt. Du kan også bruge GPS, en bøje, du passerer, eller dit bestik.', 'Nej. Det er den samme metode igen. Prøv igen.'] },
            en: { title: 'Checking', text: ['You have just taken cross bearings. What is a good check?'],
              options: ['Doing the same sum again', 'Comparing the depth on the echo sounder with the chart', 'Taking another bearing of the same light'],
              why: ['No. Then you do not notice if you used the wrong lighthouse. Try again.', 'Correct. You can also use GPS, a buoy you pass, or your dead reckoning.', 'No. That is the same method again. Try again.'] },
          },
          {
            da: { title: 'Det har du lært', text: [
              'To stedlinjer, der krydser, giver et observeret sted. Mærke er bedst, så pejling, og til sidst afstand.',
              'Pejl.mv rettes med misvisningen til Pejl.rv: øst plus og vest minus.',
              'Vælg ting, der er tæt på, og linjer, der krydser omkring 90°. Kontrollér altid stedet på en anden måde.',
            ] },
            en: { title: 'What you have learned', text: [
              'Two position lines that cross give an observed position. A transit is best, then a bearing, and last a distance.',
              'Pejl.mv is corrected with the variation to Pejl.rv: east plus and west minus.',
              'Choose things that are close and lines that cross at about 90°. Always check the position in another way.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'snaevert-loeb',
    lesson: 'snaevre-loeb',
    part: 1,
    show: ['compass', 'minimap'],
    start: { x: -270, z: 60, heading: 195 },
    maxKn: 10,
    da: { title: 'Snævre løb', text: 'Hold til styrbord, og sejl gennem Vestersund.' },
    en: { title: 'Narrow channels', text: 'Keep to starboard and sail through Vestersund.' },
    steps: [
      {
        cards: [
          {
            drawings: ['routes:channel'],
            da: { title: 'Hold til styrbord', text: [
              'Foran dig ligger Vestersund, et snævert løb mellem to øer.',
              'I et snævert løb holder du dig så langt ude i løbets styrbord side, som det er sikkert. Så passerer man hinanden bagbord mod bagbord.',
            ] },
            en: { title: 'Keep to starboard', text: [
              'Ahead of you is Vestersund, a narrow channel between two islands.',
              'In a narrow channel you keep as far out towards its starboard side as is safe. Then boats pass each other port to port.',
            ] },
          },
          {
            answer: 1,
            da: { title: 'Bøjerne på vej ud', text: ['Du sejler ud mod havet. Hvilke bøjer skal du have tæt på om styrbord?'],
              options: ['De grønne', 'De røde'],
              why: ['Nej. Grønne bøjer har du om styrbord, når du er for indgående. Prøv igen.', 'Rigtigt. Du er for udgående, så de røde bøjer er på din styrbord side.'] },
            en: { title: 'The buoys on the way out', text: ['You are sailing out to sea. Which buoys should be close by on your starboard side?'],
              options: ['The green ones', 'The red ones'],
              why: ['No. Green buoys are to starboard when you are coming in from the sea. Try again.', 'Correct. You are going out, so the red buoys are on your starboard side.'] },
          },
        ],
      },
      {
        at: { x: -318, z: 235, r: 28 },
        look: false,
        da: { goal: 'Sejl hen til indsejlingen til Vestersund' },
        en: { goal: 'Sail to the entrance to Vestersund' },
        cards: [
          {
            signals: ['l'],
            da: { title: 'Et sving forude', text: [
              'Løbet drejer længere fremme, og et andet skib kan være skjult bag øen.',
              'Før sådan et sving giver du én lang tone. Et skib på den anden side svarer med én lang tone.',
            ] },
            en: { title: 'A bend ahead', text: [
              'The channel turns further on, and another ship may be hidden behind the island.',
              'Before such a bend you give one prolonged blast. A ship on the other side answers with one prolonged blast.',
            ] },
          },
          {
            blow: 'l',
            reply: 'l',
            da: { title: 'Giv signalet', text: ['Fortæl med hornet, at du nærmer dig svinget.'],
              right: 'Rigtigt. Nogen svarer med én lang tone, så der er et skib på vej imod dig.' },
            en: { title: 'Give the signal', text: ['Use the horn to tell others that you are approaching the bend.'],
              right: 'Correct. Someone answers with one prolonged blast, so a ship is coming towards you.' },
          },
          {
            view: 'thea',
            study: false,
            da: { title: 'Thea er på vej ind', text: [
              'Thea er 45 m lang og kan kun sejle sikkert i selve løbet.',
              'Din båd er under 20 m. Du må ikke gøre det svært for hende at komme igennem. Det gælder også sejlbåde og skibe, der fisker.',
            ] },
            en: { title: 'Thea is on her way in', text: [
              'Thea is 45 m long and can only sail safely in the channel itself.',
              'Your boat is under 20 m. You must not make it hard for her to get through. This also applies to sailing boats and vessels fishing.',
            ] },
          },
        ],
      },
      {
        at: { x: -352, z: 720, r: 30 },
        look: false,
        keep: { starboard: 'vestersund' },
        da: { goal: 'Hold dig i løbets styrbord side, og mød Thea bagbord mod bagbord' },
        en: { goal: 'Keep to the starboard side of the channel and meet Thea port to port' },
        cards: [
          {
            answer: 2,
            da: { title: 'Et endnu smallere løb', text: ['To skibe mødes, hvor løbet er så smalt, at de ikke kan passere hinanden sikkert. Hvem venter efter den danske regel?'],
              options: ['Det mindste skib', 'Det udgående skib', 'Det indgående skib'],
              why: ['Nej. Størrelsen afgør det ikke. Prøv igen.', 'Nej, det er omvendt. Prøv igen.', 'Rigtigt. Det indgående skib venter, medmindre der gælder en anden regel på stedet.'] },
            en: { title: 'An even narrower channel', text: ['Two ships meet where the channel is so narrow that they cannot pass each other safely. Which one waits under the Danish rule?'],
              options: ['The smaller ship', 'The outbound ship', 'The inbound ship'],
              why: ['No. Size does not decide it. Try again.', 'No, it is the other way round. Try again.', 'Correct. The inbound ship waits, unless another rule applies in that place.'] },
          },
          {
            signals: ['lls', 'llss', 'lsls'],
            da: { title: 'Overhaling i et snævert løb', text: [
              'Skal skibet foran give plads, før du kan overhale, spørger du med hornet:',
              'To lange og én kort: jeg vil overhale på din styrbord side. To lange og to korte: på din bagbord side.',
              'Lang, kort, lang, kort er svaret ja. Mindst fem korte betyder tvivl. Den, der overhaler, skal stadig holde af vejen.',
            ] },
            en: { title: 'Overtaking in a narrow channel', text: [
              'If the ship ahead must make room before you can overtake, you ask with the horn:',
              'Two prolonged and one short: I intend to overtake on your starboard side. Two prolonged and two short: on your port side.',
              'Prolonged, short, prolonged, short is the answer yes. At least five short mean doubt. The one overtaking must still keep clear.',
            ] },
          },
          {
            answer: 0,
            da: { title: 'Tid til frokost?', text: ['Du vil gerne holde en pause midt i løbet. Må du ankre her?'],
              options: ['Nej, find et sted uden for løbet', 'Ja, når jeg viser en sort kugle'],
              why: ['Rigtigt. Undgå så vidt muligt at ankre i et snævert løb.', 'Nej. Kuglen viser, at du ligger for anker, men du ligger stadig i vejen. Prøv igen.'] },
            en: { title: 'Time for lunch?', text: ['You would like a break in the middle of the channel. May you anchor here?'],
              options: ['No, find a place outside the channel', 'Yes, if I show a black ball'],
              why: ['Correct. Avoid anchoring in a narrow channel if you possibly can.', 'No. The ball shows that you are at anchor, but you are still in the way. Try again.'] },
          },
        ],
      },
      {
        at: { x: -345, z: 960, r: 30 },
        look: false,
        keep: { starboard: 'vestersund' },
        da: { goal: 'Sejl ud af løbet, stadig i styrbord side' },
        en: { goal: 'Sail out of the channel, still on the starboard side' },
        cards: [
          {
            da: { title: 'Ude af løbet', text: [
              'Hold til styrbord, giv plads til skibe, der kun kan sejle i løbet, og giv én lang tone før et sving.',
              'Du må heller ikke krydse løbet, hvis du kommer i vejen for sådan et skib.',
            ] },
            en: { title: 'Out of the channel', text: [
              'Keep to starboard, make room for ships that can only sail in the channel, and give one prolonged blast before a bend.',
              'You must not cross the channel either if that puts you in the way of such a ship.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'kryds-trafikrute',
    lesson: 'snaevre-loeb',
    part: 2,
    show: ['compass', 'minimap'],
    start: { x: -340, z: 1040, heading: 180 },
    maxKn: 12,
    da: { title: 'Kryds en trafikseparering', text: 'Læs den i søkortet, og kom sikkert over.' },
    en: { title: 'Crossing a separation scheme', text: 'Read it on the chart and get across safely.' },
    steps: [
      {
        cards: [
          {
            drawings: ['routes:tss'],
            da: { title: 'Trafikseparering', text: [
              'Hvor der er mange store skibe, deler man trafikken op, som på en motorvej. Pilene i søkortet viser retningen i hver trafikrute.',
              'Mellem ruterne ligger skillezonen. Den holder man sig ude af, medmindre man krydser.',
              'Mellem kysten og ruterne ligger kysttrafikzonen. Den må du bruge, når båden er under 20 m. Det samme må sejlskibe og skibe, der fisker.',
            ] },
            en: { title: 'Separation schemes', text: [
              'Where there are many large ships, the traffic is divided as on a motorway. The arrows on the chart show the direction in each traffic lane.',
              'Between the lanes is the separation zone. You keep out of it unless you are crossing.',
              'Between the coast and the lanes is the inshore traffic zone. You may use it when your boat is under 20 m. So may sailing vessels and vessels fishing.',
            ] },
          },
        ],
      },
      {
        until: { chart: true },
        da: { goal: 'Find trafiksepareringen i søkortet syd for øerne, og luk kortet igen' },
        en: { goal: 'Find the separation scheme on the chart south of the islands, then close the chart' },
        cards: [
          {
            answer: 1,
            da: { title: 'Hvilken vej sejler de?', text: ['Du skal mod syd. Hvor kommer skibene fra i den første trafikrute, du møder?'],
              options: ['Fra styrbord, altså fra vest', 'Fra bagbord, altså fra øst'],
              why: ['Nej. Se på pilene i den nordlige rute. Prøv igen.', 'Rigtigt. I den nordlige rute sejler de mod vest. I den sydlige rute kommer de fra din styrbord side.'] },
            en: { title: 'Which way do they go?', text: ['You are heading south. Where do the ships come from in the first lane you meet?'],
              options: ['From starboard, that is from the west', 'From port, that is from the east'],
              why: ['No. Look at the arrows in the northern lane. Try again.', 'Correct. In the northern lane they go west. In the southern lane they come from your starboard side.'] },
          },
          {
            drawings: ['routes:cross'],
            da: { title: 'Vinkelret over', text: [
              'Undgå at krydse, hvis du kan. Skal du over, så hold stævnen så vinkelret på trafikken som muligt. Her er det styret kurs, der tæller, også når strømmen sætter.',
              'Så er du hurtigst ude igen, og skibene kan tydeligt se, hvad du gør.',
              'Du er under 20 m og må ikke være til gene for skibene i ruten. Vent, til der er et godt hul.',
            ] },
            en: { title: 'Straight across', text: [
              'Avoid crossing if you can. If you must cross, point the bow as nearly at right angles to the traffic as you can. It is the heading that counts, even when there is a current.',
              'That gets you out again fastest, and the ships can clearly see what you are doing.',
              'You are under 20 m and must not impede the ships in the lane. Wait until there is a good gap.',
            ] },
          },
          {
            view: 'kronborg',
            study: false,
            da: { title: 'Kronborg er 300 m lang', text: [
              'Fra bagbord kommer et stort containerskib. Det gør 13 knob, næsten 7 meter i sekundet, og kan bruge flere kilometer på at stoppe. Det kan ikke vige for dig i ruten.',
              'Containerne spærrer for udsynet fra broen. Er du tæt på stævnen, kan de slet ikke se dig.',
              'Sejl aldrig ind foran. Bliv uden for ruten, til skibet er forbi, og sejl så over bag hækken.',
            ] },
            en: { title: 'Kronborg is 300 m long', text: [
              'A large container ship is coming from port. It does 13 knots, almost 7 metres a second, and can take several kilometres to stop. It cannot give way to you in the lane.',
              'The containers block the view from the bridge. If you are close to the bow, they cannot see you at all.',
              'Never go in front of it. Stay outside the lane until the ship has passed, then cross behind the stern.',
            ] },
          },
        ],
      },
      {
        at: { x: -340, z: 1450, r: 45 },
        look: false,
        keep: { lane: 'cross' },
        da: { goal: 'Lad Kronborg passere, vent på et hul, og sejl lige over' },
        en: { goal: 'Let Kronborg pass, wait for a gap and sail straight across' },
        cards: [
          {
            answer: 2,
            da: { title: 'Strøm på tværs', text: ['Du krydser mod syd, og strømmen sætter dig mod øst. Hvad gør du?'],
              options: ['Styrer mod vest for at holde en ret linje over bunden', 'Drejer med strømmen', 'Bliver ved med at styre lige på tværs'],
              why: ['Nej. Så er stævnen ikke vinkelret på trafikken, og du er længere tid i ruten. Prøv igen.', 'Nej. Så sejler du skråt gennem ruten. Prøv igen.', 'Rigtigt. Du driver lidt mod øst, men kommer hurtigst over.'] },
            en: { title: 'A current across', text: ['You are crossing southwards, and the current sets you to the east. What do you do?'],
              options: ['Steer to the west to keep a straight line over the ground', 'Turn with the current', 'Keep steering straight across'],
              why: ['No. Then the bow is not at right angles to the traffic, and you are in the lane for longer. Try again.', 'No. Then you go through the lane at a slant. Try again.', 'Correct. You drift a little to the east but get across fastest.'] },
          },
        ],
      },
    ],
  },
  {
    id: 'i-trafikruten',
    lesson: 'snaevre-loeb',
    part: 3,
    show: ['compass', 'minimap'],
    start: { x: -290, z: 1450, heading: 80 },
    maxKn: 12,
    da: { title: 'Sejl i en trafikrute', text: 'Ind under en lille vinkel, med trafikken og ud igen.' },
    en: { title: 'Sailing in a traffic lane', text: 'In at a small angle, with the traffic, and out again.' },
    steps: [
      {
        cards: [
          {
            drawings: ['routes:join'],
            da: { title: 'Ind i ruten', text: [
              'Du må gerne sejle i trafikruten, når du ikke er i vejen. Så sejler du samme vej som pilene.',
              'Normalt sejler man ind og ud ved rutens ender. Gør du det fra siden, skal det være under en så lille vinkel som muligt.',
              'Den nærmeste rute går mod øst. Hold til i dens sydlige kant, så de store skibe har plads.',
            ] },
            en: { title: 'Into the lane', text: [
              'You may sail in the traffic lane when you are not in the way. Then you go the same way as the arrows.',
              'Normally you join and leave at the ends of the lane. If you join from the side, do it at as small an angle as you can.',
              'The nearest lane goes east. Keep near its southern edge so the large ships have room.',
            ] },
          },
        ],
      },
      {
        at: { x: 20, z: 1356, r: 22 },
        look: false,
        keep: { lane: 'follow' },
        da: { goal: 'Sejl skråt ind i den østgående rute under en lille vinkel' },
        en: { goal: 'Join the eastbound lane at a small angle' },
        cards: [
          {
            answer: 0,
            da: { title: 'Et skib agterfra', text: ['Et stort skib kommer op bag dig i ruten. Hvad gælder?'],
              options: ['Jeg må ikke være til gene for det, og det skal holde af vejen, når det overhaler', 'Jeg skal altid sejle ud i skillezonen', 'Det må ikke overhale i en trafikrute'],
              why: ['Rigtigt. Begge dele gælder. Hold til siden i god tid, og hold en rolig kurs.', 'Nej. Skillezonen skal du holde dig ude af. Prøv igen.', 'Nej, det må det gerne. Prøv igen.'] },
            en: { title: 'A ship from astern', text: ['A large ship is coming up behind you in the lane. What applies?'],
              options: ['I must not impede it, and it must keep clear when it overtakes', 'I must always go out into the separation zone', 'It may not overtake in a traffic lane'],
              why: ['Correct. Both apply. Keep to the side in good time and hold a steady course.', 'No. You must keep out of the separation zone. Try again.', 'No, it may. Try again.'] },
          },
        ],
      },
      {
        at: { x: 310, z: 1356, r: 24 },
        look: false,
        keep: { lane: 'follow' },
        da: { goal: 'Følg trafikken mod øst i rutens sydlige kant' },
        en: { goal: 'Follow the traffic east along the southern edge of the lane' },
        cards: [
          {
            drawings: ['routes:cross'],
            da: { title: 'Over mod Østersund', text: [
              'Du skal nordpå til Østersund. Det er på tværs af begge ruter, så nu gælder reglen om at krydse.',
              'Se til begge sider. Drej, når der er plads, og sejl lige mod nord.',
            ] },
            en: { title: 'Across towards Østersund', text: [
              'You are going north to Østersund. That is across both lanes, so now the rule for crossing applies.',
              'Look both ways. Turn when there is room, and sail due north.',
            ] },
          },
        ],
      },
      {
        at: { x: 340, z: 1080, r: 40 },
        look: false,
        keep: { lane: 'leave' },
        da: { goal: 'Kryds vinkelret mod nord, når der er plads' },
        en: { goal: 'Cross at right angles to the north when there is room' },
        cards: [
          {
            answer: 1,
            da: { title: 'Langs kysten', text: ['Næste gang skal du bare mod øst langs øerne. Hvor sejler du med din båd på under 20 m?'],
              options: ['I skillezonen, for der er ingen skibe', 'I kysttrafikzonen', 'Mod øst i den nordlige trafikrute'],
              why: ['Nej. Skillezonen skal du holde dig ude af. Prøv igen.', 'Rigtigt. Der er du fri af de store skibe.', 'Nej. Der sejler skibene mod vest. Prøv igen.'] },
            en: { title: 'Along the coast', text: ['Next time you are just going east along the islands. Where do you sail in your boat of under 20 m?'],
              options: ['In the separation zone, as there are no ships there', 'In the inshore traffic zone', 'Eastwards in the northern lane'],
              why: ['No. You must keep out of the separation zone. Try again.', 'Correct. There you are clear of the large ships.', 'No. The ships go west there. Try again.'] },
          },
          {
            da: { title: 'Dybvandsruter', text: [
              'I søkortet kan der også stå DW ved en rute. Det er en dybvandsrute til store skibe, der stikker dybt.',
              'De kan ikke sejle udenom. Hold dig væk fra ruten, hvis du kan.',
            ] },
            en: { title: 'Deep-water routes', text: [
              'On the chart a route may also be marked DW. It is a deep-water route for large ships with a deep draught.',
              'They cannot go round. Keep away from the route if you can.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'broer',
    lesson: 'snaevre-loeb',
    part: 4,
    show: ['compass', 'minimap'],
    start: { x: 345, z: 1010, heading: 0 },
    maxKn: 8,
    da: { title: 'Passage af broer', text: 'Kald broen, vent på signalet, og sejl igennem.' },
    en: { title: 'Passing bridges', text: 'Call the bridge, wait for the signal and go through.' },
    steps: [
      {
        cards: [
          {
            da: { title: 'Kan du komme under?', text: [
              'Over Østersund går en klapbro. I søkortet står dens frihøjde: højden fra vandet op til broen.',
              'Kend din båds højde over vandet. På en sejlbåd er det hele masten med antenne og lys på toppen.',
              'Vandstanden ændrer sig, så regn med lidt ekstra plads.',
            ] },
            en: { title: 'Can you get under it?', text: [
              'An opening bridge crosses Østersund. The chart gives its clearance: the height from the water up to the bridge.',
              'Know the height of your boat above the water. On a sailing boat that is the whole mast, with the aerial and light on top.',
              'The water level changes, so allow some extra room.',
            ] },
          },
          {
            answer: 1,
            da: { title: 'Østersundsbroen', text: ['Broens frihøjde er 3 m. Din båd er 3,5 m høj. Hvad gør du?'],
              options: ['Sejler langsomt under broen', 'Beder om at få broen åbnet'],
              why: ['Nej. Båden er en halv meter for høj. Prøv igen.', 'Rigtigt. Kan du komme under, eventuelt med masten nede, kan du ikke kræve, at broen åbner.'] },
            en: { title: 'Østersundsbroen', text: ['The bridge has a clearance of 3 m. Your boat is 3.5 m high. What do you do?'],
              options: ['Go slowly under the bridge', 'Ask for the bridge to be opened'],
              why: ['No. The boat is half a metre too high. Try again.', 'Correct. If you can get under, perhaps with the mast lowered, you cannot demand that the bridge opens.'] },
          },
        ],
      },
      {
        at: { x: 345, z: 800, r: 26 },
        look: false,
        keep: { starboard: 'oestersund' },
        da: { goal: 'Sejl mod broen i løbets styrbord side' },
        en: { goal: 'Sail towards the bridge on the starboard side of the channel' },
        cards: [
          {
            da: { title: 'Kald broen', text: [
              'Om dagen hejser du flag N, eller nationalflaget, på halv højde og giver én lang og én kort tone. Om natten viser du et hvidt lys forude i stedet for flaget.',
              'Gør det i god tid, mindst 0,5 sømil før broen. Her på det lille kort er du tættere på.',
              'Mange broer kaldes i dag på VHF eller telefon, og nogle åbner kun på faste tider. Slå broen op, før du sejler.',
            ] },
            en: { title: 'Calling the bridge', text: [
              'By day you hoist flag N, or the national flag, at half height and give one prolonged and one short blast. At night you show a white light forward instead of the flag.',
              'Do it in good time, at least 0.5 nautical miles before the bridge. On this small map you are closer.',
              'Many bridges are now called by VHF or telephone, and some open only at fixed times. Look the bridge up before you sail.',
            ] },
          },
          {
            drawings: ['lamps:red', 'lamps:red,red', 'lamps:red,red,red'],
            da: { title: 'Broens lys', captions: ['Forbudt', 'Fra nord eller øst', 'Fra syd eller vest'], text: [
              'Ét rødt lys: gennemsejling er forbudt.',
              'To eller tre røde lys, der blinker: broen er ved at åbne. Vent.',
              'To eller tre faste røde lys: nu må du sejle. To gælder skibe fra nord eller øst, og tre gælder skibe fra syd eller vest.',
            ] },
            en: { title: 'The lights on the bridge', captions: ['Prohibited', 'From north or east', 'From south or west'], text: [
              'One red light: passage is prohibited.',
              'Two or three flashing red lights: the bridge is about to open. Wait.',
              'Two or three fixed red lights: now you may go. Two are for ships from the north or east, and three for ships from the south or west.',
            ] },
          },
          {
            answer: 2,
            da: { title: 'Dit signal', text: ['Du kommer fra syd. Hvornår må du sejle igennem?'],
              options: ['Når to faste røde lys er tændt', 'Når tre røde lys blinker', 'Når tre faste røde lys er tændt'],
              why: ['Nej. To lys gælder dem, der kommer fra nord eller øst. Prøv igen.', 'Nej. Når de blinker, er broen kun ved at åbne. Prøv igen.', 'Rigtigt. Tre faste røde lys gælder skibe fra syd eller vest.'] },
            en: { title: 'Your signal', text: ['You are coming from the south. When may you go through?'],
              options: ['When two fixed red lights are on', 'When three red lights are flashing', 'When three fixed red lights are on'],
              why: ['No. Two lights are for those coming from the north or east. Try again.', 'No. While they flash the bridge is only about to open. Try again.', 'Correct. Three fixed red lights are for ships from the south or west.'] },
          },
          {
            blow: 'ls',
            callBridge: 'oestersundsbroen',
            da: { title: 'Bed om at få broen åbnet', text: ['Giv signalet med hornet. Hold derefter god afstand til broen, og vent.'],
              right: 'Rigtigt. Én lang og én kort. Var svaret én lang tone, kunne broen ikke åbnes.' },
            en: { title: 'Ask for the bridge to open', text: ['Give the signal with the horn. Then keep well away from the bridge and wait.'],
              right: 'Correct. One prolonged and one short. If the answer were one prolonged blast, the bridge could not open.' },
          },
        ],
      },
      {
        until: { bridge: 'oestersundsbroen' },
        da: { goal: 'Vent på tre faste røde lys, og sejl så gennem broen' },
        en: { goal: 'Wait for three fixed red lights, then go through the bridge' },
        cards: [
          {
            answer: 0,
            da: { title: 'Gennem åbningen', text: ['Åbningen er mærket for indgående. Hvad ser du på hver side, når du kommer fra havet?'],
              options: ['Rød firkant om bagbord og grøn trekant om styrbord', 'Grøn trekant om bagbord og rød firkant om styrbord'],
              why: ['Rigtigt. Det er samme farver og former som på bøjerne. Om natten er der et rødt og et grønt lys.', 'Nej. Tænk på bøjerne i en rende. Prøv igen.'] },
            en: { title: 'Through the opening', text: ['The opening is marked for ships coming in. What do you see on each side when you come from the sea?'],
              options: ['A red square to port and a green triangle to starboard', 'A green triangle to port and a red square to starboard'],
              why: ['Correct. The same colours and shapes as on the buoys. At night there is a red light and a green light.', 'No. Think of the buoys in a channel. Try again.'] },
          },
          {
            da: { title: 'Det har du lært', text: [
              'I et snævert løb holder du til styrbord og giver plads til skibe, der kun kan sejle der.',
              'En trafikrute følger du i pilenes retning, eller du krydser den vinkelret.',
              'Ved en bro kender du din højde, kalder i god tid og venter på to eller tre faste røde lys. Inden for 250 m følger du brovagtens anvisninger.',
            ] },
            en: { title: 'What you have learned', text: [
              'In a narrow channel you keep to starboard and make room for ships that can only sail there.',
              'You follow a traffic lane the way the arrows point, or cross it at right angles.',
              'At a bridge you know your height, call in good time and wait for two or three fixed red lights. Within 250 m you follow the instructions of the bridge guard.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'fart-tid-distance',
    lesson: 'bestik',
    part: 1,
    show: ['compass', 'minimap'],
    help: ['ftd', 'calc'],
    start: { x: -720, z: -250, heading: 90 },
    maxKn: 12,
    da: { title: 'Fart, tid og distance', text: 'Regn med knob, minutter og sømil.' },
    en: { title: 'Speed, time and distance', text: 'Work with knots, minutes and nautical miles.' },
    steps: [
      {
        cards: [
          {
            drawings: ['ftd'],
            da: { title: 'Tre tal hænger sammen', text: [
              'Én knob er én sømil i timen. Kender du to af tallene, kan du regne det tredje ud.',
              'Hold en finger over det, du søger. Distance er fart gange tid. Fart er distance delt med tid. Tid er distance delt med fart.',
              'Tiden er i timer. Har du minutter, så del med 60.',
            ] },
            en: { title: 'Three numbers belong together', text: [
              'One knot is one nautical mile per hour. If you know two of the numbers, you can work out the third.',
              'Put a finger over the one you want. Distance is speed times time. Speed is distance divided by time. Time is distance divided by speed.',
              'The time is in hours. If you have minutes, divide by 60.',
            ] },
          },
          {
            ask: { value: 2, tol: 0.05, unit: 'sm' },
            da: { title: 'Hvor langt?', text: ['Du sejler 6 knob i 20 minutter. Hvor langt kommer du?'],
              right: 'Rigtigt. 6 × 20 / 60 = 2 sømil. Ved 6 knob sejler du 1 sømil på 10 minutter.',
              traps: [[120, 'Du har glemt at dele med 60. Tiden er i minutter.']] },
            en: { title: 'How far?', text: ['You sail at 6 knots for 20 minutes. How far do you get?'],
              right: 'Correct. 6 × 20 / 60 = 2 nautical miles. At 6 knots you sail 1 nautical mile in 10 minutes.',
              traps: [[120, 'You forgot to divide by 60. The time is in minutes.']] },
          },
          {
            ask: { value: 2.2, tol: 0.001, unit: 't', decimals: 1 },
            da: { title: 'Timer og minutter', text: ['En tur varer 2 timer og 12 minutter. Hvor mange timer er det som decimaltal?'],
              right: 'Rigtigt. 12 / 60 = 0,2, så det er 2,2 timer.',
              traps: [[2.12, 'Minutterne skal deles med 60: 12 minutter er ikke 0,12 time.']] },
            en: { title: 'Hours and minutes', text: ['A trip takes 2 hours and 12 minutes. How many hours is that as a decimal number?'],
              right: 'Correct. 12 / 60 = 0.2, so it is 2.2 hours.',
              traps: [[2.12, 'The minutes must be divided by 60: 12 minutes is not 0.12 hours.']] },
          },
          {
            work: ['ftd', 'calc'],
            answer: 2,
            da: { title: 'Hvornår er du fremme?', text: ['Klokken er 16.20. Du har 10 sømil igen og sejler 5 knob. Hvornår er du fremme?'],
              options: ['16.50', '17.20', '18.20'],
              why: ['Nej. 10 delt med 5 er 2 timer. Prøv igen.', 'Nej. Tiden er distance delt med fart. Prøv igen.', 'Rigtigt. 10 / 5 = 2 timer.'] },
            en: { title: 'When do you arrive?', text: ['It is 16.20. You have 10 nautical miles to go and make 5 knots. When do you arrive?'],
              options: ['16.50', '17.20', '18.20'],
              why: ['No. 10 divided by 5 is 2 hours. Try again.', 'No. Time is distance divided by speed. Try again.', 'Correct. 10 / 5 = 2 hours.'] },
          },
          {
            da: { title: 'Mål din egen fart', text: [
              'Loggen måler, hvor langt du sejler gennem vandet. Uret starter, når du får fart på.',
              'Sejl mod øst med jævn fart, til loggen har talt 0,20 sømil. Du vælger selv farten.',
            ] },
            en: { title: 'Measure your own speed', text: [
              'The log measures how far you sail through the water. The clock starts when you get up speed.',
              'Sail east at a steady speed until the log has counted 0.20 nautical miles. You choose the speed.',
            ] },
          },
        ],
      },
      {
        until: { run: 0.2 },
        da: { goal: 'Sejl 0,20 sømil mod øst med jævn fart' },
        en: { goal: 'Sail 0.20 nautical miles to the east at a steady speed' },
        cards: [
          {
            ask: { run: true, tol: 0.35, unit: 'kn', decimals: 1 },
            da: { title: 'Hvad var farten?', text: ['Du sejlede 0,20 sømil på {runMin} minutter. Hvor mange knob er det? Brug én decimal.'],
              right: 'Rigtigt. 0,20 × 60 / {runMin}. Sammenlign med speedometeret.' },
            en: { title: 'What was the speed?', text: ['You sailed 0.20 nautical miles in {runMin} minutes. How many knots is that? Use one decimal.'],
              right: 'Correct. 0.20 × 60 / {runMin}. Compare it with the speedometer.' },
          },
          {
            ask: { value: 40, tol: 0.5, unit: 'min' },
            da: { title: 'Hvor lang tid?', text: ['Der er 8 sømil til havnen, og du sejler 12 knob. Hvor mange minutter tager det?'],
              right: 'Rigtigt. 8 × 60 / 12 = 40 minutter.',
              traps: [[90, 'Du har byttet om. Tiden er distance delt med fart.'], [0.7, 'Det er timer. Gang med 60 for at få minutter.']] },
            en: { title: 'How long?', text: ['It is 8 nautical miles to the harbour, and you make 12 knots. How many minutes does it take?'],
              right: 'Correct. 8 × 60 / 12 = 40 minutes.',
              traps: [[90, 'You swapped them. Time is distance divided by speed.'], [0.7, 'That is hours. Multiply by 60 to get minutes.']] },
          },
        ],
      },
    ],
  },
  {
    id: 'gisset-sted',
    lesson: 'bestik',
    part: 2,
    show: ['compass', 'minimap', 'chartTools', 'legs'],
    help: ['ftd', 'calc', 'dev', 'signs'],
    start: { x: -300, z: -250, heading: 90 },
    maxKn: 12,
    da: { title: 'Gisset sted', text: 'Find dit sted med kompas, ur og fart.' },
    en: { title: 'DR position', text: 'Find your position with compass, clock and speed.' },
    steps: [
      {
        cards: [
          {
            blind: true,
            drawings: ['leg:one'],
            da: { title: 'Bestiksejlads', text: [
              'Uden GPS og uden noget at pejle kan du stadig regne ud, hvor du er.',
              'Begynd ved et sted, du kender. Tegn beh.K.rv i søkortet, og sæt den distance af, du har sejlet.',
              'Der, hvor du ender, er dit gissede sted. Det tegnes som en trekant med klokkeslæt og log.',
            ] },
            en: { title: 'Dead reckoning', text: [
              'Without GPS and with nothing to take bearings of, you can still work out where you are.',
              'Begin at a place you know. Draw beh.K.rv on the chart and set off the distance you have sailed.',
              'Where you end is your DR position (gisset sted). It is drawn as a triangle with the time and the log.',
            ] },
          },
          {
            schema: { start: 90, mv: 4, ask: true },
            da: { title: 'Kursen', text: [
              'Du skal sejle beh.K.rv 090°. Der er hverken strøm eller vind, så st.K.rv er også 090°.',
              'Regn st.K.dv ud. Misvisningen er 4° Ø.',
            ] },
            en: { title: 'The course', text: [
              'You are to sail beh.K.rv 090°. There is no current or wind, so st.K.rv is 090° too.',
              'Work out st.K.dv. The variation is 4° E.',
            ] },
          },
          {
            da: { title: 'Af sted', text: [
              'Kom på kurs med fuld fart, 12 knob. Så sættes dit kendte sted i søkortet, og uret går i gang.',
              'Hold kursen nøje i 1½ minut. Båden vises ikke i søkortet imens.',
            ] },
            en: { title: 'Off you go', text: [
              'Get on course at full speed, 12 knots. Then your known position is marked on the chart and the clock starts.',
              'Hold the course carefully for 1½ minutes. The boat is not shown on the chart meanwhile.',
            ] },
          },
        ],
      },
      {
        until: { leg: { min: 1.5, mark: true } },
        look: false,
        da: { goal: 'Hold {dv}° på kompasset med fuld fart' },
        en: { goal: 'Hold {dv}° on the compass at full speed' },
        cards: [
          {
            ask: { value: 0.3, tol: 0.006, unit: 'sm', decimals: 2 },
            da: { title: 'Hvor langt er du kommet?', text: ['Båden er stoppet. Du har sejlet 12 knob i 1,5 minut. Hvor mange sømil er det?'],
              right: 'Rigtigt. 12 × 1,5 / 60 = 0,30 sømil. Loggen viser {log}.',
              traps: [[18, 'Du har glemt at dele med 60.'], [8, 'Distancen er fart gange tid, ikke fart delt med tid.']] },
            en: { title: 'How far have you come?', text: ['The boat has stopped. You have sailed at 12 knots for 1.5 minutes. How many nautical miles is that?'],
              right: 'Correct. 12 × 1.5 / 60 = 0.30 nautical miles. The log shows {log}.',
              traps: [[18, 'You forgot to divide by 60.'], [8, 'Distance is speed times time, not speed divided by time.']] },
          },
          {
            da: { title: 'Sæt det i søkortet', text: [
              'Åbn søkortet, og tryk på Afsæt bestik. Skriv beh.K.rv og distancen.',
              'Husk, at søkortet bruger den retvisende kurs, ikke kompaskursen.',
            ] },
            en: { title: 'Put it on the chart', text: [
              'Open the chart and press Plot DR leg. Type beh.K.rv and the distance.',
              'Remember that the chart uses the true course, not the compass course.',
            ] },
          },
        ],
      },
      {
        until: { dr: [{ course: 90, nm: 0.3 }] },
        look: false,
        da: { goal: 'Afsæt dit gissede sted i søkortet' },
        en: { goal: 'Plot your DR position on the chart' },
        cards: [
          {
            blind: false,
            da: { title: 'Så tæt kom du', text: [
              'Dit gissede sted ligger {off} m fra båden. Nu vises båden igen, så se efter i søkortet.',
              'Forskellen kommer af, hvor nøje du styrede og holdt farten. Uden et kendt sted undervejs vokser den, jo længere du sejler.',
            ] },
            en: { title: 'How close you came', text: [
              'Your DR position is {off} m from the boat. The boat is shown again now, so have a look at the chart.',
              'The difference comes from how carefully you steered and held the speed. Without a known position on the way it grows the further you sail.',
            ] },
          },
          {
            answer: 1,
            da: { title: 'Gisset eller observeret?', text: ['Du pejler to fyr, og linjerne krydser et andet sted end din trekant. Hvad gør du?'],
              options: ['Stoler på trekanten, for den er regnet ud', 'Kontrollerer pejlingerne, og sejler så videre fra det observerede sted', 'Vælger et sted midt imellem'],
              why: ['Nej. Bestikket kan være forkert på grund af strøm, vind og styring. Prøv igen.', 'Rigtigt. Passer pejlingerne, så begynder et nyt bestik fra det observerede sted.', 'Nej. Så ved du ikke, hvad der er rigtigt. Prøv igen.'] },
            en: { title: 'DR or observed?', text: ['You take bearings of two lighthouses, and the lines cross at another place than your triangle. What do you do?'],
              options: ['Trust the triangle, as it has been worked out', 'Check the bearings, then sail on from the observed position', 'Choose a place in between'],
              why: ['No. The reckoning can be wrong because of current, wind and steering. Try again.', 'Correct. If the bearings are right, a new reckoning begins at the observed position.', 'No. Then you do not know what is right. Try again.'] },
          },
        ],
      },
    ],
  },
  {
    id: 'bestik-stroem',
    lesson: 'bestik',
    part: 3,
    show: ['compass', 'minimap', 'chartTools', 'legs'],
    help: ['ftd', 'calc', 'dev', 'signs'],
    start: { x: 330, z: -250, heading: 270 },
    maxKn: 12,
    da: { title: 'Bestik med strøm', text: 'Sejlet og beholden fart er ikke det samme.' },
    en: { title: 'Dead reckoning with a current', text: 'Speed through the water and over the ground are not the same.' },
    steps: [
      {
        cards: [
          {
            blind: true,
            drawings: ['leg:current'],
            da: { title: 'Loggen kender ikke strømmen', text: [
              'Loggen måler gennem vandet: sejlet fart og sejlet distance. Søkortet ligger stille: der gælder beholden fart og beholden distance.',
              'Med strømmen lige imod trækker du strømmen fra. Med strømmen lige agterfra lægger du den til.',
            ] },
            en: { title: 'The log does not know the current', text: [
              'The log measures through the water. The chart stays still: there the speed and distance over the ground (beholden fart and distance) apply.',
              'With the current straight against you, subtract it. With the current straight from astern, add it.',
            ] },
          },
          {
            ask: { value: 10, tol: 0.05, unit: 'kn' },
            da: { title: 'Beholden fart', text: ['Du sejler mod vest med 12 knob på loggen. Strømmen løber mod øst med 2 knob, altså lige imod dig. Hvad er din beholdne fart?'],
              right: 'Rigtigt. 12 − 2 = 10 knob.',
              traps: [[14, 'Det er medstrøm. Her har du strømmen imod.'], [12, 'Det er den sejlede fart. Hvad gør strømmen ved den?']] },
            en: { title: 'Speed over the ground', text: ['You sail west at 12 knots by the log. The current runs east at 2 knots, straight against you. What is your speed over the ground?'],
              right: 'Correct. 12 − 2 = 10 knots.',
              traps: [[14, 'That is with the current astern. Here it is against you.'], [12, 'That is the speed through the water. What does the current do to it?']] },
          },
          {
            schema: { start: 270, mv: 4, ask: true },
            drift: { current: [90, 2] },
            da: { title: 'Kursen', text: [
              'Beh.K.rv er 270°. Strømmen kommer lige forfra, så den flytter dig ikke til siden, og st.K.rv er også 270°.',
              'Regn st.K.dv ud. Sejl så i 1½ minut med fuld fart, ligesom før.',
            ] },
            en: { title: 'The course', text: [
              'Beh.K.rv is 270°. The current comes from right ahead, so it does not move you sideways, and st.K.rv is 270° too.',
              'Work out st.K.dv. Then sail for 1½ minutes at full speed, as before.',
            ] },
          },
        ],
      },
      {
        until: { leg: { min: 1.5, mark: true } },
        look: false,
        da: { goal: 'Hold {dv}° på kompasset med fuld fart' },
        en: { goal: 'Hold {dv}° on the compass at full speed' },
        cards: [
          {
            drift: {},
            ask: { value: 0.25, tol: 0.006, unit: 'sm', decimals: 2 },
            da: { title: 'Beholden distance', text: ['Båden er stoppet efter 1,5 minut, og loggen viser {log} sømil. Hvad er din beholdne distance?'],
              right: 'Rigtigt. Beholden fart er 10 knob: 10 × 1,5 / 60 = 0,25 sømil.',
              traps: [[0.3, 'Det er den sejlede distance. Brug den beholdne fart, 10 knob.'], [0.35, 'Du har lagt strømmen til. Den var imod dig.'], [15, 'Du har glemt at dele med 60.']] },
            en: { title: 'Distance over the ground', text: ['The boat has stopped after 1.5 minutes, and the log shows {log} nautical miles. What is your distance over the ground?'],
              right: 'Correct. The speed over the ground is 10 knots: 10 × 1.5 / 60 = 0.25 nautical miles.',
              traps: [[0.3, 'That is the distance through the water. Use the speed over the ground, 10 knots.'], [0.35, 'You have added the current. It was against you.'], [15, 'You forgot to divide by 60.']] },
          },
        ],
      },
      {
        until: { dr: [{ course: 270, nm: 0.25, log: 0.3 }] },
        look: false,
        da: { goal: 'Afsæt dit gissede sted i søkortet' },
        en: { goal: 'Plot your DR position on the chart' },
        cards: [
          {
            blind: false,
            da: { title: 'Strømmen er regnet med', text: [
              'Dit gissede sted ligger {off} m fra båden. Havde du brugt loggens tal, var du kommet omkring 90 m længere væk.',
              'Det var kun 1½ minut. På en time giver 2 knobs strøm en fejl på 2 sømil.',
            ] },
            en: { title: 'The current is included', text: [
              'Your DR position is {off} m from the boat. With the number from the log you would have been about 90 m further out.',
              'That was only 1½ minutes. In an hour a current of 2 knots gives an error of 2 nautical miles.',
            ] },
          },
          {
            ask: { value: 30, tol: 0.5, unit: 'min' },
            da: { title: 'Hjem med strømmen', text: ['Du har 6 sømil hjem. Du sejler 10 knob på loggen, og nu har du 2 knob strøm lige agterfra. Hvor mange minutter tager det?'],
              right: 'Rigtigt. Beholden fart er 12 knob: 6 × 60 / 12 = 30 minutter.',
              traps: [[36, 'Det er uden strøm. Beholden fart er 10 + 2 knob.'], [45, 'Du har trukket strømmen fra. Den kommer agterfra.'], [0.5, 'Det er timer. Gang med 60.']] },
            en: { title: 'Home with the current', text: ['You have 6 nautical miles to get home. You make 10 knots by the log, and now a current of 2 knots comes from right astern. How many minutes does it take?'],
              right: 'Correct. The speed over the ground is 12 knots: 6 × 60 / 12 = 30 minutes.',
              traps: [[36, 'That is without the current. The speed over the ground is 10 + 2 knots.'], [45, 'You have subtracted the current. It comes from astern.'], [0.5, 'That is hours. Multiply by 60.']] },
          },
          {
            da: { title: 'Strøm fra siden', text: [
              'Kommer strømmen skråt eller fra siden, flytter den dig ud af kursen. Det retter du for i kursretteskemaet.',
              'Beh.K.rv og beholden distance er altid det, du tegner i søkortet.',
            ] },
            en: { title: 'Current from the side', text: [
              'If the current comes at an angle or from the side, it moves you off your course. You correct for that in the course correction table.',
              'Beh.K.rv and the distance over the ground are always what you draw on the chart.',
            ] },
          },
        ],
      },
    ],
  },
  {
    id: 'bestik-taage',
    lesson: 'bestik',
    part: 4,
    show: ['compass', 'minimap', 'chartTools', 'legs'],
    help: ['ftd', 'calc', 'dev', 'signs'],
    start: { x: -200, z: -420, heading: 100 },
    maxKn: 12,
    da: { title: 'Bestik i tåge', text: 'To kurser efter ur og kompas.' },
    en: { title: 'Dead reckoning in fog', text: 'Two courses by clock and compass.' },
    steps: [
      {
        cards: [
          {
            blind: true,
            fog: 'thick',
            drawings: ['leg:two'],
            da: { title: 'Planen', text: [
              'Tågen er kommet. Du kender dit sted nu, men om lidt kan du ikke se noget at pejle.',
              'Din plan er først beh.K.rv 110° i 0,40 sømil og så beh.K.rv 010° i 0,20 sømil. Der er ingen strøm eller vind.',
              'I den rigtige verden sejler du langsommere i tåge og giver tågesignal. Her holder vi 12 knob, så turen ikke bliver for lang.',
            ] },
            en: { title: 'The plan', text: [
              'The fog has come. You know your position now, but soon there is nothing to take bearings of.',
              'Your plan is first beh.K.rv 110° for 0.40 nautical miles, then beh.K.rv 010° for 0.20 nautical miles. There is no current or wind.',
              'In real life you go more slowly in fog and give your fog signal. Here we keep 12 knots so the trip is not too long.',
            ] },
          },
          {
            ask: { value: 2, tol: 0.02, unit: 'min' },
            da: { title: 'Hvornår skal du dreje?', text: ['Det første stykke er 0,40 sømil, og farten er 12 knob. Hvor mange minutter skal du holde kursen?'],
              right: 'Rigtigt. 0,40 × 60 / 12 = 2 minutter. Husk tallet.',
              traps: [[30, 'Du har byttet om. Tiden er distance delt med fart.'], [0.03, 'Det er timer. Gang med 60.']] },
            en: { title: 'When must you turn?', text: ['The first leg is 0.40 nautical miles, and the speed is 12 knots. How many minutes must you hold the course?'],
              right: 'Correct. 0.40 × 60 / 12 = 2 minutes. Remember the number.',
              traps: [[30, 'You swapped them. Time is distance divided by speed.'], [0.03, 'That is hours. Multiply by 60.']] },
          },
          {
            schema: { start: 110, mv: 4, ask: true },
            da: { title: 'Den første kurs', text: ['Regn st.K.dv ud for det første stykke. Den næste kurs regner vi ud for dig.'] },
            en: { title: 'The first course', text: ['Work out st.K.dv for the first leg. We work out the next course for you.'] },
          },
          {
            da: { title: 'Hold øje med uret', text: [
              'Uret går i gang, når du er på kurs med fuld fart. Denne gang siger ingen til: du drejer selv, når de 2 minutter er gået.',
              'Det andet stykke er 0,20 sømil. Det tager 1 minut, og uret begynder forfra, når du drejer.',
            ] },
            en: { title: 'Watch the clock', text: [
              'The clock starts when you are on course at full speed. This time nobody tells you: you turn yourself when the 2 minutes are up.',
              'The second leg is 0.20 nautical miles. It takes 1 minute, and the clock begins again when you turn.',
            ] },
          },
        ],
      },
      {
        until: { leg: { min: 2, mark: true, turn: true } },
        schema: { start: 110, mv: 4 },
        look: false,
        da: { goal: 'Hold {dv}°, til tiden er gået. Drej så til {next}°' },
        en: { goal: 'Hold {dv}° until the time is up. Then turn to {next}°' },
      },
      {
        until: { leg: { min: 1, now: true } },
        schema: { start: 10, mv: 4 },
        look: false,
        da: { goal: 'Hold {dv}° i 1 minut' },
        en: { goal: 'Hold {dv}° for 1 minute' },
        cards: [
          {
            da: { title: 'Hvor er du?', text: [
              'Båden er stoppet, og tågen er stadig tæt.',
              'Afsæt begge stykker i søkortet, det ene efter det andet: 110° i 0,40 sømil og 010° i 0,20 sømil.',
            ] },
            en: { title: 'Where are you?', text: [
              'The boat has stopped, and the fog is still thick.',
              'Plot both legs on the chart, one after the other: 110° for 0.40 nautical miles and 010° for 0.20 nautical miles.',
            ] },
          },
        ],
      },
      {
        until: { dr: [{ course: 110, nm: 0.4 }, { course: 10, nm: 0.2 }] },
        look: false,
        da: { goal: 'Afsæt begge stykker i søkortet' },
        en: { goal: 'Plot both legs on the chart' },
        cards: [
          {
            blind: false,
            fog: 'none',
            da: { title: 'Tågen letter', text: [
              'Dit gissede sted ligger {off} m fra båden. Svinget tager lidt tid, og det er ikke med i regnestykket.',
              'Nu kan du se land igen. Tag en krydspejling, så snart du kan, og begynd et nyt bestik derfra.',
            ] },
            en: { title: 'The fog lifts', text: [
              'Your DR position is {off} m from the boat. The turn takes a little time, and that is not in the sum.',
              'You can see land again now. Take cross bearings as soon as you can, and begin a new reckoning from there.',
            ] },
          },
          {
            answer: 0,
            da: { title: 'Hvad gør bestikket usikkert?', text: ['Du har sejlet to timer på bestik. Hvordan er dit gissede sted nu?'],
              options: ['Mere usikkert end efter en halv time', 'Lige så sikkert som i starten', 'Mere sikkert, for fejlene går altid op med hinanden'],
              why: ['Rigtigt. Styring, strøm, afdrift, deviation og log kan alle være lidt forkerte, og fejlen vokser med tiden.', 'Nej. Små fejl bliver ved med at lægge sig til. Prøv igen.', 'Nej. Det kan du ikke regne med. Prøv igen.'] },
            en: { title: 'What makes it uncertain?', text: ['You have sailed for two hours by dead reckoning. How good is your DR position now?'],
              options: ['Less certain than after half an hour', 'Just as certain as at the start', 'More certain, as the errors always cancel out'],
              why: ['Correct. Steering, current, leeway, deviation and log can all be a little wrong, and the error grows with time.', 'No. Small errors keep adding up. Try again.', 'No. You cannot count on that. Try again.'] },
          },
          {
            da: { title: 'Det har du lært', text: [
              'Distance er fart gange tid. Har du minutter, så del med 60.',
              'Et gisset sted er beh.K.rv og beholden distance fra et sted, du kender. Loggen viser kun den sejlede distance.',
              'Skriv tid, log, kurs og sted i logbogen, også når du har GPS. Så kan du kontrollere den, og du kan sejle videre, hvis den går i sort.',
            ] },
            en: { title: 'What you have learned', text: [
              'Distance is speed times time. If you have minutes, divide by 60.',
              'A DR position is beh.K.rv and the distance over the ground from a place you know. The log only shows the distance through the water.',
              'Write time, log, course and position in the logbook, even when you have GPS. Then you can check it, and carry on if it goes dark.',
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

/** The first part of the lesson after this part's lesson, or null. */
export function nextLesson(l) {
  const ids = Object.keys(LESSON_TITLES);
  return LESSONS.find((n) => n.lesson === ids[ids.indexOf(l.lesson) + 1]) || null;
}

export function findLesson(id) {
  return LESSONS.find((l) => l.id === id) || null;
}
