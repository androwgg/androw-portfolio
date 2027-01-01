// Orders claim a transfer; the account shows what really came in. Only an unused, matching credit releases an order.
export const seed = () => ({ v: 1, orders: [
  { id: 1, who: 'مينا', item: 'سماعة بلوتوث', total: 850, shot: { amt: 850, ref: '48213077', at: '18:04', from: '0100***411' } },
  { id: 2, who: 'إسراء', item: 'شاحن سريع وكابل', total: 420, shot: { amt: 420, ref: '48213977', at: '18:09', from: '0112***906' } },
  { id: 3, who: 'عم سيد', item: 'موبايل مستعمل', total: 6200, shot: { amt: 6200, ref: '77120045', at: '18:16', from: '0155***300', odd: 'الخط في خانة المبلغ غير باقي الإيصال' } },
  { id: 4, who: 'فادي', item: 'باور بانك', total: 690, shot: { amt: 690, ref: '48214410', at: '18:21', from: '0127***552' } },
  { id: 5, who: 'رنا', item: 'ساعة ذكية', total: 1950, shot: { amt: 1950, ref: '48213077', at: '18:04', from: '0100***411', odd: 'رقم العملية ده بتاع أوردر مينا' } },
  { id: 6, who: 'حسام', item: 'جراب وشاشة حماية', total: 230, shot: { amt: 230, ref: '48215002', at: '18:33', from: '0109***274', odd: 'مكتوب «قيد التنفيذ» فوق' } },
], bank: [{ ref: '48213077', amt: 850, at: '18:04' }, { ref: '48213977', amt: 420, at: '18:10' }, { ref: '48214410', amt: 69, at: '18:21' }, { ref: '48212500', amt: 300, at: '17:40' }], used: {}, done: {} });
/** ok: release. wrong: something arrived, but not this. wait: nothing yet. */
export function check(d, o) {
  const b = d.bank.find((x) => x.ref === o.shot.ref); if (!b) return { t: 'wait', why: 'مفيش حركة بالرقم ده في الحساب.' }; if (d.used[b.ref] && d.used[b.ref] !== o.id) return { t: 'wrong', why: `الحركة دي اتصرفت على أوردر ${d.orders.find((x) => x.id === d.used[b.ref]).who}.` };
  if (b.amt !== o.total) return { t: 'wrong', why: `وصل ${b.amt} ج بس، مش ${o.total}.`, short: o.total - b.amt }; const twin = d.orders.find((x) => x.id < o.id && x.shot.ref === o.shot.ref); if (twin && !d.used[b.ref]) return { t: 'wrong', why: `نفس رقم العملية مبعوت من ${twin.who} قبله.` }; return { t: 'ok', why: `الحركة وصلت ${b.at} وبنفس المبلغ.` };
}
export function release(d, id) { const o = d.orders.find((x) => x.id === id), c = check(d, o); if (c.t !== 'ok') return c.why; d.used[o.shot.ref] = id; d.done[id] = 'out'; return null; }
export const hold = (d, id) => { d.done[id] = 'held'; };
/** What handing over on the picture alone would have cost. */
export const saved = (d) => d.orders.filter((o) => check(d, o).t !== 'ok' && d.done[o.id] !== 'out').reduce((a, o) => { const b = d.bank.find((x) => x.ref === o.shot.ref && x.amt !== o.total && !d.used[x.ref]); return a + o.total - (b ? b.amt : 0); }, 0);
