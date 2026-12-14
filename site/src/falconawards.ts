/**
 * Falcon Awards — the Millennial Falcon end-of-year listener vote.
 *
 * Everything the voting page needs lives here: the categories, and the wiring
 * to the Google Form behind them.
 *
 * ── How the backend works ────────────────────────────────────────────────
 * The site is static (no Worker code — see wrangler.jsonc), so the page has no
 * server of its own to post to. Instead it posts straight into a normal Google
 * Form, the same kind used in previous years; the voter just never sees it.
 * Responses land in that form's own spreadsheet, so the results workflow is
 * unchanged.
 *
 * The post is cross-origin, which browsers only allow as an opaque request:
 * the ballot reaches Google, but the page cannot read the reply. So a
 * successful send is assumed rather than confirmed, and the thank-you screen
 * keeps a link to the real form as a fallback. That is the one price of not
 * running a backend.
 *
 * ── Question wording ─────────────────────────────────────────────────────
 * The labels below are copied from the live form, not written separately, so
 * that a question reads the same on the page as it does in the response
 * spreadsheet. Change the form and the page drifts — update both together.
 */

/** The edition being voted on. Drives the headings and the page title. */
export const FALCON_YEAR = 2026;

/** The form's own name, shown on the page and in the <title>. */
export const FALCON_TITLE = "Falcon Awards '26";

/**
 * Where the ballot is posted: the form's share URL with the trailing
 * `viewform` swapped for `formResponse`. Empty puts the page in rehearsal
 * mode — it validates and shows the thank-you state but sends nothing.
 */
// Typed as a plain string, not the literal, so FALCON_LIVE below stays a
// real runtime check rather than something TypeScript folds to a constant.
export const FALCON_FORM_ACTION: string =
  'https://docs.google.com/forms/d/e/1FAIpQLSc5oMU1zhVsTpqM0iQRX3kLUYF3h2twzHGH_rsNzNaEJgr4-A/formResponse';

/** The human-facing form, linked as a fallback on the thank-you screen. */
export const FALCON_FORM_VIEW =
  'https://docs.google.com/forms/d/e/1FAIpQLSc5oMU1zhVsTpqM0iQRX3kLUYF3h2twzHGH_rsNzNaEJgr4-A/viewform';

/**
 * When voting closes. ISO 8601 with an offset, e.g. '2026-12-20T23:59:00+01:00'.
 * Empty means open indefinitely. The check runs in the browser, so it is a
 * courtesy to voters rather than a lock — to truly stop submissions, close
 * the Google Form itself (Responses → "Accepting responses" off).
 */
export const FALCON_DEADLINE: string = '';

export interface AwardCategory {
  /** Stable key, used for input ids and client-side state. */
  id: string;
  /** The question, worded exactly as in the Google Form. */
  label: string;
  /** The parenthetical, shown under the question in smaller type. */
  hint?: string;
  /** The Google Form field this answer posts into. */
  entry: string;
  /** Whether the form rejects a blank answer. Mirrors the form's own setting. */
  required: boolean;
}

export interface AwardGroup {
  title: string;
  blurb?: string;
  categories: AwardCategory[];
}

export const FALCON_GROUPS: AwardGroup[] = [
  {
    title: `Aktuális, ${FALCON_YEAR}-os játékok`,
    blurb: 'Ami idén jelent meg, és ami jövőre jön.',
    categories: [
      {
        id: 'goty',
        label: `Az év játéka, ami ${FALCON_YEAR}-ban jelent meg!`,
        entry: 'entry.747011223',
        required: true,
      },
      {
        id: 'goty-unplayed',
        label: `A ${FALCON_YEAR}-os év játéka, amivel nem játszottál!`,
        entry: 'entry.801710860',
        required: true,
      },
      {
        id: 'most-awaited',
        label: 'A játék, amit legjobban vársz 2027-ben!',
        entry: 'entry.656350558',
        required: true,
      },
    ],
  },
  {
    title: 'Megjelenési évtől függetlenül',
    blurb: 'Itt bármi játszik, akármikor is jött ki.',
    categories: [
      {
        id: 'abandoned',
        label: 'Az év félbehagyott játéka!',
        entry: 'entry.499686592',
        required: true,
      },
      {
        id: 'replay',
        label: 'A legjobb játék, amit idén újrajátszottál!',
        entry: 'entry.32636893',
        required: true,
      },
      {
        id: 'backlog-king',
        label: 'A backlogod királya!',
        hint: 'Már megjelent, akár meg is vetted vagy a wishlist tetején ücsörög, és már nagyon kéne tolni, de nem volt rá alkalmad.',
        entry: 'entry.831925222',
        required: true,
      },
      {
        id: 'special',
        label: 'Az év különleges élménye!',
        hint: 'Ez lehet egy jó „7/10-es”, vagy valami, amit felfedeztél, de nem zengett tőle az internet.',
        entry: 'entry.2050604883',
        required: true,
      },
      {
        id: 'best-overall',
        label: 'Az év élménye!',
        hint: 'Megjelenési évtől függetlenül.',
        entry: 'entry.1355357351',
        required: true,
      },
    ],
  },
];

