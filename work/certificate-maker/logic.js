// A certificate for every name in a pasted list. No DOM here.
export const STYLE = { arab: 'زخرفة', wave: 'موجة', stamp: 'ختم' }, HUE = ['#8a5a12', '#14506b', '#7a2436', '#2c5c37'];
/** Names from any pasted list: numbering, bullets, extra spaces and repeats go away. "name، grade" gives a per-student line. */
export function names(t) { const seen = new Set(), o = []; for (const l of t.split('\n')) { const [n, ...r] = l.replace(/^\s*[\d٠-٩]*\s*[-.)ـ•*]*\s*/, '').split(/[،,\t]/).map((x) => x.trim().replace(/\s+/g, ' ')); if (!n || seen.has(n)) continue; seen.add(n); o.push({ n, x: r.filter(Boolean).join('، ') }); } return o.slice(0, 60); }
export const dups = (t) => { const l = t.split('\n').map((x) => x.trim()).filter(Boolean).length; return l - names(t).length; };
export const fill = (t, p) => t.replaceAll('{الاسم}', p.n).replaceAll('{التفصيل}', p.x || '').replace(/ +([.،])/g, '$1').replace(/\s+/g, ' ').trim();
export const size = (n) => n.length > 26 ? 0.68 : n.length > 18 ? 0.84 : 1;
export const seed = () => ({ v: 1, st: 'arab', hue: 0, i: 0, org: 'مدرسة المثال الابتدائية', head: 'شهادة تقدير', body: 'تقديرًا لتفوقه في {التفصيل} خلال الفصل الأول، مع تمنياتنا بدوام النجاح.', by: 'مديرة المدرسة', list: '1- يوسف هاني، الرياضيات\n2- مريم أشرف، اللغة العربية\n3- كيرلس نبيل، العلوم\n4- جنى محمود، الرسم\n5- آدم ياسر، القراءة' });
