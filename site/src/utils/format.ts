import type { CollectionEntry } from 'astro:content';

type Issue = CollectionEntry<'issues'>;

export const HU_MONTHS = [
  'január', 'február', 'március', 'április', 'május', 'június',
  'július', 'augusztus', 'szeptember', 'október', 'november', 'december',
];

/** Capitalise a Hungarian month name — "Augusztus". */
function capitalise(word: string): string {
  return `${word[0]!.toUpperCase()}${word.slice(1)}`;
}

/** Words per minute for Hungarian editorial prose. */
const WPM = 180;

/**
 * Split an ISO date without going through `Date`.
 *
 * `new Date('2026-07-25')` parses as UTC midnight, so any reader west of
 * Greenwich renders it as the 24th. The strings are already validated by the
 * schema, so a plain split is both safer and cheaper.
 */
function parseIso(iso: string): { year: number; month: number; day: number } {
  const [year, month, day] = iso.split('-').map(Number);
  return { year: year!, month: month!, day: day! };
}

/** "2026. július 25." — the full form, used in the hero and the byline. */
export function formatHuDate(iso: string): string {
  const { year, month, day } = parseIso(iso);
  return `${year}. ${HU_MONTHS[month - 1]} ${day}.`;
}

/** "Július 18." — the short form for archive rows, where the year is a heading. */
export function formatHuDateShort(iso: string): string {
  const { month, day } = parseIso(iso);
  return `${capitalise(HU_MONTHS[month - 1]!)} ${day}.`;
}

/** "Augusztus" — a 1-based month number as a capitalised Hungarian name. */
export function formatHuMonth(month: number): string {
  return capitalise(HU_MONTHS[month - 1]!);
}

/** Adjectival suffix by final digit — "hat" → -os, "hét" → -es, "öt" → -ös. */
const HU_DIGIT_SUFFIX = ['', 'es', 'es', 'as', 'es', 'ös', 'os', 'es', 'as', 'es'];
/** Same, for round numbers, keyed on the tens — "húsz" → -as, "negyven" → -es. */
const HU_TENS_SUFFIX = ['es', 'es', 'as', 'as', 'es', 'es', 'as', 'es', 'as', 'es'];

/**
 * The suffix that attaches a year to a noun — "2026-**os** év", "2027-**es** év".
 *
 * Hungarian picks this by how the number is pronounced, so it cannot be
 * hardcoded on a page whose year advances by itself every January: 2026 takes
 * -os but 2027 takes -es and 2030 takes -as. Correct for 2000-2099, which is
 * all this site will ever need.
 */
export function huYearSuffix(year: number): string {
  const last = year % 10;
  if (last !== 0) return HU_DIGIT_SUFFIX[last]!;
  const tens = Math.floor((year % 100) / 10);
  return HU_TENS_SUFFIX[tens]!;
}

/**
 * "08.13" — the compact form used in release tables.
 *
 * Matches the display strings the pipeline writes into an issue's `releases`
 * rows, so the calendar and the weekly tables read the same way. Derived from
 * the ISO string rather than stored pre-formatted, so nothing here can end up
 * being sorted as text.
 */
export function formatReleaseDate(iso: string): string {
  const { month, day } = parseIso(iso);
  return `${String(month).padStart(2, '0')}.${String(day).padStart(2, '0')}`;
}

/**
 * "30" normally, "41\u201342" for an issue covering two weeks.
 *
 * An en dash rather than a hyphen: this is a range, and the hyphen reads as
 * part of a number in the mono face the submarks are set in.
 */
export function weekRange(week: number, weekFrom?: number): string {
  return weekFrom === undefined ? String(week) : `${weekFrom}\u2013${week}`;
}

/** "2026 · 30. hét", or "2026 · 41–42. hét" across a skipped week. */
export function weekLabel(year: number, week: number, weekFrom?: number): string {
  return `${year} · ${weekRange(week, weekFrom)}. hét`;
}

/** Issue permalink. Trailing slash matches astro.config's trailingSlash. */
export function issueUrl(issue: Issue): string {
  return `/${issue.data.year}/${issue.data.week}/`;
}

