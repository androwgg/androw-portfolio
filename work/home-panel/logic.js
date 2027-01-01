// A house you can switch: lights, air conditioners and plugs by room, scenes, and what the hour costs.
export const ROOMS = { bed: ['أوضة النوم', { light: 12, ac: 1500 }], kids: ['أوضة الأولاد', { light: 12, pc: 200 }], living: ['الصالة', { light: 30, tv: 110, ac: 1800 }], kitchen: ['المطبخ', { light: 18, fridge: 120, heater: 1500 }], bath: ['الحمام', { light: 9 }], roof: ['السطح', { light: 20 }] };
export const DEV = { light: 'نور', ac: 'تكييف', tv: 'تلفزيون', pc: 'كمبيوتر', fridge: 'تلاجة', heater: 'سخان' };
export const SCENE = { home: ['رجعنا البيت', ['living.light', 'living.ac', 'kitchen.light', 'kitchen.fridge']], sleep: ['تصبحوا على خير', ['bed.ac', 'kitchen.fridge']], out: ['خارجين', ['kitchen.fridge', 'roof.light']], all: ['كله شغال', Object.entries(ROOMS).flatMap(([r, [, D]]) => Object.keys(D).map((k) => r + '.' + k))] };
export const seed = () => ({ v: 1, on: [...SCENE.home[1]], room: 'living', rate: 2, hours: 5 });
export const watts = (on) => on.reduce((a, k) => { const [r, q] = k.split('.'); return a + (ROOMS[r]?.[1][q] || 0); }, 0);
export const toggle = (d, k) => { d.on = d.on.includes(k) ? d.on.filter((x) => x !== k) : [...d.on, k]; };
/** Cost of a month with this exact setting left on for so many hours a day. */
export const month = (d) => watts(d.on) / 1000 * d.hours * 30 * d.rate;
/** What is on in a room nobody is in, most expensive first. */
export const waste = (d) => d.on.filter((k) => !k.endsWith('fridge') && !k.startsWith(d.room)).map((k) => ({ k, w: watts([k]), t: `${DEV[k.split('.')[1]]} ${ROOMS[k.split('.')[0]][0]}` })).sort((a, b) => b.w - a.w);
export const scene = (d) => Object.entries(SCENE).find(([, [, L]]) => L.length === d.on.length && L.every((k) => d.on.includes(k)))?.[0];
