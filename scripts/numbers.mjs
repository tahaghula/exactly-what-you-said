// Every number in a text, in order, written ones too: “14 of them, twice” is [14, 2].
// “One” is left out because it is mostly a pronoun. Changing it into another number still shows up.
const written = { once: 1, twice: 2, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, twenty: 20 };
const pattern = new RegExp(`\\d+(?:[.,]\\d+)*|\\b(?:${Object.keys(written).join('|')})\\b`, 'gi');
export const numbers = text => (text.match(pattern) ?? []).map(x => written[x.toLowerCase()] ?? Number(x.replaceAll(',', '')));
