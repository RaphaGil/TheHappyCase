import Link from 'next/link';
import PageHeader from '@/component/Shared/PageHeader';
import PageStory from '@/component/Shared/PageStory';
import ReadyDesigns from '@/component/ReadyDesigns';
import readyDesigns from '@/data/readyDesigns.json';
import { breadcrumbJsonLd, buildMetadata, JsonLd } from '@/lib/seo';
import { UK_EXPRESS_DELIVERY_GBP, US_DELIVERY_ONE_CASE_GBP } from '@/utils/shipping';

const PATH = '/gifts-for-travellers';
const PAGE_NAME = 'Gifts for travellers';
// Cheapest single design, so the text always matches the prices in the shop
const lowestPrice = Math.min(...readyDesigns.filter((d) => !d.set).map((d) => d.price));

export const metadata = buildMetadata({
  title: 'Gifts for Travellers, Handmade & Personalised',
  description: `Handmade travel gifts from £${lowestPrice}: passport holders with charms for her, him, couples and kids. Ready-made, or personalised with a name. UK and USA delivery.`,
  path: PATH,
  image: '/images/ReadyDesigns/travel-with-love.webp',
});

const SECTIONS = [
  {
    id: 'for-her',
    chip: 'For her',
    title: 'Travel gifts for her',
    text: 'For your mum, sister or best friend: pinks, Paris and a suitcase that says it all.',
    slugs: ['travel-with-love', 'modern-woman', 'all-pink', 'paris'],
  },
  {
    id: 'for-him',
    chip: 'For him',
    title: 'Travel gifts for him',
    text: 'For dads, partners and frequent flyers.',
    slugs: ['dad', 'world-traveller', 'frequent-flyer', 'explorer'],
  },
  {
    id: 'for-couples',
    chip: 'For couples',
    title: 'Gifts for couples and honeymoons',
    text: 'Pick one each and choose your colours, or go for the matching Couple Set.',
    slugs: ['dream-trip', 'happy-traveller', 'couple-wine'],
  },
  {
    id: 'for-kids',
    chip: 'For kids',
    title: 'Travel gifts for kids',
    text: 'For first passports and very first flights.',
    slugs: ['baby-traveller', 'boys', 'beach-vibes', 'summer'],
  },
  {
    id: 'going-travelling',
    chip: 'Going travelling',
    title: 'Gifts for someone going travelling',
    text: 'A leaving present for a gap year, a big move or the trip of a lifetime.',
    slugs: ['bucket-list', 'lucky-voyage', 'down-under', 'thailand'],
  },
  {
    id: 'under-20',
    chip: 'Under £20',
    title: 'Travel gifts under £20',
    text: 'Small prices, charms included.',
    slugs: ['take-off', 'mountain-escape', 'island-hopper', 'weekend-away'],
  },
];

const QUESTIONS = [
  {
    q: 'What is a good gift for someone who loves to travel?',
    a: 'Something they will use on every trip. A passport holder keeps their passport and cards together, and the charms make it personal: a flag from a favourite country, a plane, a camera or a camper van.',
  },
  {
    q: 'What can I give a traveller who has everything?',
    a: 'Something made just for them. In our online designer you choose the case, the colour and the charms, and you can add their name, initials or a short phrase.',
  },
  {
    q: 'How quickly can a gift arrive?',
    a: `We dispatch within 2–3 business days. UK delivery takes 3–5 business days after dispatch, or choose next business day after dispatch for £${UK_EXPRESS_DELIVERY_GBP.toFixed(2)}.`,
  },
  {
    q: 'Can you send a gift to the USA?',
    a: `Yes. USA delivery starts at £${US_DELIVERY_ONE_CASE_GBP} and takes 10–15 business days after dispatch. Express delivery takes 3–4 business days after dispatch.`,
  },
];

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: QUESTIONS.map(({ q, a }) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: { '@type': 'Answer', text: a },
  })),
};

const linkClass = 'font-semibold text-[#30279f] underline decoration-[#ffd93d] decoration-2 underline-offset-2';

export default function GiftsForTravellersPage() {
  return (
    <div className="min-h-screen bg-white">
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: PAGE_NAME, path: PATH }])} />
      <JsonLd data={faqJsonLd} />

      <PageHeader
        title="Handmade gifts for travellers"
        crumbs={[{ href: '/', label: 'Home' }, { href: PATH, label: PAGE_NAME }]}
        subtitle={`Gift ideas for people who love to travel: passport holders with the charms already glued on, from £${lowestPrice}.`}
      >
        <nav aria-label="Gift ideas" className="mt-5 flex flex-wrap gap-2">
          {SECTIONS.map(({ id, chip }) => (
            <a
              key={id}
              href={`#${id}`}
              className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#30279f] ring-1 ring-[#30279f]/15 transition-colors hover:bg-[#ffd93d] font-inter"
            >
              {chip}
            </a>
          ))}
        </nav>
      </PageHeader>

      <div className="mx-auto max-w-7xl px-4 py-10 md:px-8 md:py-14">
        {SECTIONS.map(({ id, title, text, slugs }, i) => (
          <section key={id} id={id} className={`scroll-mt-24 ${i > 0 ? 'mt-14' : ''}`}>
            <h2 className="text-h2 text-[#30279f]">{title}</h2>
            <p className="mb-6 mt-2 text-gray-600 font-inter">{text}</p>
            <ReadyDesigns slugs={slugs} />
          </section>
        ))}
        <div className="mt-14 flex flex-col items-center gap-4 rounded-3xl bg-[#eef0ff] px-6 py-8 text-center">
          <p className="font-brand text-h3 text-[#30279f]">Want to add their name?</p>
          <Link href="/custom-passport" className="btn-happy font-inter">Design a personalised gift</Link>
        </div>
      </div>

      <section className="border-t border-[#30279f]/10">
        <div className="mx-auto max-w-3xl px-4 py-12 md:px-8 md:py-16">
          <h2 className="text-h2 text-[#30279f]">Choosing a gift for a traveller</h2>
          <dl className="mt-6 space-y-6 font-inter">
            {QUESTIONS.map(({ q, a }) => (
              <div key={q}>
                <dt className="font-semibold text-gray-900">{q}</dt>
                <dd className="mt-1 leading-relaxed text-gray-600">{a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <PageStory
        title="Personalised travel gifts, made by hand"
        links={[
          { href: '/custom-passport-case', label: 'Custom passport cases' },
          { href: '/ready-made', label: 'All ready-made designs' },
          { href: '/charms/flags', label: 'Country flag charms' },
          { href: '/shipping', label: 'Delivery times and prices' },
        ]}
      >
        <p>
          Birthdays, Christmas, graduations, honeymoons or a goodbye before a big trip: every design here has one fixed price
          with the charms included, and you can choose the case colour.
        </p>
        <p>
          Can&apos;t find the right one? <Link href="/custom-passport-case" className={linkClass}>Create a custom passport case</Link>{' '}
          with the charms that tell their story.
        </p>
      </PageStory>
    </div>
  );
}
