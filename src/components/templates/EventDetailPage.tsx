import Image from 'next/image'
import Link from 'next/link'
import { MapPin, ArrowLeft, Check, Info, Camera, HelpCircle, Ticket, Clock, Music, Sparkles, Navigation, AlertCircle, Utensils, Anchor, Waves } from 'lucide-react'
import { AnimatedSection } from '@/components/ui/AnimatedSection'
import { EventCheckoutButton } from './EventCheckoutButton'
import type { EventStatus } from '@/lib/clubtickets-live'
import { GoogleRatingLine } from '@/components/reviews/GoogleRatingLine'
import type { Locale } from '@/lib/seo'
import { CTVenue, CTEventDate } from '@/lib/clubtickets'
import { EventDatePicker, PickerLabels } from './EventDatePicker'
import { ibizaTonight } from '@/lib/date-label'
import { VenueLocationMap } from '@/components/ui/VenueLocationMap'
import { BackButton } from '@/components/ui/BackButton'
import { PosterImage } from '@/components/ui/PosterImage'
import { ScrollCue } from '@/components/ui/ScrollCue'
import { stripHtml } from '@/lib/html-utils'
import { parseCTDescription } from '@/lib/ct-description'
import { EventSchema } from '@/components/seo/EventSchema'
import { FaqJsonLd } from '@/components/seo/FaqJsonLd'
import { BreadcrumbJsonLd, homeLabel } from '@/components/seo/BreadcrumbJsonLd'
import { SITE_URL } from '@/lib/seo'

import en from '@/dictionaries/en.json'
import nl from '@/dictionaries/nl.json'
import es from '@/dictionaries/es.json'
import de from '@/dictionaries/de.json'
import fr from '@/dictionaries/fr.json'

const dicts: Record<string, any> = { en, nl, es, de, fr }

// ── Local i18n for the enriched sections + FAQ ──────────────────────────────────
interface FaqCtx {
  event: string;
  venue: string;
  datesText: string;
  timeText: string;
  lineupText: string;
}
interface EventLabels {
  aboutTitle: (e: string) => string;
  importantTitle: string;
  galleryTitle: string;
  locationTitle: string;
  faqKicker: string;
  faqTitle: (e: string) => string;
  faqs: (c: FaqCtx) => { q: string; a: string }[];
}

