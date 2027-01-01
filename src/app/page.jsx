import Hero from '@/component/Hero';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import PageStory from '@/component/Shared/PageStory';
import Products from '@/data/products.json';
import { CASE_PAGE_NAMES } from '@/data/seoPages';
import { absoluteUrl, buildMetadata, JsonLd } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'Personalised Passport Holders with Charms | The Happy Case',
  description:
    'Design a personalised passport holder or cover with charms and your name. Handmade cases from £8, genuine leather from £15. UK and USA delivery.',
  path: '/',
  absoluteTitle: true,
});

const WhatWeDoLazy = dynamic(() => import('@/component/WhatWeDo'), {
  ssr: true,
  loading: () => null,
});

const CASES = [
  { type: 'economy', path: '/passport-cases/economy' },
  { type: 'firstclass', path: '/passport-cases/first-class' },
  { type: 'business', path: '/passport-cases/business-class' },
];

const casesJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Personalised passport holders',
  numberOfItems: CASES.length,
  itemListElement: CASES.map(({ type, path }, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: CASE_PAGE_NAMES[type],
    url: absoluteUrl(path),
    image: absoluteUrl(Products.cases.find((c) => c.type === type).colors[0].image),
  })),
};

const linkClass = 'font-semibold text-[#30279f] underline decoration-[#ffd93d] decoration-2 underline-offset-2';

export default function HomePage() {
  return (
    <>
      <JsonLd data={casesJsonLd} />
      <Hero />
      <WhatWeDoLazy />
      <PageStory
        title="Personalised passport holders, handmade for you"
        links={[
          { href: '/custom-passport-case', label: 'Custom passport cases' },
          { href: '/passport-cases/economy', label: 'Economy passport holder' },
          { href: '/passport-cases/first-class', label: 'First Class leather holder' },
          { href: '/passport-cases/business-class', label: 'Business Class leather cover' },
          { href: '/faq', label: 'Questions and answers' },
        ]}
      >
        <p>
          Every <Link href="/custom-passport-case" className={linkClass}>custom passport case</Link> we make starts with your
          idea. <Link href="/custom-passport" className={linkClass}>Design your own passport cover</Link> online: choose the
          case and colour, place your charms where you want them and add a name, initials or a short phrase. We glue the
          charms on by hand and send it to you in the UK or the USA.
        </p>
        <p>
          Looking for{' '}
          <Link href="/gifts-for-travellers" className={linkClass}>gifts for travellers</Link>? Our{' '}
          <Link href="/ready-made" className={linkClass}>ready-made passport holders</Link> come with the charms already
          chosen, for birthdays, honeymoons, graduations and every adventure in between.
        </p>
      </PageStory>
    </>
  );
}
