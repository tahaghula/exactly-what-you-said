// Every drawing is line art in one stroke width, like the leaflet in a flat-pack box.
const lines = drawing => `<g fill="#fff" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${drawing}</g>`;
const picture = (size, className, drawing, label) =>
  `<svg class="${className}" viewBox="0 0 ${size}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${drawing}</svg>`;
const eye = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="currentColor" stroke="none"/>`;

// [drawn behind the head, drawn over it]
const hair = {
  Nora: ['<path d="M28 124c-8-66 4-94 37-94s45 28 37 94z"/>', '<path d="M35 72c0-26 14-34 32-34s28 12 28 32c-16 2-28-4-36-15-4 11-13 15-24 17z"/>'],
  Liam: ['', '<path d="M32 68c-5-32 15-46 37-43 22 2 32 20 28 42-9-4-14-12-15-19-13 12-32 15-50 20z"/>'],
  Aisha: ['<path d="M22 134c-2-70 8-104 43-104s45 34 43 104z"/>', '<path fill="none" d="M37 78c-2-28 10-38 28-38s30 10 28 38c-1 18-13 30-28 30S38 96 37 78z"/>'],
  Hugo: ['', '<path d="M37 82c0 26 12 36 28 36s28-10 28-36c-6 6-14 8-18 6-6-3-14-3-20 0-4 2-12 0-18-6z"/>'],
  Mei: ['<path d="M30 104c-6-50 6-74 35-74s41 24 35 74z"/>', '<path d="M35 70c2-24 14-32 30-32s28 8 30 32z"/>'],
  Tom: ['', '<path d="M32 60c0-24 14-34 33-34s33 10 33 34z"/><path d="M60 60h52"/>'],
  Daniel: ['', '<path d="M33 66c-4-28 14-40 32-40s36 12 32 40c-10-8-20-12-32-12s-22 4-32 12z"/><path d="M34 82c2 26 14 36 31 36s29-10 31-36c-8 8-18 6-20 4-6-4-16-4-22 0-2 2-12 4-20-4z"/>'],
  Ruth: ['', '<path d="M33 78c-8-14-2-26 6-26 6-18 46-18 52 0 8 0 14 12 6 26-4-10-10-14-16-16-10 4-22 4-32 0-6 2-12 6-16 16z"/><path fill="none" d="M42 78h18v10H42zM70 78h18v10H70zM60 81h10"/>'],
  Priya: ['<circle cx="65" cy="24" r="14"/>', '<path d="M34 70c-2-26 12-38 31-38s33 12 31 38c-8-14-18-20-31-20s-23 6-31 20z"/>'],
  Omar: ['', '<path d="M34 66a11 11 0 0 1 3-20 12 12 0 0 1 17-14 13 13 0 0 1 24 0 12 12 0 0 1 16 14 11 11 0 0 1 2 20c-8-2-12-8-14-14-12 6-26 6-34 0-2 6-6 12-14 14z"/>'],
};
export const person = name => {
  const [behind, over] = hair[name];
  const body = '<path d="M16 190c0-46 18-66 49-66s49 20 49 66z"/><path d="M55 100h20v26a10 10 0 0 1-20 0z"/><ellipse cx="65" cy="74" rx="30" ry="35"/>';
  return picture('130 190', 'person', lines(`${behind}${body}${over}${eye(54, 76)}${eye(77, 76)}<path fill="none" d="M54 92q11 9 22 0"/>`));
};

export const bot = (big, happy) => {
  const mouth = `<path fill="none" d="${happy ? 'M50 88q15 10 30 0' : 'M52 94q13-9 26 0'}"/>`;
  const eyes = (left, right) => `<g fill="currentColor" stroke="none"><rect x="${left}" y="58" width="12" height="16" rx="3"/><rect x="${right}" y="58" width="12" height="16" rx="3"/></g>`;
  const drawing = big
    ? `<path fill="none" d="M44 32V16M86 32V16"/><circle cx="44" cy="12" r="6"/><circle cx="86" cy="12" r="6"/><path d="M10 190v-52q0-14 14-14h82q14 0 14 14v52z"/><path fill="none" d="M52 110v14M78 110v14M40 146h50M40 160h50"/><rect x="18" y="32" width="94" height="78" rx="12"/>${eyes(40, 78)}`
    : `<path fill="none" d="M65 40V24"/><circle cx="65" cy="19" r="6"/><path d="M30 190v-52q0-12 12-12h46q12 0 12 12v52z"/><path fill="none" d="M65 108v18"/><rect x="32" y="40" width="66" height="68" rx="12"/>${eyes(46, 72)}`;
  return picture('130 190', 'robot', lines(drawing + mouth));
};

export const keeper = () =>
  picture('190 190', 'keeper', lines(`<path d="M26 190c0-46 18-66 49-66s49 20 49 66z"/><path d="M50 190v-44h50v44z"/><path d="M65 100h20v26a10 10 0 0 1-20 0z"/><ellipse cx="75" cy="74" rx="30" ry="35"/><path d="M43 70c-6-30 12-44 32-44s38 14 32 44c-4-12-12-18-32-18s-28 6-32 18z"/>${eye(64, 76)}${eye(87, 76)}<path fill="none" d="M64 92q11 9 22 0"/><path d="M122 176l40-52 14 11-40 52-18 5z"/><path fill="none" d="M154 134l14 11"/>`));

const icons = {
  money: '<rect x="3" y="7" width="54" height="30"/><circle cx="30" cy="22" r="8"/>',
  'hand over': '<path fill="none" d="M4 22h46M36 8l15 14-15 14"/>',
  nothing: '<circle cx="30" cy="22" r="18"/><path fill="none" d="M17 35 43 9"/>',
  look: '<circle cx="25" cy="18" r="13"/><path fill="none" d="m35 28 14 13"/>',
  warn: '<path d="M30 3 54 41H6z"/><path fill="none" d="M30 16v11M30 34v0"/>',
};
export const icon = name => picture('60 44', 'icon', lines(icons[name]));
export const cross = () => '<svg class="cross" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M6 6 94 94M94 6 6 94" vector-effect="non-scaling-stroke"/></svg>';

// What stands on the five shelves, from top to bottom.
const things = [
  '<path d="M32 12h40l16 42H16z"/><path fill="none" d="M52 54v44"/><path d="M32 98h40v8H32z"/>', // lamp
  '<ellipse cx="52" cy="50" rx="34" ry="44"/><path fill="none" d="M36 52l22-24M44 66l28-30"/><path d="M38 96h28v8H38z"/>', // mirror
  '<path d="M20 30h64v12H20z"/><path fill="none" d="M28 42 18 102M76 42l10 60M24 74h56"/>', // stool
  '<path d="M10 40h68v52H10z"/><circle cx="78" cy="66" r="26"/><path fill="none" d="M78 53a13 13 0 1 1-12 13 7 7 0 0 1 14 0M10 50H2M10 60H2M10 72H2M10 82H2"/>', // rug
  '<path d="M26 8h10v94H26zM26 54h52v11H26z"/><path fill="none" d="M74 65v37"/><path d="M26 16h10"/>', // chair
];
const heap = [[262, 336, 96], [318, 334, -14], [372, 338, 80], [290, 282, 18], [346, 284, -70]]; // x, y and turn of what has fallen off

// The bookcase your rules build: `shares` is the part of the conversations that went right, one number for each rule so far.
// A shelf tilts by what went wrong; with more than a fifth wrong, its thing falls off. `score` adds the shopkeeper for the last page.
export function bookcase(shares, score) {
  let shelves = '', fallen = 0, floor = '';
  for (let i = 0; i < 5; i++) {
    const y = 74 + i * 66, mirrored = i % 2;
    if (shares[i] === undefined) {
      shelves += `<path fill="none" stroke-dasharray="3 11" d="M40 ${y + 5}h180"/>`;
      continue;
    }
    const wrong = 1 - shares[i], falls = wrong > 0.2;
    const thing = place => `<g transform="${place}" stroke-width="7">${things[i]}</g>`;
    shelves += `<g class="shelf" style="--a:${((mirrored ? -1 : 1) * wrong * 26).toFixed(1)}deg;transform-origin:${mirrored ? 226 : 34}px ${y + 5}px"><path d="M34 ${y}h192v11H34z"/>${falls ? '' : thing(`translate(${mirrored ? 62 : 142} ${y - 54}) scale(.5)`)}</g>`;
    if (falls) {
      const [x, top, turn] = heap[fallen++];
      floor += `<g class="fallen">${thing(`translate(${x} ${top}) rotate(${turn} 28 28) scale(.55)`)}</g>`;
    }
  }
  const frame = `<path d="M20 8h14v388H20zM226 8h14v388h-14zM20 8h220v12H20z"/>${shelves}`;
  if (score === undefined) return picture('260 404', 'bookcase', lines(frame));

  const hat = score < 0.85
    ? '<path d="M-104 238c0-34 18-46 42-46s42 12 42 46z"/><path d="M-116 238H-8"/><path fill="none" d="M-70 192v22M-54 192v22"/>'
    : '<path d="M-94 250c-6-30 12-44 32-44s38 14 32 44c-4-12-12-18-32-18s-28 6-32 18z"/>';
  const mouth = score < 0.7 ? 'M-73 278q11-10 22 0' : score < 0.85 ? 'M-71 275h18' : 'M-73 272q11 9 22 0';
  const shopkeeper = `<path d="M-111 396v-26c0-46 18-66 49-66s49 20 49 66v26z"/><path d="M-87 396v-70h50v70z"/><path d="M-72 280h20v26a10 10 0 0 1-20 0z"/><ellipse cx="-62" cy="254" rx="30" ry="35"/>${hat}${eye(-73, 258)}${eye(-50, 258)}<path fill="none" d="${mouth}"/>`;
  return picture('560 404', 'bookcase big', `<g transform="translate(130 0)">${lines(`<path d="M-126 398H428"/>${frame}${floor}${shopkeeper}`)}</g>`, 'The shopkeeper beside a bookcase with five shelves. The more a rule went wrong, the more its shelf tilts.');
}