const EVENT_I18N: Record<string, EventLabels> = {
  en: {
    aboutTitle: (e) => `About ${e}`,
    importantTitle: 'Important information',
    galleryTitle: 'Gallery',
    locationTitle: 'Location',
    faqKicker: 'Good to know',
    faqTitle: (e) => `FAQs — ${e}`,
    faqs: (c) => [
      { q: `How do I get to ${c.event} at ${c.venue}?`, a: `${c.venue} is located on the island of Ibiza. Check the interactive map below for the exact spot and the best route from your hotel — by taxi, bus or car.` },
      { q: `What are the dates and times for ${c.event}?`, a: `${c.datesText} ${c.timeText} We recommend arriving a little early to avoid queues at the entrance.` },
      { q: `What is the age requirement for ${c.event}?`, a: `Most events in Ibiza operate an 18+ policy. Always bring a valid ID or passport with you.` },
      { q: `What can I expect at ${c.event}?`, a: c.lineupText ? `Expect ${c.lineupText}. The full programme for each date is listed above.` : `A carefully curated experience — see the description and the dates above for the full details.` },
      { q: `What is the dress code for ${c.event}?`, a: `Smart-casual is a safe choice. Comfortable footwear is recommended; some nights apply a stricter door policy.` },
      { q: `How much does it cost?`, a: `Prices per date are shown above and may vary by demand. Booking early is the best way to secure the lowest price.` },
      { q: `Can I book VIP or a private option for ${c.event}?`, a: `VIP tickets, tables and private options are often available. Message us and we'll arrange the best spot for your group.` },
      { q: `Any tips for ${c.event}?`, a: `Book in advance — popular dates sell out fast. Arrive early, stay hydrated, and keep your ticket and ID ready at the door.` },
    ],
  },
  nl: {
    aboutTitle: (e) => `Over ${e}`,
    importantTitle: 'Belangrijke informatie',
    galleryTitle: 'Galerij',
    locationTitle: 'Locatie',
    faqKicker: 'Goed om te weten',
    faqTitle: (e) => `Veelgestelde vragen — ${e}`,
    faqs: (c) => [
      { q: `Hoe kom ik bij ${c.event} in ${c.venue}?`, a: `${c.venue} ligt op het eiland Ibiza. Bekijk de interactieve kaart hieronder voor de exacte locatie en de beste route vanaf je hotel — met taxi, bus of auto.` },
      { q: `Wat zijn de data en tijden van ${c.event}?`, a: `${c.datesText} ${c.timeText} We raden aan om iets eerder te komen om wachtrijen bij de ingang te vermijden.` },
      { q: `Wat is de leeftijdsgrens voor ${c.event}?`, a: `De meeste events op Ibiza hanteren een 18+ beleid. Neem altijd een geldig ID of paspoort mee.` },
      { q: `Wat kan ik verwachten bij ${c.event}?`, a: c.lineupText ? `Verwacht ${c.lineupText}. Het volledige programma per datum staat hierboven.` : `Een zorgvuldig samengestelde ervaring — bekijk de beschrijving en de data hierboven voor alle details.` },
      { q: `Wat is de dresscode voor ${c.event}?`, a: `Smart-casual is een veilige keuze. Comfortabele schoenen worden aangeraden; sommige avonden hanteren een strenger deurbeleid.` },
      { q: `Hoeveel kost het?`, a: `De prijzen per datum staan hierboven en kunnen variëren op basis van vraag. Vroeg boeken is de beste manier om de laagste prijs te krijgen.` },
      { q: `Kan ik VIP of een privé-optie boeken voor ${c.event}?`, a: `VIP-tickets, tafels en privé-opties zijn vaak beschikbaar. Stuur ons een bericht en we regelen de beste plek voor je groep.` },
      { q: `Nog tips voor ${c.event}?`, a: `Boek op tijd — populaire data zijn snel uitverkocht. Kom vroeg, blijf gehydrateerd en houd je ticket en ID klaar bij de deur.` },
    ],
  },
  de: {
    aboutTitle: (e) => `Über ${e}`,
    importantTitle: 'Wichtige Informationen',
    galleryTitle: 'Galerie',
    locationTitle: 'Lage',
    faqKicker: 'Gut zu wissen',
    faqTitle: (e) => `FAQs — ${e}`,
    faqs: (c) => [
      { q: `Wie komme ich zu ${c.event} im ${c.venue}?`, a: `${c.venue} befindet sich auf der Insel Ibiza. Sehen Sie sich die interaktive Karte unten für den genauen Standort und die beste Route von Ihrem Hotel an — per Taxi, Bus oder Auto.` },
      { q: `Was sind die Termine und Zeiten für ${c.event}?`, a: `${c.datesText} ${c.timeText} Wir empfehlen, etwas früher zu kommen, um Warteschlangen am Eingang zu vermeiden.` },
      { q: `Welche Altersvoraussetzung gilt für ${c.event}?`, a: `Die meisten Events auf Ibiza haben eine 18+-Regelung. Bringen Sie immer einen gültigen Ausweis oder Reisepass mit.` },
      { q: `Was kann ich bei ${c.event} erwarten?`, a: c.lineupText ? `Erwarten Sie ${c.lineupText}. Das vollständige Programm pro Termin finden Sie oben.` : `Ein sorgfältig kuratiertes Erlebnis — Details finden Sie in der Beschreibung und den Terminen oben.` },
      { q: `Was ist der Dresscode für ${c.event}?`, a: `Smart-Casual ist eine sichere Wahl. Bequemes Schuhwerk wird empfohlen; an manchen Abenden gilt eine strengere Einlasspolitik.` },
      { q: `Wie viel kostet es?`, a: `Die Preise pro Termin sind oben angegeben und können je nach Nachfrage variieren. Frühzeitig buchen sichert den besten Preis.` },
      { q: `Kann ich VIP oder eine private Option für ${c.event} buchen?`, a: `VIP-Tickets, Tische und private Optionen sind oft verfügbar. Schreiben Sie uns und wir organisieren den besten Platz für Ihre Gruppe.` },
      { q: `Tipps für ${c.event}?`, a: `Buchen Sie im Voraus — beliebte Termine sind schnell ausverkauft. Kommen Sie früh, trinken Sie ausreichend und halten Sie Ticket und Ausweis am Eingang bereit.` },
    ],
  },
  es: {
    aboutTitle: (e) => `Sobre ${e}`,
    importantTitle: 'Información importante',
    galleryTitle: 'Galería',
    locationTitle: 'Ubicación',
    faqKicker: 'Bueno saberlo',
    faqTitle: (e) => `Preguntas frecuentes — ${e}`,
    faqs: (c) => [
      { q: `¿Cómo llego a ${c.event} en ${c.venue}?`, a: `${c.venue} se encuentra en la isla de Ibiza. Consulta el mapa interactivo de abajo para ver la ubicación exacta y la mejor ruta desde tu hotel — en taxi, autobús o coche.` },
      { q: `¿Cuáles son las fechas y horarios de ${c.event}?`, a: `${c.datesText} ${c.timeText} Recomendamos llegar un poco antes para evitar colas en la entrada.` },
      { q: `¿Cuál es el requisito de edad para ${c.event}?`, a: `La mayoría de los eventos en Ibiza aplican una política de +18. Lleva siempre un documento de identidad o pasaporte válido.` },
      { q: `¿Qué puedo esperar en ${c.event}?`, a: c.lineupText ? `Espera ${c.lineupText}. El programa completo por fecha aparece arriba.` : `Una experiencia cuidadosamente seleccionada — consulta la descripción y las fechas de arriba para todos los detalles.` },
      { q: `¿Cuál es el código de vestimenta para ${c.event}?`, a: `El estilo smart-casual es una opción segura. Se recomienda calzado cómodo; algunas noches aplican una política de acceso más estricta.` },
      { q: `¿Cuánto cuesta?`, a: `Los precios por fecha se muestran arriba y pueden variar según la demanda. Reservar con antelación es la mejor forma de conseguir el mejor precio.` },
      { q: `¿Puedo reservar VIP o una opción privada para ${c.event}?`, a: `A menudo hay entradas VIP, mesas y opciones privadas disponibles. Escríbenos y organizaremos el mejor sitio para tu grupo.` },
      { q: `¿Algún consejo para ${c.event}?`, a: `Reserva con antelación — las fechas populares se agotan rápido. Llega temprano, mantente hidratado y ten a mano tu entrada e identificación en la puerta.` },
    ],
  },
  fr: {
    aboutTitle: (e) => `À propos de ${e}`,
    importantTitle: 'Informations importantes',
    galleryTitle: 'Galerie',
    locationTitle: 'Emplacement',
    faqKicker: 'Bon à savoir',
    faqTitle: (e) => `FAQ — ${e}`,
    faqs: (c) => [
      { q: `Comment se rendre à ${c.event} au ${c.venue} ?`, a: `${c.venue} se situe sur l'île d'Ibiza. Consultez la carte interactive ci-dessous pour l'emplacement exact et le meilleur itinéraire depuis votre hôtel — en taxi, bus ou voiture.` },
      { q: `Quelles sont les dates et horaires de ${c.event} ?`, a: `${c.datesText} ${c.timeText} Nous vous recommandons d'arriver un peu en avance pour éviter les files d'attente à l'entrée.` },
      { q: `Quel est l'âge requis pour ${c.event} ?`, a: `La plupart des événements à Ibiza appliquent une politique +18. Munissez-vous toujours d'une pièce d'identité ou d'un passeport valide.` },
      { q: `À quoi puis-je m'attendre à ${c.event} ?`, a: c.lineupText ? `Attendez-vous à ${c.lineupText}. Le programme complet par date est indiqué ci-dessus.` : `Une expérience soigneusement sélectionnée — consultez la description et les dates ci-dessus pour tous les détails.` },
      { q: `Quel est le code vestimentaire pour ${c.event} ?`, a: `Le style smart-casual est un choix sûr. Des chaussures confortables sont recommandées ; certaines soirées appliquent une politique d'entrée plus stricte.` },
      { q: `Combien ça coûte ?`, a: `Les prix par date sont indiqués ci-dessus et peuvent varier selon la demande. Réserver tôt est le meilleur moyen d'obtenir le meilleur prix.` },
      { q: `Puis-je réserver une option VIP ou privée pour ${c.event} ?`, a: `Des billets VIP, des tables et des options privées sont souvent disponibles. Écrivez-nous et nous organiserons le meilleur emplacement pour votre groupe.` },
      { q: `Des conseils pour ${c.event} ?`, a: `Réservez à l'avance — les dates populaires se vendent vite. Arrivez tôt, restez hydraté et gardez votre billet et votre pièce d'identité prêts à l'entrée.` },
    ],
  },
}