/** The form's closing free-text question. Optional, and a paragraph field. */
export const FALCON_MESSAGE = {
  id: 'message',
  label: 'Van bármi, amit még mondanál nekünk?',
  entry: 'entry.645573796',
  required: false,
} as const;

/** Flat list, in ballot order. */
export const FALCON_CATEGORIES: AwardCategory[] = FALCON_GROUPS.flatMap((g) => g.categories);

/** Longest answer accepted. Generous — some people write a sentence. */
export const FALCON_MAX_ANSWER = 160;

/** Longest closing message. */
export const FALCON_MAX_MESSAGE = 600;

/**
 * Which of the form's pages the submission claims to have completed.
 *
 * The Google Form is split into sections, which makes it a multi-page form:
 * page 0 is the intro, page 1 the current-year categories, page 2 the rest.
 * Google files a response against the pages it is told were filled in, and
 * defaults to page 0 alone — the one page with no questions on it. The result
 * is a response row carrying a timestamp and nothing else, with no error
 * anywhere: the POST returns "Válaszát rögzítettük" either way.
 *
 * So this has to list every page. Add or remove a section in the form and
 * this must change with it — there is no runtime check that can catch the
 * mismatch, because a wrong value still looks like success.
 */
export const FALCON_PAGE_HISTORY = '0,1,2';

/**
 * Whether the site-wide call-to-action banner is shown above the nav.
 *
 * Set to false when voting is over and the banner should come down; that is
 * the whole removal, nothing else needs touching. The banner never appears on
 * the voting page itself, which would only link a reader to where they are.
 */
export const FALCON_BANNER = false;

/** Where the banner points, and the canonical path of the voting page. */
export const FALCON_PATH = '/falconawards/';

/** True once the form is wired up; the page shows a notice when it is not. */
export const FALCON_LIVE = FALCON_FORM_ACTION !== '';

/**
 * Voting is over. Rendered at build time rather than checked in the browser
 * like FALCON_DEADLINE: with the vote closed for good, the ballot should not
 * be in the HTML at all, and nothing should flash on screen before a script
 * gets round to hiding it.
 */
export const FALCON_CLOSED = true;

/** The closing notice. Erik's wording, kept verbatim. */
export const FALCON_CLOSED_NOTE =
  'A szavazás lezárult! Mindenkinek köszönjük, aki részt vett! ' +
  'Eredmények hamarosan itt és a Millennial Falcon podcast-ben!';

/**
 * The most-named games in the ballots, drifting behind the notice purely as
 * flavour. Counts come from the response export of 2026-12-12 (50 ballots,
 * 413 mentions, 226 distinct titles) after the titles were consolidated —
 * listeners spell them every which way. They size the names and nothing more:
 * no number is printed, so this reads as a word cloud of what people talked
 * about rather than as a result. Regenerate from a fresh export before the
 * real results go up.
 */
export const FALCON_TOP_GAMES: { name: string; count: number }[] = [
  { name: 'Grand Theft Auto VI', count: 41 },
  { name: 'Resident Evil Requiem', count: 14 },
  { name: 'The Blood of Dawnwalker', count: 12 },
  { name: 'Pragmata', count: 9 },
  { name: 'Baldur\'s Gate 3', count: 8 },
  { name: '007 First Light', count: 7 },
  { name: 'Phantom Blade Zero', count: 6 },
  { name: 'Control Resonant', count: 5 },
  { name: 'Star Wars Zero Company', count: 5 },
  { name: 'God of War: Laufey', count: 5 },
  { name: 'The Witcher 3: Wild Hunt', count: 5 },
  { name: 'Silent Hill: Townfall', count: 4 },
  { name: 'Crimson Desert', count: 4 },
  { name: 'Star Wars: Galactic Racer', count: 4 },
  { name: 'Onimusha: Way of the Sword', count: 4 },
  { name: 'The Legend of Zelda: Ocarina of Time Remake', count: 4 },
  { name: 'Resident Evil Veronica', count: 4 },
  { name: 'Tomb Raider: Legacy of Atlantis', count: 4 },
  { name: 'Lego Batman: Legacy of the Dark Knight', count: 4 },
  { name: 'Clair Obscur: Expedition 33', count: 4 },
  { name: 'Assassin\'s Creed Black Flag Resynced', count: 3 },
  { name: 'World of Warcraft Forever', count: 3 },
  { name: 'Fable', count: 3 },
  { name: 'Metro 2039', count: 3 },
  { name: 'Alien: Isolation 2', count: 3 },
  { name: 'Silent Hill 2', count: 3 },
];