/**
 * One block of editor prose: a paragraph, or a bullet list.
 *
 * Deliberately not markdown. Bodies are plain text everywhere else, and a
 * field that honours `- ` but not `**bold**` or `[links](…)` invites exactly
 * the bug report that half-markdown always invites. Lists earn the exception
 * because award winners, nominee rosters and spec sheets read badly as prose.
 */
export type ProseBlock =
  | { kind: 'p'; text: string }
  | { kind: 'ul'; items: ListItem[] };

/**
 * A list item, optionally split into a label and the thing being named.
 *
 * "Best RPG: The Blood of Dawnwalker" is a label and a game; the renderer
 * sets the game in the skin's accent colour so a long roster of winners or
 * nominees can be scanned by title. `label` is null when the item has no
 * such split and the whole line is the value.
 */
export type ListItem = { label: string | null; value: string };

/** A list item marker at the start of a line: "- item" or "* item". */
const BULLET = /^[-*][ \t]+/;

/**
 * "Label: value", where the label is a short phrase rather than a sentence.
 *
 * The label may not contain `.`, `!`, `?` or a second `:`, which keeps prose
 * that merely happens to contain a colon from being split, and makes the
 * first colon the separator: "Best Art Direction: The Legend of Zelda:
 * Ocarina of Time" labels correctly and keeps the subtitle in the value.
 */
const LABELLED = /^([^.!?:]+):[ \t]+(.+)$/;

function listItem(line: string): ListItem {
  const m = LABELLED.exec(line);
  return m ? { label: m[1], value: m[2] } : { label: null, value: line };
}

/**
 * Split editor prose into blocks on blank lines.
 *
 * A block becomes a list only when *every* one of its lines is bulleted, so a
 * paragraph that merely wraps onto a line starting with a dash stays a
 * paragraph. Within a paragraph, single newlines collapse to spaces: the
 * YAML block scalars these come from wrap at the source width, and those
 * wraps are not meaningful.
 */
export function prose(text: string): ProseBlock[] {
  return text
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block): ProseBlock => {
      const lines = block
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      if (lines.every((line) => BULLET.test(line))) {
        return { kind: 'ul', items: lines.map((line) => listItem(line.replace(BULLET, ''))) };
      }
      return { kind: 'p', text: block.replace(/\s*\n\s*/g, ' ') };
    });
}

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/**
 * Reading time over everything in the Gaming rovat plus the ajánló blurbs —
 * the parts a reader actually reads. Release tables are scanned, not read.
 * The editor can override with `readingMinutes` in frontmatter.
 */
export function readingMinutes(issue: Issue): number {
  if (issue.data.readingMinutes !== undefined) return issue.data.readingMinutes;

  const { outro, articles, ajanlo } = issue.data;
  let words = countWords(outro);
  for (const a of articles) {
    words += countWords(a.title) + countWords(a.body) + countWords(a.kiemelt ?? '');
  }
  for (const g of ajanlo) {
    words += countWords(g.title) + countWords(g.description);
  }
  return Math.max(1, Math.round(words / WPM));
}

export interface IssueCounts {
  articles: number;
  releases: number;
  ajanlo: number;
  minutes: number;
}

export function issueCounts(issue: Issue): IssueCounts {
  return {
    articles: issue.data.articles.length,
    releases: issue.data.releases.length,
    ajanlo: issue.data.ajanlo.length,
    minutes: readingMinutes(issue),
  };
}

/** Newest first. Used everywhere issues are listed. */
export function sortIssues(issues: Issue[]): Issue[] {
  return [...issues].sort(
    (a, b) => b.data.year - a.data.year || b.data.week - a.data.week,
  );
}

/**
 * Every issue the site should render, newest first.
 *
 * Drafts are dropped from production builds but kept in `astro dev`, so an
 * issue can be checked with its cover and article images in place before the
 * flag is flipped. This is the single place that decision is made — both the
 * landing page and the issue routes go through it, so a draft cannot leak
 * into one of them by being fetched directly.
 */
export function publishedIssues(issues: Issue[]): Issue[] {
  const visible = import.meta.env.PROD ? issues.filter((i) => !i.data.draft) : issues;
  return sortIssues(visible);
}
