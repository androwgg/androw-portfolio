// Hand-drawn illustrations and icons for Sakhr Fitness (inline SVG written here, no stock images).
// Colors come from the g-* classes in theme.css so the art follows the system palette.

// Brand mark: a kettlebell.
export const MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><path d="M12 21.5a6 6 0 1 0 0-12 6 6 0 0 0 0 12z"/><path d="M9 21h6"/></svg>';

// Front desk empty state: a loaded barbell racked on a squat rack, a kettlebell, a dumbbell,
// a plate leaning on the upright, a towel and the wall clock, standing on a lifting platform.
export const DESK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220">
<rect class="g-wall" x="14" y="10" width="332" height="166" rx="14"/>
<g class="g-wall2"><rect x="230" y="10" width="116" height="166" rx="14"/></g>
<path class="g-wall" d="M230 10h40L190 176h-40z"/>
<circle class="g-ring" cx="50" cy="48" r="17"/><circle class="g-dark" cx="50" cy="48" r="13"/>
<path class="g-acc-line" d="M50 48v-8"/><path class="g-steel-line" d="M50 48l6 4"/><circle class="g-acc" cx="50" cy="48" r="2"/>
<rect class="g-plat-top" x="22" y="170" width="316" height="9" rx="2"/>
<rect class="g-plat" x="22" y="178" width="316" height="16" rx="3"/>
<g class="g-acc"><path d="M34 178h10l-6 16h-10z"/><path d="M58 178h10l-6 16h-10z"/><path d="M302 178h10l-6 16h-10z"/><path d="M326 178h8v6l-4 10h-10z"/></g>
<ellipse class="g-shadow" cx="180" cy="206" rx="150" ry="6"/>
<rect class="g-frame" x="92" y="30" width="10" height="142" rx="2"/><rect class="g-frame" x="258" y="30" width="10" height="142" rx="2"/>
<rect class="g-frame" x="92" y="26" width="176" height="9" rx="2"/>
<g class="g-dark"><rect x="95" y="44" width="4" height="4" rx="1"/><rect x="95" y="58" width="4" height="4" rx="1"/><rect x="95" y="72" width="4" height="4" rx="1"/><rect x="95" y="106" width="4" height="4" rx="1"/><rect x="95" y="120" width="4" height="4" rx="1"/><rect x="95" y="134" width="4" height="4" rx="1"/><rect x="95" y="148" width="4" height="4" rx="1"/><rect x="261" y="44" width="4" height="4" rx="1"/><rect x="261" y="58" width="4" height="4" rx="1"/><rect x="261" y="72" width="4" height="4" rx="1"/><rect x="261" y="106" width="4" height="4" rx="1"/><rect x="261" y="120" width="4" height="4" rx="1"/><rect x="261" y="134" width="4" height="4" rx="1"/><rect x="261" y="148" width="4" height="4" rx="1"/></g>
<path class="g-frame" d="M102 86h8v10h-4v-6h-4zM258 86h-8v10h4v-6h4z"/>
<path class="g-hi" d="M196 35h26v34c0 3-2 4-4 4h-6c-2 0-3-1-3-3v-8h-13z"/>
<path class="g-hi2" d="M209 35h13v34c0 3-2 4-4 4h-5c-2 0-4-1-4-3z"/>
<rect class="g-steel" x="48" y="87" width="264" height="5" rx="2.5"/>
<rect class="g-steel2" x="44" y="84.5" width="54" height="10" rx="3"/><rect class="g-steel2" x="262" y="84.5" width="54" height="10" rx="3"/>
<rect class="g-plate" x="76" y="50" width="13" height="80" rx="4"/><rect class="g-plate" x="64" y="56" width="11" height="68" rx="4"/>
<rect class="g-acc" x="55" y="66" width="8" height="48" rx="3"/><rect class="g-steel" x="49" y="81" width="5" height="17" rx="1.5"/>
<rect class="g-plate" x="271" y="50" width="13" height="80" rx="4"/><rect class="g-plate" x="285" y="56" width="11" height="68" rx="4"/>
<rect class="g-acc" x="297" y="66" width="8" height="48" rx="3"/><rect class="g-steel" x="306" y="81" width="5" height="17" rx="1.5"/>
<path class="g-glint" d="M79 56v18M274 56v18"/>
<circle class="g-plate" cx="303" cy="148" r="23"/><circle class="g-ring2" cx="303" cy="148" r="15"/>
<path class="g-acc-line" d="M286 136a21 21 0 0 1 12-9"/>
<circle class="g-steel2" cx="303" cy="148" r="5.5"/><circle class="g-dark" cx="303" cy="148" r="2.4"/>
<path class="g-acc-thick" d="M168 146v-9a12 12 0 0 1 24 0v9"/>
<circle class="g-acc" cx="180" cy="153" r="18"/><rect class="g-acc" x="167" y="164" width="26" height="6" rx="2"/>
<path class="g-acc-soft" d="M168 149a13 13 0 0 1 9-10"/>
<rect class="g-dark" x="175" y="149" width="10" height="7" rx="1.5"/>
<rect class="g-plate" x="30" y="150" width="9" height="20" rx="2"/><rect class="g-plate" x="40" y="153" width="6" height="14" rx="2"/>
<rect class="g-steel" x="46" y="158" width="24" height="4" rx="2"/>
<rect class="g-plate" x="70" y="153" width="6" height="14" rx="2"/><rect class="g-plate" x="77" y="150" width="9" height="20" rx="2"/>
<rect class="g-hi" x="214" y="156" width="11" height="14" rx="3"/><rect class="g-acc" x="216" y="152" width="7" height="5" rx="1.5"/>
</svg>`;

// No results: a lone kettlebell inside a dashed search ring.
export const EMPTY = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
<ellipse class="g-shadow" cx="80" cy="110" rx="56" ry="6"/>
<circle class="g-dash" cx="80" cy="60" r="44"/>
<path class="g-steel-thick" d="M68 60v-9a12 12 0 0 1 24 0v9"/>
<circle class="g-plate" cx="80" cy="70" r="20"/><rect class="g-plate" x="66" y="83" width="28" height="7" rx="2"/>
<path class="g-acc-line" d="M68 64a13 13 0 0 1 8-9"/>
<path class="g-acc-thick" d="M114 92l14 14"/>
</svg>`;

