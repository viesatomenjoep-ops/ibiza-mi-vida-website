import { optImg } from '@/lib/img'

/**
 * De eventplaat uit de ClubTickets-feed, zo scherp als de bron toelaat.
 *
 * Waarom dit een eigen component is en geen `<Image>` of een kale `<img>`:
 *
 * 1. De flyers in de feed zijn klein en hun formaat verschilt per event.
 *    Gemeten over de feed: 366x366, 896x256, 960x622, 1000x557, 1080x1200,
 *    1200x806, 1364x768, 1500x1000, 1600x1067. Er is dus geen verhouding en
 *    geen breedte om op te ontwerpen.
 *
 * 2. Next' beeldoptimalisatie schaalt nooit op. `?w=1920` en `?w=3840` leveren
 *    op een bron van 896 pixels allebei 896 pixels terug (gemeten). Een groter
 *    `w=` vragen maakt een plaat dus niet scherper; het enige wat onscherpte
 *    veroorzaakt is hém gróter tekenen dan hij is. Daarom bepaalt de plaat hier
 *    haar eigen maat (`w-auto` in een `w-fit`-wikkel): omlaag schalen is altijd
 *    scherp, omhoog nooit.
 *
 * 3. Geen `srcset` met `w`-descriptors. Die descriptor is een belofte over de
 *    breedte van het bestand, en wij weten die breedte niet -- we vragen 1200
 *    en krijgen misschien 896. De browser rekent zijn lay-outbreedte uit die
 *    belofte, dus een onjuiste descriptor verandert hoe groot de plaat op het
 *    scherm staat, en per apparaat anders. Een `<source>` met één URL zonder
 *    descriptor heeft per definitie dichtheid 1: wat je krijgt is wat je ziet.
 *    De keuze loopt daarom via `media` (schermbreedte) en niet via dichtheid.
 */

// Een telefoon van 414 CSS-pixels op een 2x-scherm vraagt 828 echte pixels.
// Dat is de bovengrens voor mobiel; alles daarboven is bytes die niemand ziet
// (de grootste cover in de feed weegt op 1920 breed 221 kB, op 828 breed 60).
const MOBILE_WIDTH = 828
// Boven de 768px is de plaat hooguit 880 CSS breed, dus op een 2x-scherm 1760.
// 1920 is de eerstvolgende maat die Next' optimalisatie accepteert; is de bron
// kleiner, dan krijgen we gewoon de bron.
const DESKTOP_WIDTH = 1920
// 90 in plaats van de standaard 75: bij bronnen die al klein zijn kost een
// zuinige her-codering zichtbaar detail in fijne letters, en het verschil is
// een paar tientallen kB op een beeld dat de pagina draagt.
const QUALITY = 90

type Props = {
  src: string
  alt: string
  /** Staat de plaat boven de vouw? Dan eager laden; dit is het LCP-element. */
  priority?: boolean
  className?: string
}

export function PosterImage({ src, alt, priority = false, className = '' }: Props) {
  if (!src) return null
  return (
    // `contents`: het <picture>-element verdwijnt uit de lay-out, zodat de
    // `w-fit`-wikkel eromheen de <img> meet en niet een inline-regel met
    // descenderruimte eronder.
    <picture className="contents">
      <source media="(min-width: 768px)" srcSet={optImg(src, DESKTOP_WIDTH, QUALITY)} />
      {/* eslint-disable-next-line @next/next/no-img-element -- next/image vraagt
          om vaste afmetingen of `fill`; hier is de hele bedoeling juist dat het
          beeld zijn eigen maat bepaalt. */}
      <img
        src={optImg(src, MOBILE_WIDTH, QUALITY)}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        className={className}
      />
    </picture>
  )
}