// Labels for the collapsible Line-up / Times sections
const SECTION_I18N: Record<string, { lineup: string; times: string; doors: string; closes: string; noTimes: string; noLineup: string }> = {
  en: { lineup: 'Line-up', times: 'Times', doors: 'Doors open', closes: 'Closes', noTimes: 'Exact times are announced closer to the date.', noLineup: 'The full line-up is announced closer to the date.' },
  nl: { lineup: 'Line-up', times: 'Tijden', doors: 'Deuren open', closes: 'Sluit', noTimes: 'De exacte tijden worden dichter bij de datum bekendgemaakt.', noLineup: 'De volledige line-up wordt dichter bij de datum bekendgemaakt.' },
  de: { lineup: 'Line-up', times: 'Zeiten', doors: 'Einlass', closes: 'Ende', noTimes: 'Die genauen Zeiten werden näher am Termin bekannt gegeben.', noLineup: 'Das vollständige Line-up wird näher am Termin bekannt gegeben.' },
  es: { lineup: 'Line-up', times: 'Horarios', doors: 'Apertura', closes: 'Cierre', noTimes: 'Los horarios exactos se anuncian más cerca de la fecha.', noLineup: 'El line-up completo se anuncia más cerca de la fecha.' },
  fr: { lineup: 'Line-up', times: 'Horaires', doors: 'Ouverture', closes: 'Fermeture', noTimes: 'Les horaires exacts sont annoncés à l’approche de la date.', noLineup: 'Le line-up complet est annoncé à l’approche de la date.' },
}

const BCP: Record<string, string> = { en: 'en-GB', nl: 'nl-NL', de: 'de-DE', es: 'es-ES', fr: 'fr-FR' }

// Labels for the calendar date-picker (day/week/month selector + tiles)
const PICKER_I18N: Record<string, PickerLabels> = {
  en: { day: 'Day', week: 'Week', month: 'Month', year: 'Year', wholeWeek: 'All week', wholeMonth: 'All month', price: 'Price', available: 'Price shown at checkout', noDates: 'No dates for this selection.', today: 'Today', tomorrow: 'Tomorrow' },
  nl: { day: 'Dag', week: 'Week', month: 'Maand', year: 'Jaar', wholeWeek: 'Hele week', wholeMonth: 'Hele maand', price: 'Prijs', available: 'Prijs bij het afrekenen', noDates: 'Geen data voor deze selectie.', today: 'Vandaag', tomorrow: 'Morgen' },
  de: { day: 'Tag', week: 'Woche', month: 'Monat', year: 'Jahr', wholeWeek: 'Ganze Woche', wholeMonth: 'Ganzer Monat', price: 'Preis', available: 'Preis beim Checkout', noDates: 'Keine Termine für diese Auswahl.', today: 'Heute', tomorrow: 'Morgen' },
  es: { day: 'Día', week: 'Semana', month: 'Mes', year: 'Año', wholeWeek: 'Toda la semana', wholeMonth: 'Todo el mes', price: 'Precio', available: 'Precio al finalizar la compra', noDates: 'No hay fechas para esta selección.', today: 'Hoy', tomorrow: 'Mañana' },
  fr: { day: 'Jour', week: 'Semaine', month: 'Mois', year: 'Année', wholeWeek: 'Toute la semaine', wholeMonth: 'Tout le mois', price: 'Prix', available: 'Prix affiché au paiement', noDates: 'Aucune date pour cette sélection.', today: "Aujourd'hui", tomorrow: 'Demain' },
}

/** Turn the API "requirements" HTML into a clean list of bullet points. */
function parseImportant(html?: string): string[] {
  if (!html) return [];
  const withBreaks = html
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n');
  return withBreaks
    .split('\n')
    .map(line => stripHtml(line).replace(/^[-•·]\s*/, '').trim())
    .filter(line => line.length > 1 && !/^-+$/.test(line) && line.toUpperCase() !== 'IMPORTANT:' && line.toUpperCase() !== 'IMPORTANT');
}

// Labels for the itinerary / highlights blocks (section titles themselves come localized from CT)
const ROUTE_I18N: Record<string, { itinerary: string; highlights: string }> = {
  en: { itinerary: 'Itinerary', highlights: 'Highlights' },
  nl: { itinerary: 'Routebeschrijving', highlights: 'Hoogtepunten' },
  de: { itinerary: 'Routenverlauf', highlights: 'Highlights' },
  es: { itinerary: 'Itinerario', highlights: 'Destacados' },
  fr: { itinerary: 'Itinéraire', highlights: 'Points forts' },
}

