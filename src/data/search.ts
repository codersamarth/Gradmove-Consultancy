/** Lower case, no accents, punctuation as spaces, so "st gallen" finds "St.Gallen". */
export const words = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']s\b/g, '').split(/[^a-z0-9]+/).filter(Boolean)
  .map((w) => (w === 'masters' ? 'master' : w));
const joining = new Set(['in', 'of', 'the', 'and', 'at', 'for']);
/** Part of a word is enough, except "us", which would otherwise match words such as "used". */
const matches = (typed: string, word: string) => (typed === 'us' ? word === 'us' : word.startsWith(typed));
/** True when every word typed starts a word in the index. */
export const found = (query: string, index: string[]) =>
  words(query).filter((w) => !joining.has(w)).every((w) => index.some((k) => matches(w, k)));
