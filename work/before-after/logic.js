// Three pairs to compare. Both pictures are drawn from one scene, so every line sits in the same place.
export const SC = { shop: ['واجهة محل', 'دهان ويافطة ونور'], car: ['صالون عربية', 'سمكرة وتلميع'], yard: ['سطح عمارة', 'بقى قعدة'] };
export const seed = () => ({ v: 1, k: 'shop', x: 52, labels: true, hint: true });
/** Where the handle goes for a key press. */
export const key = (x, k, big) => Math.max(0, Math.min(100, k === 'Home' ? 0 : k === 'End' ? 100 : x + ({ ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 10, PageDown: -10 }[k] || 0) * (big ? 5 : 1)));
export const seen = (x) => x <= 4 ? 'شايف بعد بس' : x >= 96 ? 'شايف قبل بس' : `${Math.round(100 - x)}% بعد`;