/** Pick a fitting icon for a CT section title (multilingual keyword match). */
function sectionIcon(title: string) {
  const t = title.toLowerCase()
  if (/includ|inclu|inbegrep|enthalt|incluso/.test(t)) return Sparkles
  if (/meeting|point|punto|treffpunkt|ontmoet|rendez|encuentro|lieu/.test(t)) return MapPin
  if (/check|depart|salida|abfahrt|vertrek|départ|return|regres|retour|rückkehr/.test(t)) return Clock
  if (/itinerar|route|ruta|verlauf/.test(t)) return Navigation
  if (/ticket|tipo|type|typ|billet|entrada/.test(t)) return Ticket
  if (/import|belangrijk|wichtig|importante/.test(t)) return AlertCircle
  if (/food|lunch|comida|essen|eten|repas|drink|bar|beverage/.test(t)) return Utensils
  if (/boat|barco|boot|bateau|schiff|cruise|sail|navega/.test(t)) return Anchor
  if (/swim|beach|playa|strand|plage|water|agua/.test(t)) return Waves
  return Check
}

interface EventDetailPageProps {
  club: CTVenue;
  eventDates: CTEventDate[];
  /**
   * De datum waarop de bezoeker klikte (yyyy-MM-dd), als die uit de lijst
   * kwam waar hij vandaan komt. Bepaalt welke avond deze pagina toont: de
   * line-up, de ticketlink en de voorgeselecteerde dag in de kiezer.
   */
  selectedDate?: string;
  /** Actuele stand bij ClubTickets voor de gekozen avond; zie clubtickets-live.ts. */
  live?: { status: EventStatus; price: string | null };
  /** Echte Google-beoordeling, of niets. Zie google-reviews.ts. */
  rating?: { rating: number; total: number; url: string } | null;
  eventSlug: string;
  locale: string;
  basePath: string; // e.g. "tours", "activities"
}

