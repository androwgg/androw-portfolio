export const NEED = 10;
/** pos.order._stamp_card: paid cups earn, a free cup spends a whole card */
export const ready = (balance, free = 0) => Math.max(0, Math.floor((balance - free * NEED) / NEED));
export const pay = (balance, paid, free) => free * NEED > balance ? null : balance + paid - free * NEED;
