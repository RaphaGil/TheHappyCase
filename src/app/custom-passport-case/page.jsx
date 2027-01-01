import Link from 'next/link';
import PageHeader from '@/component/Shared/PageHeader';
import PageStory from '@/component/Shared/PageStory';
import ReadyDesigns from '@/component/ReadyDesigns';
import CaseOptionsSection from '@/component/WhatWeDo/components/CaseOptionsSection';
import Products from '@/data/products.json';
import { CASE_PAGE_NAMES } from '@/data/seoPages';
import { absoluteUrl, breadcrumbJsonLd, buildMetadata, JsonLd } from '@/lib/seo';
import { UK_EXPRESS_DELIVERY_GBP, US_DELIVERY_ONE_CASE_GBP } from '@/utils/shipping';

const PATH = '/custom-passport-case';
const PAGE_NAME = 'Custom passport case';

// Worked out from the product list, so the text always matches the shop
const lowestPrice = Math.min(...Products.cases.map((c) => c.basePrice));
const charmCount = Object.values(Products.pins).flat().filter((p) => !p.hidden).length;
const charmsText = `over ${Math.floor((charmCount - 1) / 10) * 10}`;

export const metadata = buildMetadata({
  title: 'Custom Passport Case with Charms & Name',
  description: `Design a custom passport case online: choose the case and colour, add charms and a name. Handmade, from £${lowestPrice}, with UK and USA delivery.`,
  path: PATH,
  image: '/og-image.jpg',
});

const STEPS = [
  { title: 'Choose your case', text: 'Economy, First Class or Business Class, in the colour you love.' },
  { title: 'Add your charms', text: `Pick from ${charmsText} colourful, bronze and country flag charms and place them where you want.` },
  { title: 'Finish with a name', text: 'Add a name, initials or a short phrase, and preview your design before you buy.' },
  { title: 'We make it by hand', text: 'We glue your charms on and dispatch within 2–3 business days.' },
];

const QUESTIONS = [
  {
    q: 'How much does a custom passport case cost?',
    a: `Cases start at £${lowestPrice}, and the charms you choose are added on top. You see the total as you design. Ready-made designs have one fixed price with the charms included.`,
  },
  {
    q: 'Which case is best for two passports?',
    a: 'The Economy and First Class cases each hold 2 passports and have RFID protection. The Business Class case is the slim option, in genuine leather.',
  },
  {
    q: 'Will my passport fit?',
    a: 'Our cases are made for standard passport sizes, such as UK, US and EU passports.',
  },
  {
    q: 'How long does a custom passport case take to arrive?',
    a: `We dispatch within 2–3 business days. UK delivery is £3 and takes 3–5 business days after dispatch, or £${UK_EXPRESS_DELIVERY_GBP.toFixed(2)} for next business day after dispatch. USA delivery starts at £${US_DELIVERY_ONE_CASE_GBP} and takes 10–15 business days after dispatch.`,
  },
];

const CASES = [
  { type: 'economy', path: '/passport-cases/economy' },
  { type: 'firstclass', path: '/passport-cases/first-class' },
  { type: 'business', path: '/passport-cases/business-class' },
];

const casesJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Custom passport cases',
  numberOfItems: CASES.length,
  itemListElement: CASES.map(({ type, path }, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: CASE_PAGE_NAMES[type],
    url: absoluteUrl(path),
  })),
};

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

export default function CustomPassportCasePage() {
  return (
    <div className="min-h-screen bg-white">
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: PAGE_NAME, path: PATH }])} />
      <JsonLd data={casesJsonLd} />
      <JsonLd data={faqJsonLd} />

      <PageHeader
        title="Custom passport case, designed by you"
        crumbs={[{ href: '/', label: 'Home' }, { href: PATH, label: PAGE_NAME }]}
        subtitle={`Choose a case, add your favourite charms and a name, and we make it by hand. From £${lowestPrice}.`}
      >
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/custom-passport" className="btn-happy font-inter">Design yours</Link>
          <Link href="/ready-made" className="btn-happy btn-sunny font-inter">See ready-made designs</Link>
        </div>
      </PageHeader>

      <section className="mx-auto max-w-7xl px-4 py-12 md:px-8 md:py-16">
        <h2 className="text-h2 text-[#30279f]">How to customise your passport case</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ title, text }, i) => (
            <li key={title} className="card-happy p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ffd93d] font-semibold text-[#30279f] font-inter" aria-hidden="true">
                {i + 1}
              </span>
              <h3 className="mt-3 font-brand text-lg text-[#30279f]">{title}</h3>
              <p className="mt-1 text-sm text-gray-600 font-inter">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <CaseOptionsSection />

      <section className="mx-auto max-w-7xl px-4 py-12 md:px-8 md:py-16">
        <h2 className="text-h2 text-[#30279f]">Passport case ideas to get you started</h2>
        <p className="mb-6 mt-2 text-gray-600 font-inter">Buy one as it is, or use it as inspiration for your own.</p>
        <ReadyDesigns slugs={['happy-traveller', 'world-traveller', 'travel-with-love', 'old-school-explorer']} />
      </section>

      <section className="border-t border-[#30279f]/10">
        <div className="mx-auto max-w-3xl px-4 py-12 md:px-8 md:py-16">
          <h2 className="text-h2 text-[#30279f]">Custom passport case questions</h2>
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
        title="A personalised gift for someone who loves to travel"
        links={[
          { href: '/gifts-for-travellers', label: 'Gifts for travellers' },
          { href: '/charms/colorful', label: 'Colourful charms' },
          { href: '/charms/bronze', label: 'Bronze charms' },
          { href: '/charms/flags', label: 'Country flag charms' },
          { href: '/faq', label: 'More questions and answers' },
        ]}
      >
        <p>
          Some people call it a personalised passport holder, others a passport cover with charms or a passport wallet.
          Whatever you call it, yours can tell your own story: the flags of places you have been, a plane for the next trip, or the name of the person
          you are giving it to.
        </p>
        <p>
          Prefer leather? The{' '}
          <Link href="/passport-cases/first-class" className={linkClass}>First Class</Link> and{' '}
          <Link href="/passport-cases/business-class" className={linkClass}>Business Class</Link> cases are genuine
          leather. The <Link href="/passport-cases/economy" className={linkClass}>Economy</Link> case is PU leather with a
          magnetic closure.
        </p>
      </PageStory>
    </div>
  );
}