export function EventDetailPage({ club, eventDates, eventSlug, locale, basePath, selectedDate, live, rating }: EventDetailPageProps) {
  const eventDetail = club.events?.find(e => e.slug === eventSlug)
  const t = dicts[locale] || dicts['en']
  const T = EVENT_I18N[locale] || EVENT_I18N.en
  const S = SECTION_I18N[locale] || SECTION_I18N.en
  const bcp = BCP[locale] || 'en-GB'
  const checkoutLabel = ({ en: 'Checkout', nl: 'Afrekenen', de: 'Zur Kasse', es: 'Finalizar compra', fr: 'Commander' } as Record<string, string>)[locale] || 'Checkout'

  /**
   * Melding boven de knop, als ClubTickets iets anders zegt dan onze
   * momentopname.
   *
   * De knop blijft altijd staan. Bij uitverkocht kan er teruggave komen en bij
   * een verplaatste avond staat op de clubpagina wat er in de plaats komt --
   * iemand die dat wil proberen de weg afsnijden levert niets op behalve een
   * doodlopende pagina.
   */
  const MELDING: Record<string, Record<string, string>> = {
    soldout: {
      nl: 'Uitverkocht — er zijn nu geen kaarten meer beschikbaar',
      en: 'Sold out — no tickets available right now',
      de: 'Ausverkauft — derzeit keine Tickets verfügbar',
      es: 'Agotado — ahora mismo no hay entradas',
      fr: 'Complet — aucun billet disponible pour le moment',
    },
    notonsale: {
      nl: 'Nog niet in de verkoop',
      en: 'Not on sale yet',
      de: 'Noch nicht im Verkauf',
      es: 'Aún no está a la venta',
      fr: 'Pas encore en vente',
    },
    gone: {
      nl: 'Deze avond staat niet meer in de agenda van ClubTickets',
      en: 'This date is no longer in the ClubTickets agenda',
      de: 'Dieser Termin steht nicht mehr im ClubTickets-Kalender',
      es: 'Esta fecha ya no está en la agenda de ClubTickets',
      fr: "Cette date ne figure plus dans l'agenda ClubTickets",
    },
  }
  const meldingTekst = live && MELDING[live.status]
    ? (MELDING[live.status][locale] || MELDING[live.status].en)
    : null
  /**
   * De avond die deze pagina toont.
   *
   * Stond hier hard op eventDates[0], de eerstvolgende datum. Een club die
   * elke week dezelfde naam draait heeft tientallen datums met elk een eigen
   * line-up en prijs: klikte je in de agenda op David Guetta van maandag de
   * 14e, dan kreeg je de line-up en de ticketlink van de 7e. Verwarrend, en
   * bij een andere hoofdact ronduit fout.
   */
  const gekozen = (selectedDate && eventDates.find(d => String(d.date).slice(0, 10) === selectedDate)) || eventDates[0]
  const checkoutAff = ((gekozen as any)?.affLink || eventDates.find(d => (d as any).affLink)?.affLink || eventDates[0]?.affLink || '') as string

  const d0 = eventDates[0] as any
  const eventName = eventDetail?.name || d0?.eventName || 'Event'
  /**
   * Twee BESCHIKBARE beelden, niet één beeld twee keer.
   *
   * De hero tekende hetzelfde bestand twee keer: scherp op de voorgrond en
   * uitvergroot-vervaagd erachter. Dat oogt als een truc omdat het er een is —
   * de achtergrond voegt geen informatie toe, alleen kleur.
   *
   * ClubTickets levert per event meerdere, echt verschillende beelden:
   *   cover / eventCover   het brede sfeerbeeld van het event
   *   logo  / eventLogo    de vierkante flyer, meestal met de artiestennaam
   *   venueCover           een brede foto van de zaal
   * Voorgrond is de flyer (dat is waar iemand op klikt en op herkent),
   * achtergrond een ánder beeld van hetzelfde event of dezelfde zaal.
   *
   * De uitwijk blijft dezelfde plaat vervaagd: bij een event dat maar één
   * beeld heeft is dat nog altijd beter dan een grijs vlak, en de bezoeker
   * ziet het verschil niet omdat hij hem nooit naast een echte achtergrond
   * ziet staan.
   */
  const kandidaten = [
    d0?.eventLogo, eventDetail?.logo,
    d0?.eventCover, eventDetail?.cover,
    d0?.venueCover, club.cover, club.picture,
  ].filter(Boolean) as string[]
  const eventCover = kandidaten[0] || ''
  // `heroBackdrop` stond hier: een tweede afbeelding die vervaagd achter de
  // plaat werd getekend om de overgebleven ruimte te vullen. Sinds de plaat
  // zijn eigen hoogte bepaalt is er geen overgebleven ruimte meer, dus ook
  // geen vulling nodig -- en dat scheelt een tweede beeldverzoek per pagina.
  const description = eventDetail?.description || club.description || ''

  const R = ROUTE_I18N[locale] || ROUTE_I18N.en
  const desc = parseCTDescription(description)
  const hasAbout = desc.intro.length > 0 || desc.chips.length > 0 || desc.sections.length > 0 || desc.itinerary.length > 0

  const important = parseImportant(eventDetail?.requirements)

  // Gallery — unique, real photos (skip transparent logos).
  const gallery = Array.from(new Set([
    d0?.eventCover, eventDetail?.cover, club.cover, d0?.eventLogo, eventDetail?.logo, d0?.venueCover, club.picture,
  ].filter(Boolean) as string[]))

  const formatLineUp = (lineUp?: string) => {
    if (!lineUp) return '';
    let text = lineUp.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    text = text.replace(/(\s*-\s*)+/g, ', ');
    if (text.startsWith(',')) text = text.substring(1).trim();
    return text;
  };

  // FAQ context derived from the ClubTickets data.
  const upcoming = eventDates.slice(0, 3).map(d =>
    new Date(d.date).toLocaleDateString(bcp, { day: 'numeric', month: 'long', timeZone: 'UTC' })
  )
  const datesText = upcoming.length
    ? `${t.event_next_dates || 'Upcoming dates:'} ${upcoming.join(', ')}${eventDates.length > 3 ? '…' : '.'}`
    : (t.event_see_dates || 'See all upcoming dates above.')
  const timeText = eventDetail?.startAt ? `${t.event_start_time || 'Start time'} ${eventDetail.startAt}.` : ''
  const lineupText = formatLineUp(gekozen?.lineUp || eventDates[0]?.lineUp)
  const faqs = T.faqs({ event: eventName, venue: club.name, datesText, timeText, lineupText })

  // Line-up per date (only dates that actually carry a line-up)
  const lineupDates = eventDates
    .map(d => ({
      label: new Date(d.date).toLocaleDateString(bcp, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }),
      artists: formatLineUp(d.lineUp).split(',').map(a => a.trim()).filter(Boolean),
    }))
    .filter(d => d.artists.length > 0)
  const hasLineup = lineupDates.length > 0

  // Times come from the ClubTickets event record (startAt / endAt)
  const startAt = eventDetail?.startAt
  const rawEndAt = eventDetail?.endAt
  // Zelfde toets als in EventSchema: ClubTickets zet '00:00' neer als het
  // sluitingsuur onbekend is, en op de pagina stond daardoor letterlijk
  // "Sluit 00:00" bij een avond die om 23:30 begint. Onbekend is onbekend --
  // dan tonen we die regel niet, in plaats van een halfuur durende Carl Cox.
  const eindMinuten = (t?: string) => { if (!t) return undefined; const [u, m] = t.split(':').map(Number); return u * 60 + m }
  const startMin = eindMinuten(startAt)
  const eindMin = eindMinuten(rawEndAt)
  const duurMin = startMin !== undefined && eindMin !== undefined
    ? ((eindMin - startMin) % 1440 + 1440) % 1440 || 1440
    : undefined
  const endAt = rawEndAt && rawEndAt !== '00:00' && (duurMin === undefined || duurMin >= 120) ? rawEndAt : undefined
  const hasTimes = !!(startAt || endAt)

  // Structured data for Google event rich results.
  //
  // Alle aankomende data, niet alleen de eerste: een event met twaalf avonden
  // leverde één vermelding op terwijl de pagina er twaalf toont. De tijden gaan
  // mee omdat een clubnacht om 23:45 begint en Google een kale datum als
  // middernacht leest — dan staat de avond op de verkeerde dag.
  const schemaDates = (eventDates as any[])
    .filter(d => d?.date)
    .map(d => ({ date: d.date as string, startAt, endAt, prices: d.prices as string | undefined }))
  const schemaLineup = formatLineUp(d0?.lineUp).split(',').map(a => a.trim()).filter(Boolean).slice(0, 10)

  return (
    <div className="bg-white text-black min-h-screen">
      <EventSchema
        name={eventName}
        dates={schemaDates}
        venueName={club.name}
        venueUrl={`${SITE_URL}/${locale}/${basePath}/${club.slug}`}
        description={desc.intro.join(' ').slice(0, 300) || undefined}
        image={eventCover || undefined}
        lineup={schemaLineup}
        pageUrl={`${SITE_URL}/${locale}/${basePath}/${club.slug}/${eventSlug}`}
        type={basePath === 'club-tickets' ? 'MusicEvent' : 'Event'}
        /* De live-controle geldt voor de gekozen avond; alleen die weten we
           met zekerheid. De andere datums blijven op InStock staan omdat we
           daar geen bewijs voor het tegendeel hebben -- gokken hoort niet in
           gestructureerde data. */
        soldOutDates={live?.status === 'soldout' && gekozen?.date ? [String(gekozen.date).slice(0, 10)] : []}
      />
      <FaqJsonLd faqs={faqs} />
      <BreadcrumbJsonLd
        locale={locale}
        items={[
          { name: homeLabel(locale), path: '' },
          { name: club.name, path: `${basePath}/${club.slug}` },
          { name: eventName },
        ]}
      />
      {/* Hero
          mt-[var(--nav-h)]: deze template voedt zeven soorten pagina's
          (clubavonden, boottochten, ferry's, shuttle, tours, activiteiten,
          watersport) en had geen marge voor de sinds vanavond vaste,
          ondoorzichtige navigatiebalk. Zonder deze regel schuift die balk
          gewoon over de hero heen en verdwijnt het bovenste stuk van elke
          eventafbeelding erachter -- precies wat er gemeld werd op de
          Swedish House Mafia-pagina, en dus op alle zeven pagina-soorten
          tegelijk. Nu begint de hero overal precies onder de balk. */}
      <section className="mt-[var(--nav-h)]" aria-label={`${eventName} hero`}>
        <BackButton locale={locale} fallbackHref={`/${locale}/${basePath}/${club.slug}`} variant="top" />
        {/* ── Beeldvlak ────────────────────────────────────────────────────
            De plaat bepaalt zelf de hoogte (w-full h-auto), er staat geen
            vaste verhouding omheen.

            Waarom: eerst stond hier h-[46vh], toen aspect-square. Allebei
            fout om dezelfde reden -- de covers in de feed hebben NIET een
            vaste verhouding. Gemeten over een steekproef uit de feed: het
            merendeel is 1200x800 (3:2), maar er zitten ook vierkante tussen
            (300x300). Welke vaste verhouding je ook kiest, bij de andere
            groep blijft er ruimte over die met een vervaagde achtergrond
            gevuld wordt -- en dat is precies de "zwarte balk" die gemeld
            werd.

            Met een natuurlijke hoogte past elke plaat exact, ongeacht zijn
            verhouding. Geen achtergrondvulling meer nodig, dus die is ook
            weg.

            Op desktop is de breedte begrensd: een 3:2-plaat over de volle
            1920px zou 1280 pixels hoog worden. Zo blijft de hoogte in de
            hand en staat de plaat gecentreerd. */}
        {/* `w-fit` en niet `w-full`: de wikkel krimpt mee met de plaat, dus een
            vierkante flyer krijgt geen grijze balken naast zich. Dat was de
            reden dat hier eerder een vaste verhouding stond, en dat hoeft niet
            als de wikkel zich naar het beeld voegt in plaats van andersom. */}
        <div className="mx-auto w-fit max-w-full overflow-hidden rounded-b-[28px] bg-neutral-100 md:max-w-[880px] md:rounded-[28px]">
          {/* Stond hier als kale <img> met een `srcset` van 560/880/1200 op
              kwaliteit 82. Die descriptors beloofden breedtes die het bestand
              niet had — de optimalisatie geeft nooit meer pixels dan de bron —
              en de browser leidt zijn lay-outbreedte uit die belofte af. Zie
              <PosterImage> voor het hele verhaal; die component is nu de enige
              plek waar een eventplaat op formaat wordt gezet, zodat de
              eventpagina en de artiestpagina niet uit elkaar kunnen lopen. */}
          <PosterImage
            src={eventCover}
            alt={eventName}
            priority
            /* De hoogtegrens is er voor de vierkante flyers. Zonder grens
               werd een vierkant logo 880 bij 880: een volledig scherm met
               één wordmark erop, waarna de bezoeker moet scrollen om te
               zien wélk event dit is. `w-auto` erbij zodat het beeld zijn
               verhouding houdt wanneer de hoogte de begrenzing wordt. */
            className="block h-auto max-h-[min(68vh,520px)] w-auto max-w-full"
          />
        </div>

        {/* ── Titel en locatie, ONDER het beeld ────────────────────────────
            Stonden als witte tekst over de onderste helft van de plaat, met
            een donker verloop eronder om ze leesbaar te houden. Dat verloop
            vrat het beeld op -- bij een lichte plaat (de Black Coffee-flyer
            is bijna wit) bleef de tekst alsnog slecht leesbaar, en bij een
            drukke plaat verdween de artiestennaam achter de eigen titel.
            Zwarte tekst op de witte pagina eronder is altijd leesbaar,
            ongeacht wat er op de plaat staat, en de plaat blijft heel. */}
        <div className="mx-auto max-w-7xl px-4 pt-6 md:px-8 md:pt-8">
          <h1 className="font-serif text-3xl font-black leading-tight tracking-tight text-black md:text-5xl">{eventName}</h1>
          <div className="mt-3 flex flex-wrap gap-4 font-bold">
            <Link href={`/${locale}/${basePath}/${club.slug}`} className="flex items-center gap-1.5 text-neutral-700 transition-colors hover:text-black">
              <MapPin size={16} className="text-ibiza-green" />
              {club.name}
            </Link>
          </div>
        </div>
      </section>

      {/* Full-width Checkout button directly under the event image */}
      <div className="mx-auto max-w-7xl px-4 mt-6 md:mt-8 md:px-8">
        {meldingTekst && (
          <p
            role="status"
            className="mb-3 flex items-center gap-2 rounded-2xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-[13px] font-bold text-amber-900"
          >
            <span aria-hidden className="text-base leading-none">⚠</span>
            {meldingTekst}
          </p>
        )}
        <EventCheckoutButton
          affLink={checkoutAff}
          locale={locale}
          label={checkoutLabel}
          variant="full"
          eventName={eventName}
          price={(() => { const m = String(gekozen?.prices || '').match(/\d+(?:[.,]\d+)?/); return m ? parseFloat(m[0].replace(',', '.')) : undefined })()}
        />
        {/* Sterren pal onder de knop. Het moment waarop iemand besluit te
            klikken is het enige moment waarop een beoordeling iets waard is;
            in de footer leest niemand hem meer. Rendert niets zolang er geen
            echt cijfer van Google is -- zie google-reviews.ts. */}
        {rating ? (
          <div className="mt-3 flex justify-center">
            <GoogleRatingLine {...rating} locale={locale as Locale} />
          </div>
        ) : null}
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 pb-32 md:px-8">
        <div className="flex flex-col gap-12">
          {/* Scroll-down cue — when this event has several dates to browse */}
          {eventDates.length > 1 && <ScrollCue className="-mb-6" />}
          {/* Dates + tickets */}
          <div id="tickets" className="scroll-mt-[calc(var(--nav-h-min)+16px)]">
            <AnimatedSection delay={100} className="flex flex-col gap-6">
              <div>
                <h2 className="font-serif text-3xl font-black text-black md:text-4xl">{t.event_select_date_book || 'Select date & book'}</h2>
                <p className="mt-2 font-sans text-velvet-obsidian/60">
                  {t.event_all_dates_for || 'All upcoming dates for'} {eventName} {t.event_at || 'at'} {club.name}. {t.event_book_securely || 'Book securely via ClubTickets.'}
                </p>
              </div>

              <EventDatePicker
                dates={eventDates.map(d => ({
                  id: String(d.id),
                  date: d.date,
                  eventName: d.eventName,
                  prices: d.prices,
                  lineUp: d.lineUp,
                  affLink: d.affLink,
                }))}
                tonightStr={ibizaTonight()}
                eventName={eventName}
                eventCover={eventCover}
                locale={locale}
                labels={PICKER_I18N[locale] || PICKER_I18N.en}
                initialDay={selectedDate}
              />
            </AnimatedSection>
          </div>

          {/* Line-up (collapsible) */}
          {hasLineup && (
            <AnimatedSection delay={130}>
              <details className="group rounded-2xl border border-black/10 bg-black/5 p-4 shadow-md transition-colors open:border-ibiza-green/40 open:bg-white md:p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif text-lg font-black text-black marker:content-[''] [&::-webkit-details-marker]:hidden [&::marker]:content-[''] md:text-xl">
                  <span className="flex items-center gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-ibiza-green text-white"><Music size={22} /></span> {S.lineup}</span>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-black/15 text-xl font-light leading-none text-ibiza-green transition-transform group-open:rotate-45">+</span>
                </summary>
                <div className="mt-5 flex flex-col gap-5">
                  {lineupDates.map((d, i) => (
                    <div key={i}>
                      {lineupDates.length > 1 && (
                        <div className="mb-2 text-xs font-bold uppercase tracking-wider text-ibiza-green">{d.label}</div>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {d.artists.map((a, j) => (
                          <span key={j} className="rounded-full bg-neutral-100 px-3 py-1.5 text-sm font-semibold text-black/80 ring-1 ring-black/5">{a}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </details>
            </AnimatedSection>
          )}

          {/* Times (collapsible) */}
          {hasTimes && (
            <AnimatedSection delay={160}>
              <details className="group rounded-2xl border border-black/10 bg-black/5 p-4 shadow-md transition-colors open:border-ibiza-green/40 open:bg-white md:p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif text-lg font-black text-black marker:content-[''] [&::-webkit-details-marker]:hidden [&::marker]:content-[''] md:text-xl">
                  <span className="flex items-center gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-ibiza-green text-white"><Clock size={22} /></span> {S.times}</span>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-black/15 text-xl font-light leading-none text-ibiza-green transition-transform group-open:rotate-45">+</span>
                </summary>
                <div className="mt-5 flex flex-wrap gap-3">
                  {startAt && (
                    <div className="flex flex-col rounded-2xl border border-black/10 bg-neutral-50 px-5 py-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-black/60">{S.doors}</span>
                      <span className="text-lg font-black text-black md:text-xl">{startAt}</span>
                    </div>
                  )}
                  {endAt && (
                    <div className="flex flex-col rounded-2xl border border-black/10 bg-neutral-50 px-5 py-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-black/60">{S.closes}</span>
                      <span className="text-lg font-black text-black md:text-xl">{endAt}</span>
                    </div>
                  )}
                </div>
              </details>
            </AnimatedSection>
          )}

          {/* About (collapsible, richly structured) */}
          {hasAbout && (
            <AnimatedSection delay={180}>
              <details className="group rounded-2xl border border-black/10 bg-black/5 p-4 shadow-md transition-colors open:border-ibiza-green/40 open:bg-white md:p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif text-lg font-black text-black marker:content-[''] [&::-webkit-details-marker]:hidden [&::marker]:content-[''] md:text-xl">
                  <span className="flex items-center gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-ibiza-green text-white"><Info size={22} /></span> {T.aboutTitle(eventName)}</span>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-black/15 text-xl font-light leading-none text-ibiza-green transition-transform group-open:rotate-45">+</span>
                </summary>

                {/* Quick-fact chips */}
                {desc.chips.length > 0 && (
                  <div className="mt-6 flex flex-wrap gap-2.5">
                    {desc.chips.map((c, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5 rounded-full bg-ibiza-green/12 px-3.5 py-1.5 text-sm font-bold text-black ring-1 ring-ibiza-green/30">
                        <Sparkles size={14} className="text-ibiza-green" /> {c}
                      </span>
                    ))}
                  </div>
                )}

                {/* Intro paragraphs */}
                {desc.intro.length > 0 && (
                  <div className="mt-6 flex flex-col gap-4">
                    {desc.intro.map((p, i) => <p key={i} className="text-lg md:text-xl font-medium leading-relaxed text-black">{p}</p>)}
                  </div>
                )}

                {/* Section cards — tight 2-column grid with icons */}
                {desc.sections.length > 0 && (
                  <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2">
                    {desc.sections.map((s, i) => {
                      const Icon = sectionIcon(s.title)
                      return (
                        <div key={i} className="rounded-2xl border border-black/10 bg-neutral-50 p-5">
                          <div className="mb-3 flex items-center gap-2.5">
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-ibiza-green/15 text-black">
                              <Icon size={17} />
                            </span>
                            <h3 className="font-serif text-lg font-black text-black">{s.title}</h3>
                          </div>
                          <ul className="flex flex-col gap-2">
                            {s.items.map((it, j) => (
                              <li key={j} className="flex items-start gap-2.5 text-lg font-medium leading-snug text-black">
                                <Check size={18} className="mt-0.5 shrink-0 text-ibiza-green" />
                                <span>{it}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Itinerary — vertical timeline */}
                {desc.itinerary.length > 0 && (
                  <div className="mt-8">
                    <h3 className="mb-5 flex items-center gap-2 font-serif text-xl font-black text-black">
                      <Navigation size={20} className="text-ibiza-green" /> {R.itinerary}
                    </h3>
                    <ol className="relative flex flex-col gap-6 pl-2">
                      <span className="absolute left-[14px] top-2 bottom-2 w-0.5 bg-ibiza-green/25" aria-hidden />
                      {desc.itinerary.map((stop, i) => (
                        <li key={i} className="relative flex gap-4 pl-8">
                          <span className="absolute left-0 top-0.5 grid h-7 w-7 place-items-center rounded-full border-2 border-ibiza-green bg-white text-[11px] font-black text-black">
                            {i + 1}
                          </span>
                          <div className="flex flex-col">
                            {stop.time && (
                              <span className="mb-0.5 inline-flex w-fit items-center gap-1 rounded-md bg-ibiza-green/15 px-2 py-0.5 text-xs font-bold text-black">
                                <Clock size={12} /> {stop.time}
                              </span>
                            )}
                            <span className="text-lg font-bold text-black">{stop.title}</span>
                            {stop.sub && <span className="text-base leading-snug text-black">{stop.sub}</span>}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </details>
            </AnimatedSection>
          )}

          {/* Important information (collapsible) */}
          {important.length > 0 && (
            <AnimatedSection delay={200}>
              <details className="group rounded-2xl border border-black/10 bg-black/5 p-4 shadow-md transition-colors open:border-ibiza-green/40 open:bg-white md:p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif text-lg font-black text-black marker:content-[''] [&::-webkit-details-marker]:hidden [&::marker]:content-[''] md:text-xl">
                  <span className="flex items-center gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-ibiza-green text-white"><Check size={22} /></span> {T.importantTitle}</span>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-black/15 text-xl font-light leading-none text-ibiza-green transition-transform group-open:rotate-45">+</span>
                </summary>
                <ul className="mt-5 flex flex-col gap-3">
                  {important.map((line, i) => (
                    <li key={i} className="flex items-start gap-3 text-base font-medium leading-relaxed text-black">
                      <Check size={18} className="mt-1 shrink-0 text-ibiza-green" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </details>
            </AnimatedSection>
          )}

          {/* Gallery */}
          {gallery.length > 1 && (
            <AnimatedSection delay={220}>
              <h2 className="mb-5 flex items-center gap-2 font-serif text-2xl font-black text-black md:text-3xl">
                <Camera size={24} className="text-ibiza-green" /> {T.galleryTitle}
              </h2>
              {/* Alle tegels even groot. De eerste was `col-span-2 row-span-2`
                  met een 16/10-verhouding, en dat is precies de tegel die de
                  eventplaat krijgt: gemeten 805 CSS-pixels breed, gevoed door
                  een flyer die er 366 of 896 heeft. Dus uitgerekt (2,2x) én
                  bijgesneden — op een flyer snijdt `object-cover` de tekst af
                  waar de hele plaat om draait. Een tegel van 395 blijft onder
                  elke bronbreedte in de feed, dus elke tegel schaalt omlaag.
                  De `sizes` klopte ook niet: hij zei 50vw/33vw terwijl die
                  eerste tegel twee derde van de rij besloeg. */}
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-4">
                {gallery.map((src, i) => (
                  <div key={i} className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-neutral-100">
                    <Image src={src} alt={`${eventName} ${i + 1}`} fill sizes="(max-width: 768px) 50vw, 33vw" className="object-cover transition-transform duration-700 hover:scale-105" />
                  </div>
                ))}
              </div>
            </AnimatedSection>
          )}

          {/* Location */}
          <AnimatedSection delay={250}>
            <h2 className="mb-5 flex items-center gap-2 font-serif text-2xl font-black text-black md:text-3xl">
              <MapPin size={24} className="text-ibiza-green" /> {T.locationTitle}
            </h2>
            <VenueLocationMap venueName={club.name} locale={locale} />
          </AnimatedSection>

          {/* FAQ */}
          <AnimatedSection delay={280}>
            <div className="text-xs font-black uppercase tracking-[0.2em] text-ibiza-green">{T.faqKicker}</div>
            <h2 className="mb-6 mt-2 flex items-center gap-2 font-serif text-3xl font-black text-black md:text-4xl">
              <HelpCircle size={28} className="text-ibiza-green" /> {T.faqTitle(eventName)}
            </h2>
            <div className="flex flex-col gap-3">
              {faqs.map((f, i) => (
                <details key={i} className="group rounded-2xl border border-white/10 bg-[#0D0509] p-5 open:border-white/40 open:shadow-lg">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif text-lg font-bold text-white marker:content-[''] [&::-webkit-details-marker]:hidden [&::marker]:content-['']">
                    {f.q}
                    {/* Wit en niet het accent: deze kaart staat op #0D0509 en het accent is
                        sinds de kleurwissel zwart, dus de plus was onzichtbaar (1,04). */}
                    <span className="shrink-0 text-2xl font-light text-white transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-base leading-relaxed text-white">{f.a}</p>
                </details>
              ))}
            </div>
          </AnimatedSection>
        </div>
      </div>

    </div>
  )
}
