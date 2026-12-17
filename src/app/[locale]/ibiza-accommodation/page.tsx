import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { StaySelector, type StayQuery } from '@/components/stays/StaySelector'
import { DEFAULT_LOCALE, LOCALES, type Locale } from '@/lib/seo'

/**
 * Accommodatiekiezer — GEPUBLICEERD: NEE.
 *
 * Deze route bestaat zodat de kiezer te bekijken en te beoordelen valt, maar
 * ze is met opzet nog niet gepubliceerd:
 *
 *   • `robots: noindex, nofollow`
 *   • geen `RouteKey` in src/lib/route-slugs.ts, dus geen hreflang
 *   • niet in src/app/sitemap.ts
 *   • niet in src/app/llms.txt/route.ts
 *   • geen interne links, niet in het menu, niet in de footer
 *   • alleen /en — Engels is de primaire taal; vertalen heeft pas zin als de
 *     pagina echt iets te bieden heeft
 *
 * Waarom: er is nog geen aanbieder aangesloten, dus er staat geen aanbod en
 * geen prijs op. Een pagina die aankondigt dat het aanbod "binnenkort" komt,
 * publiceren we niet — dat is dunne inhoud die wél gecrawld wordt en de
 * bezoeker een doodlopende weg geeft. Dat is hier eerder misgegaan met
 * /car-scooter-rental en /drink-packages, en het is dezelfde reden dat
 * /restaurants 404't zolang die data leeg is.
 *
 * Publiceren is dus nooit alleen deze robots-regel omzetten. In dezelfde
 * commit gaan mee: route-slugs + ROUTE_LOCALES, sitemap, content-dates,
 * llms.txt, de interne links en de vertalingen.
 */
export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Accommodation selector (preview)',
  robots: { index: false, follow: false },
}

export default function AccommodationPage({
  params,
  searchParams,
}: {
  params: { locale: string }
  searchParams: StayQuery
}) {
  // Eén taal zolang de pagina niet gepubliceerd is. Een andere taal krijgt een
  // 404 in plaats van een half vertaalde pagina.
  if (params.locale !== DEFAULT_LOCALE) notFound()
  const locale = (LOCALES as readonly string[]).includes(params.locale)
    ? (params.locale as Locale)
    : DEFAULT_LOCALE

  return (
    <main className="min-h-screen bg-white pb-24 pt-[calc(var(--nav-h)+2rem)]">
      <div className="mx-auto max-w-5xl px-4 md:px-8">
        <p className="mb-3 inline-block rounded-full bg-black px-3 py-1 text-[11px] font-black uppercase tracking-wider text-white">
          Preview — not published
        </p>
        <h1 className="font-serif text-3xl font-black leading-tight tracking-tight text-black md:text-5xl">
          Where to stay on Ibiza
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-neutral-700">
          Pick an area, your dates and how many of you there are. The team lives on
          the island and books stays by hand, so you get an answer with real
          availability instead of a list of everything.
        </p>

        <div className="mt-8">
          <StaySelector locale={locale} query={searchParams} />
        </div>
      </div>
    </main>
  )
}
