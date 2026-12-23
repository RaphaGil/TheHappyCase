import Link from 'next/link';
import { buildMetadata, breadcrumbJsonLd, JsonLd } from '@/lib/seo';
import PageHeader from '@/component/Shared/PageHeader';
import ReadyDesigns from '@/component/ReadyDesigns';

export const metadata = buildMetadata({
  title: 'Ready-Made Passport Case Designs',
  description:
    'Passport cases already designed with charms, at one fixed price. Choose from Disney, Explorer, Summer, Italy, Brazil, Paris, Dad, Couple and more.',
  path: '/ready-made',
  image: '/images/ReadyDesigns/explorer.webp',
});

const SECTIONS = [
  { id: 'colourful', title: 'Colourful designs' },
  { id: 'countries', title: 'Country designs' },
  { id: 'bronze', title: 'Bronze designs' },
];

export default function ReadyMadePage() {
  return (
    <div className="min-h-screen bg-white">
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Ready to go', path: '/ready-made' }])} />
      <PageHeader
        title="Ready to go"
        crumbs={[{ href: '/', label: 'Home' }, { href: '/ready-made', label: 'Ready to go' }]}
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
    </div>
  );
}
