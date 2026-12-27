// The sound mix and the study timer. No DOM and no audio here.
export const SOUND = { rain: 'مطر', sea: 'بحر', fire: 'نار', wind: 'هوا', fan: 'مروحة' };
export const MIX = { exam: ['ليلة امتحان', { rain: 70, fire: 30, wind: 0, sea: 0, fan: 0 }], beach: ['شط إسكندرية', { sea: 80, wind: 35, rain: 0, fire: 0, fan: 0 }], august: ['حر أغسطس', { fan: 75, rain: 0, sea: 15, fire: 0, wind: 0 }] };
/** Slider 0..100 to loudness: hearing is logarithmic, so square it, and share headroom when many play. */
export const gain = (d, k) => { const n = Object.values(d.m).filter(Boolean).length; return (d.m[k] / 100) ** 2 * (d.vol / 100) / Math.sqrt(Math.max(1, n)); };
/** Where the timer stands after sec seconds: study, short rest, and a long rest after every fourth round. */
export function phase(d, sec) { let t = Math.max(0, sec); for (let i = 0; ; i++) { const work = d.work * 60; if (t < work) return { k: 'work', round: i + 1, left: work - t, of: work }; t -= work; const r = ((i + 1) % 4 ? d.rest : d.rest * 3) * 60; if (t < r) return { k: 'rest', round: i + 1, left: r - t, of: r }; t -= r; } }
export const mmss = (s) => { s = Math.ceil(s); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
export const seed = () => ({ v: 1, m: { ...MIX.exam[1] }, vol: 70, work: 25, rest: 5, el: 0 });
