import Link from 'next/link';
import { buildMetadata, breadcrumbJsonLd, JsonLd } from '@/lib/seo';
import PageHeader from '@/component/Shared/PageHeader';
import ReadyDesigns from '@/component/ReadyDesigns';

export const metadata = buildMetadata({
  title: 'Ready-Made Passport Case Designs',
  description:
    'Passport cases already designed with charms, at one fixed price. Choose from Disney, Explorer, Summer, Beach, Paris, New York, Dad, Couple and more.',
  path: '/ready-made',
  image: '/images/ReadyDesigns/explorer.webp',
});

export default function ReadyMadePage() {
  return (
    <div className="min-h-screen bg-white">
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Ready to go', path: '/ready-made' }])} />
      <PageHeader
        title="Ready to go"
        crumbs={[{ href: '/', label: 'Home' }, { href: '/ready-made', label: 'Ready to go' }]}
        subtitle="Cases we have already designed for you, charms glued on, one fixed price. Pick your favourite and choose the case colour."
      />
      <div className="mx-auto max-w-7xl px-4 py-10 md:px-8 md:py-14">
        <h2 className="mb-6 text-h2 text-[#30279f]">Colourful designs</h2>
        <ReadyDesigns collection="colourful" />
        <h2 className="mb-6 mt-14 text-h2 text-[#30279f]">Bronze designs</h2>
        <ReadyDesigns collection="bronze" />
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
