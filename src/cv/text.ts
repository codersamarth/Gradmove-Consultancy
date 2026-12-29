// Characters the CV fonts can print. Regenerate if the files in ./fonts change.
const printable = /[\u0020-\u007e\u00a0-\u00ac\u00ae-\u024f\u02b0-\u02b9\u02bb-\u02c8\u02cb-\u02f3\u02f5\u02f7-\u02ff\u0305\u030d-\u0311\u0313-\u0315\u0318-\u0322\u0325\u0329-\u032b\u032f\u0332-\u0333\u0336\u0339-\u033f\u0343\u0346-\u0357\u0359-\u036f\u0374-\u0375\u037a-\u037e\u0384-\u038a\u038c\u038e-\u03a1\u03a3-\u03ce\u03d0-\u0475\u0477-\u0486\u0488-\u0513\u1e00-\u1e9b\u1e9e\u1ea0-\u1ef9\u1f00-\u1f15\u1f18-\u1f1d\u1f20-\u1f45\u1f48-\u1f4d\u1f50-\u1f57\u1f59\u1f5b\u1f5d\u1f5f-\u1f7d\u1f80-\u1fb4\u1fb6-\u1fbd\u1fbf-\u1fc4\u1fc6-\u1fd3\u1fd6-\u1fdb\u1fdd-\u1fef\u1ff2-\u1ff4\u1ff6-\u1ffe\u2012-\u2022\u2026\u2030\u2033\u2039-\u203a\u2044\u2070-\u2071\u2074-\u2094\u20a0-\u20b5\u20b8-\u20b9\u2116\u2122\u2153-\u2154\u215b-\u215e\u2190-\u2193\u2212\u2248\u2260\u2264-\u2265]/u;

/** Tidies typed or pasted text so that the preview and the PDF treat it the same way. */
export const clean = (s: string) =>
  s.normalize('NFC').replace(/[\u2010\u2011]/g, '-').replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, '').replace(/\s+/g, ' ').trim();

export const stripBullet = (s: string) => s.replace(/^\s*(?:[•●▪◦‣·*]|[-–—]\s)\s*/u, '');

export const unprintable = (s: string) => [...new Set([...clean(s)].filter((c) => !printable.test(c)))];

/** Drops characters the fonts can't print. The form warns about them first. */
export function toPrintable(s: string): string {
  const all = clean(s);
  const kept = [...all].filter((c) => printable.test(c)).join('');
  if (kept === all) return all;
  // Tidies what the missing letters leave behind, such as “()” or “, ,”.
  return clean(kept.replace(/\(\s*[,;/|]\s*/g, '(').replace(/\s*[,;/|]\s*\)/g, ')').replace(/\(\s*\)/g, '')
    .replace(/([,;/|])\s+(?=[,;/|])/g, '').replace(/^[\s,;/|]+|[\s,;/|]+$/g, '')).replace(/ (?=[,;])/g, '');
}

const weakOpeners = /^(responsible for|helped|assisted|worked (?:on|with)|was (?:involved|part|tasked)|involved in|participated in|duties included|tasked with|supported)\b/i;

/** What to tell someone whose text won't appear in full on the CV, or an empty string. */
export function fieldWarning(value: string, limit: number, isName = false): string {
  const bad = unprintable(value);
  if (bad.length) {
    const list = bad.slice(0, 8).join(' ');
    if (isName) return `Our CV font can’t print ${list}. Write your name in Latin letters, as in your passport.`;
    if (bad.every((c) => /\p{Sc}/u.test(c))) return `Our CV font can’t print ${list}. Write the currency code instead, such as BDT or TRY.`;
    return `Our CV font can’t print ${list}, so it’ll be left out.`;
  }
  return limit > 0 && value.length >= limit ? `That’s the limit of ${limit} characters, so anything after this was cut.` : '';
}

/** One short prompt for a bullet, or null when there is nothing obvious to fix. */
export function bulletHint(raw: string, section?: string): string | null {
  const s = clean(raw);
  if (s.length < 12) return null;
  const weak = s.match(weakOpeners);
  if (weak) return `“${weak[0]}” hides your part. Start with what you did: built, led, cut, won.`;
  if (/\b(I|my)\b/.test(s)) return 'CV bullets leave out “I” and “my”.';
  if (s.length > 230) return 'This runs past two lines. Could it be two bullets, or shorter?';
  // Module lists and awards often have no number to give.
  if (section !== 'education' && !/\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|first|half|double|doubled|tripled)\b/i.test(s))
    return 'Could you add a number? How many, how much, or from what to what?';
  return null;
}
