// Small coloured pictures for the lessons and their parts in the main menu (js/mainmenu.js), drawn as SVG.
// The keys are the ids in js/lessons.js: first the lessons, then the parts. 24 × 24.

const R = '#ef5058';
const G = '#3ecf78';
const Y = '#f7c948';
const W = '#ffffff';
const K = '#0b1118';
const box = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const shape = (d, c, extra = '') => `<path d="${d}" fill="${c}" ${extra}/>`;
const dot = (x, y, r, c, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${extra}/>`;
const line = (d, c = W, w = 1.7) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const glow = (x, y, c, r = 2.6) => dot(x, y, r * 1.9, c, 'opacity=".3"') + dot(x, y, r, c);
const rim = `stroke="${W}" stroke-width="1.1" stroke-linejoin="round"`; // round black shapes, so they show on the dark menu
const sea = line('M2 21c1.7-1.3 3.3 1.3 5 0s3.300 1.300 5 0 3.300 1.300 5 0 3.300 1.300 5 0', '#6fb7dc', 1.5);
const can = (x) => box(x, 9, 7, 10, R) + line(`M${x + 3.5} 9V6`, R) + box(x + 1.5, 2.5, 4, 3.5, R);
const cone = (x) => shape(`M${x} 19L${x + 4} 8.500L${x + 8} 19z`, G) + shape(`M${x + 1.500} 6.500L${x + 4} 2L${x + 6.500} 6.500z`, G);

const ICONS = {
  intro: line('M12 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M12 2.500v19M2.500 12h19M5.300 5.300l13.400 13.400M18.700 5.300L5.300 18.700', W, 1.5) + dot(12, 12, 2.2, Y),
  afmaerkning: can(2.500) + cone(13) + sea,
  fyr: shape('M9.500 9h5l1.500 12H8z', W) + box(8.900, 13, 6.400, 3, R) + box(9.500, 5, 5, 3.500, Y) + line('M7 6.500L2.500 5M7 8l-4.500 2M17 6.500L21.500 5M17 8l4.500 2', Y, 1.5),
  skibe: shape('M2.500 15h19l-3 5.500H5.500z', '#8fc7e8') + box(7, 11, 7, 4, W) + line('M16 15V5', W, 1.4) + glow(16, 5, W, 1.7) + glow(9, 9, R, 1.7),
  'kompas-nord': line('M12 21.5V3M9.500 5.500L12 2.500l2.500 3', W, 1.7) + line('M12 21.5L18.500 4.500M15.500 6.200l3.200-2.200 1 3.700', R, 1.7) + line('M12 9.500q2 0 3.500 1', Y, 1.5),
  vigeregler: shape('M7 21.500c-2.500-4-2.500-9 0-13 2.500 4 2.500 9 0 13z', W) + shape('M21.500 6.500c-4 2.500-7.500 2.500-11 0 3.500-2.500 7-2.500 11 0z', '#ff9d4d') + line('M7 6V3', W, 1.5) + line('M12 19.500c4 0 6-2 6-6M15.500 15.500l2.500-2.500 2.500 2.500', G, 1.7),
  lydsignaler: shape('M3 9.500h4L13 5v14l-6-4.500H3z', W) + line('M16 9c1.600 2 1.600 4 0 6M18.800 6.500c3 3.500 3 7.500 0 11', Y, 1.8),

  noedsignaler: line('M6 21C7 15 9 11 13 8', W, 1.5) + glow(15, 6.500, R, 3.2) + line('M15 1.300v1M20.500 6.500h1M19 2.500l.7-.7M19 10.500l.7.7', R, 1.5) + sea,
  'roede-signaler': line('M5 20L8.500 12.500', W, 2) + glow(10, 9, R, 3) + shape('M14 20c-1-3 1-4 1-6 0-2 2-3 4-2 2 0 3 2 2 4 1 2-1 4-3 4z', '#ff8a3c'),
  'ses-og-hoeres': box(4, 2.500, 4, 4, '#3f78e0') + box(8, 2.500, 4, 4, W) + box(4, 6.500, 4, 4, W) + box(8, 6.500, 4, 4, '#3f78e0') + line('M3.200 2v19', W, 1.4) + box(4, 12.500, 8, 1.800, '#3f78e0') + box(4, 14.300, 8, 1.600, W) + box(4, 15.900, 8, 1.800, R) + line('M16 8c2 2.500 2 5.500 0 8M19 5.500c3.300 4 3.300 9 0 13', Y, 1.8),
  'kald-hjaelp': box(6, 7, 10, 14.500, '#8fc7e8') + box(8, 9.500, 6, 4, K) + dot(11, 17.500, 2.1, R) + line('M8 7V2', W, 1.8) + line('M18.500 4c1.500 1.500 1.500 4 0 5.500M21 2c2.500 2.700 2.500 7 0 9.700', Y, 1.5),
  'noed-eller-ej': glow(6.500, 8, R, 2.6) + glow(17.500, 8, G, 2.6) + line('M10.300 15.500c0-2.500 3.700-2.500 3.700 0 0 1.700-1.900 1.700-1.900 3.500', W, 1.8) + dot(12.100, 21.500, 1.1, W),
  'raket-i-natten': shape('M14.500 2.500a8 8 0 1 0 7 11 7 7 0 0 1-7-11z', '#f4e7b0', 'opacity=".35"') + line('M5 19C6 14 8 11 11 9', W, 1.5) + glow(13, 7.500, R, 3) + sea,

  brand: shape('M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2.500-6.500C10 9 10.500 9.500 11 10.500 12.500 8 12.500 5 12 2z', '#ff7a2e') + shape('M12 12c.6 2 2.800 2.600 2.800 5a2.800 2.800 0 0 1-5.600 0c0-2 2-2.600 2.800-5z', Y),
  brandtrekanten: line('M12 3L2.500 20', R, 2.4) + line('M12 3l9.500 17', '#6fb7dc', 2.4) + line('M2.500 20h19', Y, 2.4) + shape('M12 9c.5 2 3 3 3 5.700a3 3 0 0 1-6 0c0-2 2.400-3 3-5.700z', '#ff7a2e'),
  'hvilken-slukker': shape('M8 8.500h7v13H8z', R) + box(9.500, 5, 4, 3.500, W) + line('M11.500 5V3h5M8 6.500C4 7 4 11 4.500 14', W, 1.5) + box(9.500, 12, 4, 4, W),
  'brand-om-bord': shape('M3 15.500h18l-3 5H6z', W) + shape('M11 4c.8 3 4.500 4.500 4.500 8a4 4 0 0 1-8 1c0-3 2.700-4.500 3.500-9z', '#ff7a2e') + shape('M11.300 10c.4 1.300 1.700 1.700 1.700 3a1.700 1.700 0 0 1-3.400 0c0-1.300 1.300-1.700 1.700-3z', Y),

  kursretteskema: box(4, 2.500, 16, 4, W) + box(7, 8, 13, 3, Y) + box(4, 12.500, 16, 4, W) + box(7, 18, 13, 3, Y) + line('M1.800 4v14M0.800 16l1 2.500 1-2.500', '#8fc7e8', 1.300),
  'soekort-kompas': box(9, 2.500, 12, 4, W) + box(9, 10, 12, 4, '#8fc7e8') + box(9, 17.500, 12, 4, Y) + line('M4.500 3.500v16M2 17l2.500 3L7 17', G, 1.8),
  'kompas-soekort': box(9, 2.500, 12, 4, Y) + box(9, 10, 12, 4, '#8fc7e8') + box(9, 17.500, 12, 4, W) + line('M4.500 3.500v16M2 17l2.500 3L7 17', G, 1.8),
  'stroem-afdrift': shape('M5 21.500c-2.500-4-2.500-8 0-12 2.500 4 2.500 8 0 12z', W) + line('M5 7V2.500M8 9L13 3.500M9 13l11-4.500', '#8fc7e8', 1.700) + line('M12 18c2-1.500 3 1.500 5 0s3 1.500 5 0', '#6fb7dc', 1.500),
  'hele-skemaet': [0, 1, 2, 3, 4].map((i) => box(3, 1.500 + i * 4.500, 11, 3, i % 2 ? Y : W)).join('') + line('M16 14l2.500 3.500 4-8', G, 2.200),

  'snaevre-loeb': shape('M1.500 2h4.500c2 7-2 13 0 20H1.500zM22.500 2H18c-2 7 2 13 0 20h4.500z', G) + line('M12 21V4M9 7.500l3-4 3 4', W, 1.900),
  'snaevert-loeb': shape('M1.500 2h4.500c2 7-2 13 0 20H1.500zM22.500 2H18c-2 7 2 13 0 20h4.500z', G) + line('M15 21v-9M13 14l2-3 2 3', W, 1.700) + line('M9.500 3v9M7.500 10l2 3 2-3', Y, 1.700),
  'kryds-trafikrute': line('M22 7H3M6 4L3 7l3 3M2 17h19M18 14l3 3-3 3', '#e88fd0', 1.700) + line('M12 22V2.500M9 6l3-4 3 4', W, 1.900),
  'i-trafikruten': line('M2 7h20M2 12h20', '#e88fd0', 1.700) + line('M2 21c6 0 7-4.500 12-4.500h7M18 13.500l3.500 3-3.500 3', W, 1.900),
  broer: line('M1.500 15H7M17 15h5.500M7 12v9M17 12v9', W, 2) + line('M7 14.500L13.500 5', Y, 2.200) + dot(18.500, 3.500, 1.500, R) + dot(18.500, 7.500, 1.500, R),

  bestik: line('M4 19L18 7', '#8fc7e8', 1.900) + line('M4 19m-2.500 0a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0 -5 0', W, 1.700) + line('M18 2.500l4 7h-8z', Y, 1.900),
  'fart-tid-distance': line('M12 3L22 21H2zM7.500 12.500h9M12 12.500V21', Y, 1.800),
  'gisset-sted': line('M4 12h11', '#8fc7e8', 1.900) + line('M4 12m-2.500 0a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0 -5 0', W, 1.700) + line('M18.500 7.500l4 7h-8z', Y, 1.900),
  'bestik-stroem': line('M2 7h19M17 3.500L21 7l-4 3.500', W, 1.800) + line('M22 17c-2-2-3 2-5 0s-3 2-5 0-3 2-5 0M6 13.500L2.500 17 6 20.500', '#6fb7dc', 1.800),
  'bestik-taage': line('M4 6L15 18L19 7', Y, 1.900) + line('M2 11h20M4 15h17M2 19.500h14', '#b8c4cf', 1.700),

  pejling: line('M4 3.500L20 21M20 3.500L4 21', Y, 1.800) + dot(4, 3.500, 2.400, W) + dot(20, 3.500, 2.400, W) + line('M12 12.200m-3.500 0a3.500 3.500 0 1 0 7 0a3.500 3.500 0 1 0 -7 0', R, 1.800),
  stedlinjer: line('M6 3L17.500 21', Y, 1.800) + dot(6, 3.500, 2.500, W) + dot(9.500, 9, 2.500, R) + dot(16.300, 19, 2.200, '#8fc7e8'),
  'pejling-fyr': line('M12 13m-8 0a8 8 0 1 0 16 0a8 8 0 1 0 -16 0', W, 1.600) + line('M12 21V1.500', R, 1.700) + line('M7 13h-3M20 13h-3', W, 1.500),
  krydspejling: line('M4 3.500L20 21M20 3.500L4 21', Y, 1.800) + line('M12 12.200m-3.500 0a3.500 3.500 0 1 0 7 0a3.500 3.500 0 1 0 -7 0', R, 1.800),
  kiming: line('M1.500 17q10.500-7 21 0', '#6fb7dc', 2) + line('M12 13V6', W, 2) + glow(12, 5, Y, 2.200),
  'find-dig-selv': line('M12 21.500C7 15 5.500 12.500 5.500 9a6.500 6.500 0 0 1 13 0c0 3.500-1.500 6-6.500 12.500z', R, 1.800) + line('M10 7.500c0-3 4.500-2.500 4 0-.300 1.300-2 1.500-2 3M12 13v.200', W, 1.700),

  'gas-ror': line('M7 3.500v17', '#8fc7e8', 4) + dot(7, 8.500, 3.600, W) + line('M13 17.500h8.500M15.500 15l-2.500 2.500 2.500 2.500M19 15l2.500 2.500L19 20M17.200 11V4M14.700 6.500L17.200 4l2.500 2.500', W, 1.5),
  kompas: line('M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', W, 1.6) + shape('M12 4.500l2.800 7.500H9.200z', R) + shape('M12 19.500l2.800-7.500H9.200z', W),
  kort: line('M3 6.500l5.500-2.500 7 2.500 5.500-2.500v13.500l-5.500 2.500-7-2.500L3 20zM8.500 4v13.500M15.500 6.500V20', W, 1.5) + line('M5.500 14c3-4 8 2 13-5', R, 1.5),
  'roed-groen': can(2.500) + cone(13) + sea,
  skillemaerker: shape('M6 19L12 4l6 15z', G) + shape('M10.200 8.500h3.600l2.200 5.500H8z', R) + sea,
  kardinalmaerker: shape('M12 1l3 4.300H9zM12 5.800l3 4.300H9z', K, rim) + box(9, 11.500, 6, 4, K) + box(9, 15, 6, 4.500, Y) + sea,
  'andre-maerker': line('M8.500 3l7 6.500M15.500 3l-7 6.500', Y, 2.2) + box(8, 11.500, 8, 8, Y) + sea,
  baaker: shape('M12 1.500l4.500 7.500h-9z', '#ff8a4c') + shape('M12 18l4.500-7.500h-9z', '#ff8a4c') + line('M12 18v4', W),

  fyrkarakterer: glow(12, 7, W, 3.4) + line('M2.500 18.500h19', '#5d7186', 1.6) + line('M3.500 18.500h2M9 18.500h2M18 18.500h2', Y, 4),
  'boejer-nat': glow(6.500, 7, R, 2.8) + glow(17.500, 7, G, 2.8) + shape('M4 19l1.200-7h2.600L9 19zM15 19l1.200-7h2.600l1.200 7z', '#8396a8') + sea,
  'kardinaler-nat': line('M12 12m-9.500 0a9.500 9.500 0 1 0 19 0a9.500 9.500 0 1 0 -19 0', '#8396a8', 1.4) + glow(18, 12, W, 1.500) + glow(12, 18, W, 1.500) + glow(6, 12, W, 1.500) + glow(12, 6, W, 1.500),
  'andre-lys': glow(12, 7, Y, 3.4) + shape('M9 19l1.500-7h3l1.500 7z', '#8396a8') + sea,
  vinkelfyr: shape('M12 3L2 16l5.500 4.500z', R) + shape('M12 3L7.500 20.500Q12 22.500 16.500 20.500z', W) + shape('M12 3l10 13-5.500 4.500z', G) + dot(12, 3.500, 2, Y),
  ledefyr: glow(12, 6.500, W, 2.800) + glow(12, 16.500, W, 2.800) + line('M4 21.500h16', '#8396a8', 1.6),

  lanterner: shape('M12 12V1.500A10.500 10.500 0 0 0 2.300 16z', R) + shape('M12 12V1.500A10.500 10.500 0 0 1 21.700 16z', G) + shape('M12 12L2.300 16a10.500 10.500 0 0 0 19.400 0z', W) + shape('M12 5.500c2.500 2.500 3 6 2.300 11.500H9.700C9 11.500 9.500 8 12 5.500z', K),
  'motor-og-sejl': shape('M13 2.500V16h7.500C20 11 17 6 13 2.500z', W) + shape('M3.500 5.500h6.500L6.750 11z', K, rim) + shape('M3 17.500h18.500l-3 4H6z', '#8fc7e8'),
  'fiskeri-og-anker': shape('M6 2.500h12L12 12l6 9.500H6L12 12z', K, rim),
  'begraenset-manoevre': dot(12, 6.500, 4.700, K, rim) + dot(12, 17.500, 4.700, K, rim),
  'slaeb-og-uddybning': shape('M12 1.500l7.500 10.500L12 22.500 4.500 12z', K, rim),

  manoevresignaler: shape('M9 22c-3.500-4-3.500-8 0-12 3.500 4 3.500 8 0 12z', W) + line('M13 13c4-1 5.500-4 5.500-8M15.500 7.500L18.500 4.500l3 3', G, 1.8) + dot(4, 5, 2, Y),
  taagesignaler: box(4, 3, 4, 3.500, Y) + box(10.500, 3, 10, 3.500, Y) + line('M3 11.500h13M8 15h13M3 18.500h11M17.500 18.500H21', '#a9bccb', 2),
  'hvad-hoerer-du': line('M7 9.500a5 5 0 1 1 10 0c0 4-3.500 4.500-4 8a2.800 2.800 0 0 1-5.200 1M10 10a2 2 0 1 1 4 0c0 1.500-1.500 1.800-1.700 3', W, 1.8) + line('M3 6v7M21 6v7', Y, 1.8),

  fare: line('M4 20L20 4', Y, 1.5) + shape('M3 22l1-5.500 4.500 4.500z', W) + shape('M22 2l-5 1.500 3.500 3.500z', '#ff9d4d') + line('M12 6v4M12 13v.3', R, 2.4),
  'motor-mod-motor': shape('M12 23c-3-3-3-6 0-9.500 3 3.500 3 6.500 0 9.500z', W) + shape('M12 1c3 3 3 6 0 9.500-3-3.500-3-6.500 0-9.500z', '#ff9d4d') + line('M17 20c3-2 3-6 1-8M7 4c-3 2-3 6-1 8', G, 1.7),
  rangorden: box(3, 2.500, 18, 4, '#2b6ea0') + box(3, 8, 18, 4, '#2a8577') + box(3, 13.500, 18, 4, '#b8922b') + box(3, 19, 18, 3.500, R),
  'hvem-viger': shape('M9.500 2v14H2.500z', W) + shape('M14.500 2v14h7z', '#ff9d4d') + line('M2.500 18.500h7M14.500 18.500h7', '#8fc7e8', 2.400),

  misvisning: line('M12 21.5V3M9.500 5.500L12 2.500l2.500 3', W, 1.7) + line('M12 21.5L18.500 4.500M15.500 6.200l3.200-2.200 1 3.700', R, 1.7),
  deviation: line('M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', W, 1.500) + shape('M15.500 5.500L14 13l-4-2z', R) + shape('M8.500 18.500L10 11l4 2z', W) + shape('M17 16h6v6h-6z', Y),
  deviationskontrol: shape('M8 1.500l4 6.500H4z', '#ff8a4c') + shape('M8 15l4-6.500H4z', '#ff8a4c') + line('M8 15v6.500', W) + line('M14 16l2.500 3 5-7', G, 2.2),
};

/** The picture of a lesson or a part as SVG text, or '' if it has none. */
export function lessonIcon(id) {
  return ICONS[id] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[id]}</svg>` : '';
}
