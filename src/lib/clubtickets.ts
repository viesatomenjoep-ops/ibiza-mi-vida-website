import { stripHtml, cleanHtml } from './html-utils';
import { ibizaTonight } from './date-label';
import { fixImageCase, isBlankCover } from './blank-covers';
import { LOCALES } from './seo';

/**
 * De ClubTickets-affiliate-API, als functie en niet als constante.
 *
 * De sleutel stond hier als letterlijke string in een publieke repo, en
 * daarmee ook in `scripts/sync-clubtickets.mjs` en in een dood tweede
 * syncscript. Hij komt nu uit `CLUBTICKETS_API_KEY` (Vercel + GitHub Actions);
 * zie `.env.example`.
 *
 * Waarom een functie en geen `export const BASE_URL`: dit bestand wordt ook
 * door clientcomponenten geïmporteerd (voor de types en de losse helpers).
 * Een template-string op moduleniveau zou in de clientbundel verdampen tot
 * `.../undefined/get` — een URL die er echt uitziet en nooit werkt. Als
 * functie valt er niets te verdampen: zonder sleutel komt er `null` uit, en
 * dat is een stand die de aanroeper moet afhandelen.
 *
 * `NEXT_PUBLIC_` staat er bewust NIET voor. Deze sleutel hoort nooit in de
 * browser; alles wat hem gebruikt draait server-side.
 */
export function affiliateApiUrl(path = ''): string | null {
  const key = process.env.CLUBTICKETS_API_KEY;
  if (!key) return null;
  return `https://affiliates.clubtickets.com/api/affiliate/${key}/get${path}`;
}

// Afgeleid van de sitetalen, niet los daarvan: de bestanden waar dit tegen
// controleert (clubtickets_{nl,en,de,es,fr}.json) genereren we zelf, één per
// taal die de site kent. Een eigen lijst hier zou stilzwijgend uiteenlopen.
const SUPPORTED_LOCALES = LOCALES;

// PERF: load only the requested locale, on demand. Static top-level imports of
// all five ~8.5MB JSON files (≈42MB) bloated the server bundle and cold starts.
// Dynamic import() lets webpack split each locale into its own chunk that is
// loaded (and parsed) only when that language is actually requested.
async function importLocale(locale: string): Promise<any> {
  switch (locale) {
    case 'nl': return (await import('@/data/clubtickets_nl.json')).default;
    case 'de': return (await import('@/data/clubtickets_de.json')).default;
    case 'es': return (await import('@/data/clubtickets_es.json')).default;
    case 'fr': return (await import('@/data/clubtickets_fr.json')).default;
    default:   return (await import('@/data/clubtickets_en.json')).default;
  }
}

export interface CTType {
  id: number;
  slug: string;
  name: string;
}

export interface CTVenueEvent {
  id: number;
  name: string;
  slug: string;
  affLink: string;
  apiEndpoint?: string;
  description?: string;
  requirements?: string;
  startAt?: string;
  startAtNextDay?: boolean;
  endIsDefined?: boolean;
  endAt?: string;
  endAtNextDay?: boolean;
  logo?: string;
  cover?: string;
  whitelogo?: string;
  dates?: CTEventDate[];
}

export interface CTVenue {
  id: number;
  name: string;
  slug: string;
  description: string;
  cleanDescription?: string;
  picture: string;
  cover: string;
  whitelogo: string;
  isDayClub: boolean;
  type: CTType;
  activeEvents: number;
  affLink: string;
  apiEndpoint?: string;
  events: CTVenueEvent[];
}

export interface CTEventDate {
  id: number;
  name: string;
  date: string;
  lineUp: string;
  prices: string;
  affLink: string;
  // Enhanced properties added by sync script:
  eventName?: string;
  eventSlug?: string;
  venueName?: string;
  venueSlug?: string;
  venueCover?: string;
  venueLogo?: string;
  eventCover?: string;
  eventLogo?: string;
  eventId?: number;
  venueId?: number;
}

