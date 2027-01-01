/** garage.job: only approved lines are worked on and paid for */
export const LINES = [{ id: 1, t: 'تيل فرامل أمامي', p: 950, must: true }, { id: 2, t: 'خرط طنابير', p: 400, must: true }, { id: 3, t: 'فلتر تكييف', p: 220 }, { id: 4, t: 'تلميع فوانيس', p: 350 }];
export const answer = (yes) => ({ pay: LINES.filter((x) => yes.has(x.id)).reduce((a, x) => a + x.p, 0), later: LINES.filter((x) => !yes.has(x.id)), risky: LINES.filter((x) => x.must && !yes.has(x.id)) });
