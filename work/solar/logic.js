/** every number the calculator leans on, shown to the visitor and editable by the company */
export const A = { tariff: 2.4, sun: 5.5, loss: .8, panelW: 580, panelM: 2.6, gap: 1.35, kwCost: 26000, share: { home: .6, shop: .8, farm: .95 } };
/** monthly bill in EGP → station size, panels, roof, cost and payback */
export function plan(bill, kind = 'home', roof = 0, a = A) {
  bill = Number(bill); if (!(bill > 0)) return null;
  const kwh = bill / a.tariff, want = kwh * a.share[kind], perKw = a.sun * a.loss * 30, need = Math.max(1, Math.ceil(want / perKw * 1000 / a.panelW)), m2 = a.panelM * a.gap, fit = roof > 0 ? Math.floor(roof / m2) : need, panels = Math.max(0, Math.min(need, fit)), kw = panels * a.panelW / 1000, made = kw * perKw, save = Math.min(made, want) * a.tariff, cost = kw * a.kwCost;
  return { kwh: Math.round(kwh), need, panels, kw: Math.round(kw * 10) / 10, area: Math.ceil(panels * m2), made: Math.round(made), save: Math.round(save), left: Math.round(bill - save), cost: Math.round(cost / 1000) * 1000, years: panels ? Math.round(cost / (save * 12) * 10) / 10 : null, tight: fit < need };
}
/** sun height through the day, 0 at sunrise and sunset */
export const power = (hour) => hour <= 6 || hour >= 18 ? 0 : Math.sin((hour - 6) / 12 * Math.PI) ** 1.2;