export interface CTEvent {
  id: number;
  name: string;
  slug: string;
  description: string;
  requirements: string;
  startAt: string;
  startAtNextDay: boolean;
  endIsDefined: boolean;
  endAt: string;
  endAtNextDay: boolean;
  logo: string;
  cover: string;
  whitelogo: string;
  affLink: string;
  apiEndpoint?: string;
  venue: {
    id: number;
    name: string;
    slug: string;
    affLink: string;
    apiEndpoint?: string;
  };
  type: CTType;
  dates: CTEventDate[];
  venueName?: string;
  venueSlug?: string;
  venueCover?: string;
  venueLogo?: string;
  venueId?: number;
}

export interface CTArtist {
  id: number;
  name: string;
  slug: string;
  image: string;
  venueName: string;
  venueSlug: string;
  href: string;
}

export interface ClubTicketsData {
  venues: CTVenue[];
  events: CTEvent[];
  dates: CTEventDate[];
  artists: CTArtist[];
  lastUpdated: string;
}

let cachedData: Record<string, ClubTicketsData> = {};



async function loadData(locale: string = 'en'): Promise<ClubTicketsData> {
  const normLocale = (SUPPORTED_LOCALES as readonly string[]).includes(locale) ? locale : 'en';
  if (cachedData[normLocale]) return cachedData[normLocale];
  try {
    // OPTIMIZATION: Do not deep clone the 8.5MB JSON data.
    // Mutate the imported module object directly — it's only done once per Node process.
    const rawData = (await importLocale(normLocale)) as ClubTicketsData;
    
    // Clean HTML from all venues
    if (rawData.venues) {
      rawData.venues.forEach(v => {
        v.name = stripHtml(v.name);
        v.description = cleanHtml(v.description);
        v.cleanDescription = v.description;
        if (v.events) {
          v.events.forEach(e => {
            e.name = stripHtml(e.name);
            e.description = cleanHtml(e.description);
            e.requirements = cleanHtml(e.requirements);
            if (e.dates) {
              e.dates.forEach(d => {
                d.name = stripHtml(d.name);
                d.eventName = stripHtml(d.eventName);
                d.lineUp = stripHtml(d.lineUp);
              });
            }
          });
        }
      });
    }
    
    // Clean HTML from all events
    if (rawData.events) {
      rawData.events.forEach(e => {
        e.name = stripHtml(e.name);
        e.description = cleanHtml(e.description);
        e.requirements = cleanHtml(e.requirements);
        if (e.dates) {
          e.dates.forEach(d => {
            d.name = stripHtml(d.name);
            d.eventName = stripHtml(d.eventName);
            d.lineUp = stripHtml(d.lineUp);
          });
        }
      });
    }
    
    // Clean HTML from all dates directly
    if (rawData.dates) {
      rawData.dates.forEach(d => {
        d.name = stripHtml(d.name);
        d.eventName = stripHtml(d.eventName);
        d.venueName = stripHtml(d.venueName);
        d.lineUp = stripHtml(d.lineUp);
      });
    }
    
    // Clean HTML from artists
    if (rawData.artists) {
      rawData.artists.forEach(a => {
        a.name = stripHtml(a.name);
        a.venueName = stripHtml(a.venueName);
      });
    }
    
    // ── Blank placeholders, stripped once at the source ──────────────────
    // ClubTickets serves a solid-black JPEG for events that have no artwork.
    // A card rendering it looks broken, but nothing is broken: the source has
    // no picture. `pickCover()` skips them, except it was only ever wired into
    // three call sites while roughly twenty other files read these fields
    // straight — so the same black box kept resurfacing somewhere new and got
    // fixed one page at a time.
    //
    // Clearing the field here instead means every consumer, including ones
    // written later, gets clean data without having to know the problem
    // exists. Downstream `cover || logo` fallbacks then reach the next
    // candidate on their own: Swedish House Mafia, the case that exposed this,
    // has a blank eventCover and perfectly good gold artwork sitting in
    // eventLogo right behind it.
    // Twee bewerkingen in één doorloop: blanco covers eruit, en de
    // hoofdletterextensie herstellen. Die laatste geeft bij ClubTickets een
    // 403 (.JPG faalt, .jpg werkt) en liet de Formentera Cruise zonder enig
    // beeld staan. Zie fixImageCase in blank-covers.ts.
    const scrub = (o: Record<string, any> | undefined, keys: string[]) => {
      if (!o) return;
      for (const k of keys) {
        if (isBlankCover(o[k])) { o[k] = undefined; continue; }
        if (typeof o[k] === 'string') o[k] = fixImageCase(o[k]);
      }
    };
    const IMG_KEYS = ['cover', 'logo', 'picture', 'image', 'whitelogo',
                      'eventCover', 'eventLogo', 'venueCover', 'venueLogo'];
    rawData.dates?.forEach(d => scrub(d as any, IMG_KEYS));
    rawData.events?.forEach(e => scrub(e as any, IMG_KEYS));
    rawData.artists?.forEach(a => scrub(a as any, IMG_KEYS));
    rawData.venues?.forEach(v => {
      scrub(v as any, IMG_KEYS);
      // Venues carry their own nested events array, and the venue detail page
      // reads from that rather than from `dates` — which is why scrubbing only
      // the top-level collections left the black card standing on exactly the
      // pages built from a venue.
      (v as any).events?.forEach((e: any) => scrub(e, IMG_KEYS));
    });

    cachedData[normLocale] = rawData;
    return rawData;
  } catch (e) {
    console.error(`Failed to load data for locale ${locale}:`, e);
    return { venues: [], events: [], dates: [], artists: [], lastUpdated: new Date().toISOString() };
  }
}