// Not found: a dumbbell dropped at an angle.
export const LOST = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
<ellipse class="g-shadow" cx="80" cy="104" rx="58" ry="6"/>
<g transform="rotate(-18 80 70)"><rect class="g-steel" x="46" y="67" width="68" height="6" rx="3"/>
<rect class="g-plate" x="30" y="50" width="14" height="40" rx="4"/><rect class="g-plate" x="20" y="56" width="10" height="28" rx="3"/>
<rect class="g-acc" x="116" y="50" width="14" height="40" rx="4"/><rect class="g-acc" x="130" y="56" width="10" height="28" rx="3"/></g>
</svg>`;

// Week timetable header art: a stopwatch.
export const WATCH = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<rect class="g-steel2" x="52" y="8" width="16" height="10" rx="3"/><rect class="g-steel" x="58" y="16" width="4" height="8" rx="1"/>
<path class="g-steel-thick" d="M90 26l8-8"/>
<circle class="g-plate" cx="60" cy="68" r="42"/><circle class="g-ring2" cx="60" cy="68" r="33"/>
<path class="g-acc-wide" d="M60 35a33 33 0 0 1 31 22"/>
<path class="g-steel-line" d="M60 68V44"/><path class="g-acc-line" d="M60 68l16 10"/><circle class="g-acc" cx="60" cy="68" r="4"/>
</svg>`;

export const I = {
  desk: ['M4 8V5a1 1 0 0 1 1-1h3', 'M16 4h3a1 1 0 0 1 1 1v3', 'M20 16v3a1 1 0 0 1-1 1h-3', 'M8 20H5a1 1 0 0 1-1-1v-3', 'M7 12h10'],
  users: ['M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M2 21a7 7 0 0 1 14 0', 'M16 3.5a4 4 0 0 1 0 7.5', 'M18 14.5a6 6 0 0 1 4 6.5'],
  watch: ['M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M12 9v4l2.5 1.5', 'M10 2h4', 'M12 2v3'],
  plans: ['M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M3 10h18', 'M7 15h4'],
  chart: ['M3 21h18', 'M6 17v-5', 'M11 17V7', 'M16 17v-8', 'M21 17v-3'],
  plus: 'M12 5v14M5 12h14',
  userPlus: ['M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M2 21a7 7 0 0 1 14 0', 'M19 8v6', 'M16 11h6'],
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-4-4'],
  enter: ['M14 4h5v16h-5', 'M10 8l-4 4 4 4', 'M6 12h10'],
  renew: ['M20 11a8 8 0 0 0-14.9-4', 'M4 3v4h4', 'M4 13a8 8 0 0 0 14.9 4', 'M20 21v-4h-4'],
  snow: ['M12 3v18', 'M4.2 7.5l15.6 9', 'M19.8 7.5l-15.6 9', 'M9.5 4.5L12 6l2.5-1.5', 'M9.5 19.5L12 18l2.5 1.5'],
  copy: ['M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1z', 'M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1'],
  edit: 'M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z',
  trash: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 13h10l1-13', 'M9 7V4h6v3'],
  check: 'M5 12l5 5L20 7',
  x: 'M6 6l12 12M18 6L6 18',
  back: 'M9 6l6 6-6 6',
  next: 'M15 6l-6 6 6 6',
  alert: ['M12 9v4', 'M12 17h.01', 'M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v5', 'M12 8h.01'],
  clock: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', 'M12 7v5l3 2'],
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  undo: ['M9 14L4 9l5-5', 'M4 9h11a5 5 0 0 1 0 10h-3'],
  wallet: ['M3 7a2 2 0 0 1 2-2h13v4', 'M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z', 'M16 14.5h.01'],
  pulse: 'M3 12h4l2-6 4 12 2-6h6',
  note: ['M5 4h14v12l-4 4H5z', 'M15 20v-4h4', 'M8 9h8', 'M8 13h5'],
};
