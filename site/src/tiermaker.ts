/**
 * Tiermaker — drag a pool of games into ranked tiers.
 *
 * ── Where the games come from ────────────────────────────────────────────
 * The site is static (no Worker code — see wrangler.jsonc), so there is no
 * server of ours to proxy a search through and nowhere to hide an API key.
 * The VideoGamesCritic API is usable precisely because it needs neither: it
 * sends `Access-Control-Allow-Origin: *`, so the page calls it straight from
 * the visitor's browser.
 *
 * That also fixes the rate limit in our favour. Anonymous calls are capped at
 * 60 an hour *per address*, and the address is the visitor's own, not ours, so
 * the budget is per person rather than shared across everyone on the site. No
 * key is sent; adding one would mean shipping it in the page source, where it
 * would be neither secret nor ours for long.
 *
 * Cover art is hotlinked rather than committed, unlike the ajánló capsules.
 * There is no build step that could know which games someone will search for,
 * and the art is only ever shown inside this tool.
 *
 * ── Attribution ──────────────────────────────────────────────────────────
 * VGC's terms require "Powered by VideoGamesCritic" wherever a number from the
 * API is shown. This page shows cover art and names rather than scores, but
 * the credit and the per-game links are rendered anyway: we are using their
 * index and their images, and the link costs nothing.
 */

/** Search endpoint. No key: see the note above. */
export const VGC_API = 'https://videogamescritic.com/api/v1';
export const VGC_SITE = 'https://videogamescritic.com';
export const VGC_CREDIT = 'Powered by VideoGamesCritic';

/** localStorage key. Bump the suffix if the stored shape ever changes. */
export const TM_STORAGE_KEY = 'pp-tiermaker-v1';

/** Hungarian, to match the rest of the site. */
export const TM_TITLE = 'Tiermaker';
export const TM_LEAD =
  'Keress rá a játékokra, húzd őket a sorokba, és rakd össze a saját rangsorod. ' +
  'A böngésződ megjegyzi, hol tartottál.';

export interface TierDef {
  /** Stable id, used as the drop-target key. */
  id: string;
  label: string;
  /** Row colour. The classic tier-list ramp, red through green. */
  color: string;
}

/**
 * The default rows. Five tiers, S down to D, in the usual colours.
 *
 * Deliberately not a hard limit: the page can add, rename, recolour and remove
 * rows, and whatever the visitor ends up with is what gets stored. This is
 * only the starting point, and the Reset button comes back here.
 */
export const DEFAULT_TIERS: TierDef[] = [
  { id: 's', label: 'S', color: '#FF7F7F' },
  { id: 'a', label: 'A', color: '#FFBF7F' },
  { id: 'b', label: 'B', color: '#FFDF7F' },
  { id: 'c', label: 'C', color: '#FFFF7F' },
  { id: 'd', label: 'D', color: '#BFFF7F' },
];

/**
 * Colours handed to each newly added row, continuing the ramp past D into the
 * blues. Cycles once exhausted, which is fine: by then the list is long enough
 * that two rows sharing a colour is the least of its problems.
 */
export const TM_EXTRA_COLORS = [
  '#7FFF7F',
  '#7FFFBF',
  '#7FFFFF',
  '#7FBFFF',
  '#BFA6FF',
  '#FF9FE4',
];

/** A game once it is in the pool or a tier. */
export interface TierGame {
  id: number;
  name: string;
  /** Portrait box art, already absolute. Empty when the API had none. */
  cover: string;
  /** Release year as a string, or '' when unknown. */
  year: string;
  platforms: string[];
  /** The game's page on VGC, for attribution. */
  url: string;
}