export async function getVenues(locale: string = 'en'): Promise<CTVenue[]> {
  const data = await loadData(locale);
  return data.venues;
}

export async function getVenue(id: number, locale: string = 'en'): Promise<CTVenue | undefined> {
  const venues = await getVenues(locale);
  return venues.find(v => v.id === id);
}

export async function getVenueEvents(venueId: number, locale: string = 'en'): Promise<CTVenueEvent[]> {
  const venue = await getVenue(venueId, locale);
  return venue?.events || [];
}

export async function getEvent(eventId: number, locale: string = 'en'): Promise<CTEvent | undefined> {
  const data = await loadData(locale);
  return data.events.find(e => e.id === eventId);
}

export async function getAllEvents(locale: string = 'en'): Promise<CTEvent[]> {
  const data = await loadData(locale);
  return data.events;
}

/**
 * When the ClubTickets dataset was last synced.
 *
 * Used as a real `lastModified` in the sitemap for event and venue URLs.
 * Previously every sitemap entry claimed `new Date()`, i.e. "the entire site
 * changed just now", on every regeneration — a signal Google learns to ignore.
 * This is the actual date the underlying content changed.
 */
export async function getDataLastUpdated(locale: string = 'en'): Promise<Date | undefined> {
  const data = await loadData(locale);
  const d = data.lastUpdated ? new Date(data.lastUpdated) : undefined;
  return d && !Number.isNaN(d.getTime()) ? d : undefined;
}

export async function getAllDates(locale: string = 'en', limit?: number): Promise<CTEventDate[]> {
  const data = await loadData(locale);
  let dates = data.dates || [];
  
  // Alles vanaf de nacht die nu loopt. De ondergrens is bewust de nacht en niet
  // de kalenderdag: een clubavond staat op zijn begindatum en duurt tot een uur
  // of zes 's ochtends, dus tussen middernacht en 06:00 hoort de vorige datum er
  // nog bij. Anders valt hier al weg wat de pagina's erboven nog willen tonen.
  //
  // Hiervoor stond er `now - 24 uur` met een Date-vergelijking. Dat hield het
  // goede eind toevallig net over, maar hing aan de tijdzone van de server: op
  // een machine die niet in UTC draait schoof de grens mee. Dit is een kale
  // tekstvergelijking van twee YYYY-MM-DD's en kan niet verschuiven.
  const ondergrens = ibizaTonight();
  dates = dates.filter(d => String(d.date || '').slice(0, 10) >= ondergrens);
  
  if (limit && limit > 0) {
    dates = dates.slice(0, limit);
  }
  return dates;
}

export async function getArtists(locale: string = 'en', limit?: number): Promise<CTArtist[]> {
  const data = await loadData(locale);
  let artists = data.artists || [];
  if (limit && limit > 0) {
    artists = artists.slice(0, limit);
  }
  return artists;
}

