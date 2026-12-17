import Link from 'next/link'
import { locations, locationsByIsland } from '@/lib/locations'
import { ibizaToday } from '@/lib/date-label'
import { WHATSAPP_NUMBER } from '@/lib/whatsapp'
import type { Locale } from '@/lib/seo'

/**
 * De accommodatiekiezer — alleen de interface, nog zonder aanbieder.
 *
 * ── Waarom er geen aanbod onder staat ─────────────────────────────────────
 * Airbnb heeft sinds 2021 geen publiek affiliate- of partnerprogramma en hun
 * API is dicht; een aggregator als cozycozy haalt dat aanbod binnen via een
 * eigen overeenkomst. Zolang die er niet is, kunnen we geen accommodaties en
 * geen prijzen tonen — en verzonnen aanbod op een boekingssite is de duurste
 * soort fout die er is. Dit is dus bewust de kiezer zónder resultatenlijst.
 *
 * ── Wat hij dan wél doet ──────────────────────────────────────────────────
 * Hij eindigt niet in een doodlopende weg. Wat de bezoeker invult gaat via
 * WhatsApp naar het team op het eiland, en dat is een dienst die de site al
 * levert. Zodra er een aanbieder is aangesloten, verandert alleen wat er ónder
 * dit formulier komt te staan.
 *
 * ── Waarom het een <form method="get"> is ─────────────────────────────────
 * Geen `useState`, geen `onSubmit`, geen JavaScript. Het formulier post naar
 * zijn eigen pagina, de server leest `searchParams` en rendert de samenvatting
 * mét de WhatsApp-link erin. Zo werkt de kiezer zonder JavaScript, ziet een
 * crawler precies hetzelfde als een bezoeker, en is elke ingevulde zoekopdracht
 * een URL die je kunt delen. Dat is ook de harde regel van dit project: nooit
 * content die pas na client-side JS verschijnt.
 */

export interface StayQuery {
  place?: string
  from?: string
  to?: string
  guests?: string
}

const COPY = {
  en: {
    where: 'Where on the island', anywhere: 'Anywhere on Ibiza or Formentera',
    from: 'Check-in', to: 'Check-out', guests: 'Guests', search: 'Request availability',
    ibiza: 'Ibiza', formentera: 'Formentera',
    summaryTitle: 'Your request',
    nights: (n: number) => (n === 1 ? '1 night' : `${n} nights`),
    send: 'Send this to the team on WhatsApp',
    noProvider:
      'We do not list accommodation on the site yet, so there is no price here to quote. Simon and the team live on Ibiza and book stays by hand — send the request and you get an answer with real availability.',
    datesWrong: 'The check-out date is on or before the check-in date, so there is nothing to look up yet.',
    guestLabel: (n: number) => (n === 1 ? '1 guest' : `${n} guests`),
  },
} as const

const MAX_GUESTS = 12

/** yyyy-mm-dd, of null als het geen geldige kalenderdag is. */
function isoOrNull(value: string | undefined): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const d = new Date(`${value}T00:00:00Z`)
  return Number.isNaN(d.getTime()) ? null : value
}

/**
 * Hele nachten tussen twee kalenderdagen.
 *
 * In UTC rekenen en niet met lokale datums: een kalenderdag door een lokale
 * tijdzone halen schuift hem op een server in UTC een dag terug — dezelfde
 * reden waarom `longDate()` dat ook doet.
 */
function nightsBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`)
  const b = Date.parse(`${to}T00:00:00Z`)
  return Math.round((b - a) / 86_400_000)
}

export function StaySelector({ locale, query }: { locale: Locale; query: StayQuery }) {
  const T = COPY.en
  const today = ibizaToday()

  const place = locations.find((l) => l.slug === query.place) || null
  const from = isoOrNull(query.from)
  const to = isoOrNull(query.to)
  const guests = Math.min(Math.max(Number(query.guests) || 2, 1), MAX_GUESTS)
  const nights = from && to ? nightsBetween(from, to) : 0
  const asked = Boolean(from && to)

  // De WhatsApp-tekst wordt hier op de server samengesteld, uit precies de
  // waarden die ook zichtbaar in de samenvatting staan. Eén bron, dus het
  // bericht kan niet iets anders zeggen dan de pagina toont.
  const waText = [
    'Hi Simon, I am looking for a place to stay on Ibiza.',
    place ? `Area: ${place.name}.` : 'Area: open to suggestions.',
    from && to ? `Dates: ${from} to ${to} (${T.nights(nights)}).` : null,
    `Guests: ${guests}.`,
  ]
    .filter(Boolean)
    .join(' ')
  const waHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`

  const field = 'w-full rounded-xl border border-black/15 bg-white px-3.5 py-3 text-base font-semibold text-black outline-none focus:border-black/40'
  const label = 'mb-1.5 block text-[11px] font-black uppercase tracking-wider text-neutral-500'

  return (
    <div className="rounded-[26px] border border-black/10 bg-white p-4 shadow-sm md:p-6">
      <form method="get" className="grid grid-cols-1 gap-3 md:grid-cols-[1.4fr_1fr_1fr_0.7fr_auto] md:items-end md:gap-3">
        <div>
          <label className={label} htmlFor="stay-place">{T.where}</label>
          {/* De plaatsen komen uit src/lib/locations.ts — de 23 plekken waar de
              site al een gids over heeft. Geen tweede lijst plaatsnamen, en
              dus ook geen plaats in deze kiezer waar we niets over te zeggen
              hebben. */}
          <select id="stay-place" name="place" defaultValue={place?.slug || ''} className={field}>
            <option value="">{T.anywhere}</option>
            <optgroup label={T.ibiza}>
              {locationsByIsland('ibiza').map((l) => (
                <option key={l.slug} value={l.slug}>{l.name}</option>
              ))}
            </optgroup>
            <optgroup label={T.formentera}>
              {locationsByIsland('formentera').map((l) => (
                <option key={l.slug} value={l.slug}>{l.name}</option>
              ))}
            </optgroup>
          </select>
        </div>

        <div>
          <label className={label} htmlFor="stay-from">{T.from}</label>
          {/* `min` op vandaag-op-Ibiza en niet op de UTC-dag: tussen
              middernacht en 02:00 verschillen die twee, en dan zou de kiezer
              in dat venster gisteren aanbieden. */}
          <input id="stay-from" type="date" name="from" min={today} defaultValue={from || ''} className={field} />
        </div>

        <div>
          <label className={label} htmlFor="stay-to">{T.to}</label>
          <input id="stay-to" type="date" name="to" min={from || today} defaultValue={to || ''} className={field} />
        </div>

        <div>
          <label className={label} htmlFor="stay-guests">{T.guests}</label>
          <select id="stay-guests" name="guests" defaultValue={String(guests)} className={field}>
            {Array.from({ length: MAX_GUESTS }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="rounded-xl bg-black px-6 py-3 text-base font-black text-white transition-transform hover:scale-[1.02]"
        >
          {T.search}
        </button>
      </form>

      {asked && (
        <div className="mt-5 rounded-2xl bg-neutral-100 p-4 md:p-5">
          <h2 className="text-sm font-black uppercase tracking-wider text-neutral-600">{T.summaryTitle}</h2>
          {nights < 1 ? (
            <p className="mt-2 text-base font-semibold text-black">{T.datesWrong}</p>
          ) : (
            <>
              <p className="mt-2 text-lg font-black text-black">
                {place ? place.name : T.anywhere} · {T.nights(nights)} · {T.guestLabel(guests)}
              </p>
              <p className="mt-2 max-w-2xl text-base leading-relaxed text-neutral-700">{T.noProvider}</p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {/* Een gewone <a> en geen <Link>: wa.me is een ander domein en
                    client-side navigatie kan daar niet heen. */}
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block rounded-xl bg-[#25D366] px-5 py-3 text-base font-black text-black transition-transform hover:scale-[1.02]"
                >
                  {T.send}
                </a>
                {place && (
                  <Link href={`/${locale}/locations/${place.slug}`} className="text-base font-bold text-black underline underline-offset-4">
                    {place.name}
                  </Link>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
