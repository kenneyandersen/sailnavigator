// The maps for free sailing (Sejl frit), in the order of the menu. The two lesson maps can be sailed freely too; their
// files are loaded only when they are asked for. ?map=<id> in the address picks one (none: the main map).
// Each has its name and a line of help in js/i18n.js (map.<id>, map.<id>Help), and its places are the viewpoints of its features.

import { WORLD } from './config.js';
import { WORLD_FEATURES } from './world-data.js';

export const MAPS = {
  main: async () => ({ world: WORLD, features: WORLD_FEATURES }),
  coast: async () => { const m = await import('./lesson-coast.js'); return { world: m.COAST_WORLD, features: m.COAST_FEATURES }; },
  training: async () => { const m = await import('./lesson-world.js'); return { world: m.LESSON_WORLD, features: m.LESSON_FEATURES }; },
};
