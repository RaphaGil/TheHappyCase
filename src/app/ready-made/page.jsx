import Link from 'next/link';
import { buildMetadata, breadcrumbJsonLd, JsonLd } from '@/lib/seo';
import PageHeader from '@/component/Shared/PageHeader';
import ReadyDesigns from '@/component/ReadyDesigns';
import PageStory from '@/component/Shared/PageStory';
import readyDesigns from '@/data/readyDesigns.json';

const PAGE_NAME = 'Ready-made passport holders';
// Cheapest single design, so the description always matches the prices on the page
const lowestPrice = Math.min(...readyDesigns.filter((d) => !d.set).map((d) => d.price));

export const metadata = buildMetadata({
  title: 'Ready-Made Passport Holders & Travel Gifts',
  description:
    `Handmade passport holders with the charms already glued on, from £${lowestPrice}. Explorer, beach, country, couple and dad designs: easy gifts for travellers.`,
  path: '/ready-made',
  image: '/images/ReadyDesigns/explorer.webp',
});

const SECTIONS = [
  { id: 'under-15', title: 'Designs under £15' },
  { id: 'under-20', title: 'Designs under £20' },
  { id: 'under-30', title: 'Designs under £30' },
  { id: 'colourful', title: 'Colourful designs' },
  { id: 'countries', title: 'Country designs' },
  { id: 'bronze', title: 'Bronze designs' },
];

export default function ReadyMadePage() {
  return (
    <div className="min-h-screen bg-white">
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: PAGE_NAME, path: '/ready-made' }])} />
      <PageHeader
        title={PAGE_NAME}
        crumbs={[{ href: '/', label: 'Home' }, { href: '/ready-made', label: PAGE_NAME }]}
        subtitle="Cases we have already designed for you, charms glued on, one fixed price. Pick your favourite and choose the case colour."
      >
        <nav aria-label="Design sections" className="mt-5 flex flex-wrap gap-2">
          {SECTIONS.map(({ id, title }) => (
            <a
              key={id}
              href={`#${id}`}
              className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#30279f] ring-1 ring-[#30279f]/15 transition-colors hover:bg-[#ffd93d] font-inter"
            >
              {title}
            </a>
          ))}
        </nav>
      </PageHeader>
      <div className="mx-auto max-w-7xl px-4 py-10 md:px-8 md:py-14">
        {SECTIONS.map(({ id, title }, i) => (
          <section key={id} id={id} className={`scroll-mt-24 ${i > 0 ? 'mt-14' : ''}`}>
            <h2 className="mb-6 text-h2 text-[#30279f]">{title}</h2>
            <ReadyDesigns collection={id} />
          </section>
        ))}
        <p className="mt-6 text-center text-sm text-gray-500 font-inter">
          Every case is handmade, so charm positions may vary slightly from the picture.
        </p>
        <div className="mt-10 flex flex-col items-center gap-4 rounded-3xl bg-[#eef0ff] px-6 py-8 text-center">
          <p className="font-brand text-h3 text-[#30279f]">Want something different?</p>
          <Link href="/custom-passport" className="btn-happy font-inter">Design your own</Link>
        </div>
      </div>
      <PageStory
        title="An easy gift, already designed"
        links={[
          { href: '/gifts-for-travellers', label: 'Gifts for travellers' },
          { href: '/custom-passport-case', label: 'Custom passport cases' },
          { href: '/passport-cases/economy', label: 'Economy passport holder' },
          { href: '/passport-cases/first-class', label: 'First Class leather holder' },
          { href: '/passport-cases/business-class', label: 'Business Class leather cover' },
          { href: '/shipping', label: 'Delivery times and prices' },
        ]}
      >
        <p>
          Not sure which charms to choose? These passport holders are already designed, so they make an easy gift for
          birthdays, honeymoons, graduations and every adventure in between. There are designs for couples, dads and
          baby&apos;s first trips, and for favourite places such as Italy, Brazil, Paris and New York.
        </p>
        <p>Each design has one fixed price with the charms included, and you can choose the case colour.</p>
      </PageStory>
    </div>
  );
}
