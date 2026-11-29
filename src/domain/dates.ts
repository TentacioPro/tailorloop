/** Parse spoken dates relative to a reference day. Returns YYYY-MM-DD or undefined. */

const WEEKDAYS: Record<string, number> = {
  sunday: 0, sun: 0, nyayiru: 0, gnayiru: 0, "ஞாயிறு": 0,
  monday: 1, mon: 1, thingal: 1, thinkal: 1, "திங்கள்": 1,
  tuesday: 2, tue: 2, sevvai: 2, chevvai: 2, "செவ்வாய்": 2,
  wednesday: 3, wed: 3, budhan: 3, puthan: 3, "புதன்": 3,
  thursday: 4, thu: 4, viyazhan: 4, vyazhan: 4, "வியாழன்": 4,
  friday: 5, fri: 5, velli: 5, vellikizhamai: 5, "வெள்ளி": 5,
  saturday: 6, sat: 6, sani: 6, "சனி": 6,
};

const MONTHS: Record<string, number> = {
  january: 0, jan: 0, february: 1, feb: 1, march: 2, mar: 2, april: 3, apr: 3, may: 4, june: 5, jun: 5,
  july: 6, jul: 6, august: 7, aug: 7, september: 8, sep: 8, sept: 8, october: 9, oct: 9,
  november: 10, nov: 10, december: 11, dec: 11,
};

const RELATIVE: Record<string, number> = {
  today: 0, inniki: 0, innaikku: 0, indru: 0, "இன்னிக்கு": 0, "இன்று": 0,
  tomorrow: 1, naalaikku: 1, nalaiku: 1, naalaiku: 1, nalaikku: 1, "நாளைக்கு": 1, "நாளை": 1,
  "day-after": 2, naalanniki: 2, nalanniki: 2,
};

export function iso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDays(ref: Date, n: number): Date {
  const d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  d.setDate(d.getDate() + n);
  return d;
}

/**
 * Parse the tokens right after a date keyword ("trial", "delivery").
 * Looks at up to 3 tokens. Returns the date and how many tokens were used.
 */
/** "vellikizhamai" / "வெள்ளிக்கிழமை" -> "velli" / "வெள்ளி" */
function stripDaySuffix(tok: string): string {
  // Tamil joins with a doubled consonant: வெள்ளி + க் + கிழமை, velli + k + kizhamai
  return tok.replace(/(k?kizhamai|k?kilamai|(?:க்)?கிழமை)$/u, "");
}

/**
 * `exact` is false when only a bare day number was heard ("delivery 4"): speech-to-text can turn
 * a word like "naalaikku" into "4", so the caller should ask the tailor to check it.
 */
export function parseDateTokens(tokens: string[], ref: Date): { date: string; used: number; text: string; exact: boolean } | undefined {
  const t = tokens.slice(0, 3).map(stripDaySuffix);
  if (!t.length) return undefined;
  const first = t[0];
  if (first in RELATIVE) return { date: iso(addDays(ref, RELATIVE[first])), used: 1, text: first, exact: true };
  if (first in WEEKDAYS) {
    const target = WEEKDAYS[first];
    let diff = (target - ref.getDay() + 7) % 7;
    if (diff === 0) diff = 7; // "Friday" said on a Friday means next Friday
    return { date: iso(addDays(ref, diff)), used: 1, text: first, exact: true };
  }
  // "december 12" or "dec 12th"
  if (first in MONTHS && t[1]) {
    const day = parseInt(t[1], 10);
    if (day >= 1 && day <= 31) return { date: nextDate(ref, MONTHS[first], day), used: 2, text: `${first} ${t[1]}`, exact: true };
  }
  // "12" / "12th" optionally followed by a month
  const m = /^(\d{1,2})(st|nd|rd|th|aam|am)?$/.exec(first);
  if (m) {
    const day = parseInt(m[1], 10);
    if (day >= 1 && day <= 31) {
      if (t[1] && t[1] in MONTHS) return { date: nextDate(ref, MONTHS[t[1]], day), used: 2, text: `${first} ${t[1]}`, exact: true };
      // day only: this month if not past, else next month
      const thisMonth = new Date(ref.getFullYear(), ref.getMonth(), day);
      const d = thisMonth >= addDays(ref, 0) ? thisMonth : new Date(ref.getFullYear(), ref.getMonth() + 1, day);
      return { date: iso(d), used: 1, text: first, exact: Boolean(m[2]) }; // "12th" is exact enough; a bare "4" is not
    }
  }
  return undefined;
}

function nextDate(ref: Date, month: number, day: number): string {
  let d = new Date(ref.getFullYear(), month, day);
  if (d < addDays(ref, 0)) d = new Date(ref.getFullYear() + 1, month, day);
  return iso(d);
}

export function formatDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}