export async function getArtist(slug: string, locale: string = 'en'): Promise<CTArtist | undefined> {
  const data = await loadData(locale);
  return data.artists?.find(a => a.slug === slug);
}

/**
 * De naam waarop een artiest in de line-ups te herkennen is.
 *
 * ClubTickets zet er van alles achter: "Carl Cox presents...", "David Guetta at
 * Ushuaïa". Voor het zoeken in line-upteksten willen we alleen het stuk ervoor.
 */
function hoofdnaam(artistName: string): string {
  return (artistName || '')
    .toLowerCase()
    .replace(/\s+presents.*$/i, '')
    .replace(/\s+at\s+ushuaïa.*$/i, '')
    .replace(/\s+at\s+hï\s+ibiza.*$/i, '')
    .replace(/\s+at\s+club.*$/i, '')
    .trim();
}

/** Hoort deze datum bij deze artiest? Eén regel, gedeeld door alles hieronder. */
function isVanArtiest(d: CTEventDate, naam: string, artistSlug?: string): boolean {
  if (d.lineUp && d.lineUp.toLowerCase().includes(naam)) return true;
  if (artistSlug && d.eventSlug === artistSlug) return true;
  if (d.eventName && d.eventName.toLowerCase().includes(naam)) return true;
  return false;
}

export async function getArtistDates(artistName: string, locale: string = 'en', artistSlug?: string): Promise<CTEventDate[]> {
  const dates = await getAllDates(locale);
  const naam = hoofdnaam(artistName);
  return dates.filter(d => isVanArtiest(d, naam, artistSlug));
}

/**
 * De slugs van artiesten die nog minstens één optreden hebben staan.
 *
 * ── Waarom dit bestaat ────────────────────────────────────────────────────
 * Een artiest zonder komende datum houdt een pagina over met een naam, een foto
 * en een Spotify-link, en verder niets. Dat is precies het soort dunne pagina
 * dat Google op "ontdekt, momenteel niet geïndexeerd" zet -- en het kost het
 * crawlbudget dat naar de eventpagina's had gemoeten.
 *
 * ── Wat dit vandaag doet: niets ───────────────────────────────────────────
 * Midden in het seizoen hebben alle 149 artiesten in de feed nog datums staan,
 * dus deze functie sluit op dit moment niemand uit. Dat is geen reden hem weg
 * te laten: zodra een residentie afloopt, verdwijnt die artiest vanzelf uit de
 * sitemap en zet zijn pagina zichzelf op noindex, zonder dat iemand eraan hoeft
 * te denken. Na de closings van oktober gaat dat om tientallen pagina's.
 *
 * (Eerlijkheidshalve: dit is gebouwd op een meting die eerst 123 lege artiesten
 * meldde. Die telling was fout -- er werd een slug doorgegeven waar een naam
 * hoort, dus werd er in de line-ups gezocht naar "carl-cox" in plaats van naar
 * "Carl Cox". Met het juiste argument hebben alle 149 datums.)
 *
 * Deze functie is de enige bron voor die scheiding: de sitemap gebruikt hem om
 * lege artiesten weg te laten, en de artiestenpagina zelf gebruikt dezelfde
 * regel om zich op noindex te zetten. Zouden die twee elk hun eigen versie
 * hebben, dan beloof je Google een pagina in de sitemap die zichzelf vervolgens
 * afwijst -- een tegenstrijdig signaal dat erger is dan allebei de kwalen.
 *
 * Eén keer alle datums laden en dan filteren; niet 149 keer getArtistDates,
 * want dat leest de hele lijst per artiest opnieuw.
 */
export async function getArtistsWithUpcomingDates(locale: string = 'en'): Promise<Set<string>> {
  const [artists, dates] = await Promise.all([getArtists(locale), getAllDates(locale)]);
  const uit = new Set<string>();
  for (const a of artists) {
    if (!a.slug) continue;
    const naam = hoofdnaam(a.name);
    if (dates.some(d => isVanArtiest(d, naam, a.slug))) uit.add(a.slug);
  }
  return uit;
}
