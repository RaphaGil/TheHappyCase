import PassportCases from '../PassportCases';
import { UK_DELIVERY_GBP, US_DELIVERY_ONE_CASE_GBP } from '@/utils/shipping';
import Products from '@/data/products.json';
import PageStory from '@/component/Shared/PageStory';
import { CASE_PAGE_NAMES } from '@/data/seoPages';
import { buildMetadata, JsonLd, breadcrumbJsonLd, absoluteUrl, SITE_NAME } from '@/lib/seo';

// This route is fully statically exported for each case type
export const dynamicParams = false;

const ALL_LINKS = [
  { href: '/custom-passport-case', label: 'Custom passport cases' },
  { href: '/passport-cases/economy', label: 'Economy passport holder' },
  { href: '/passport-cases/first-class', label: 'First Class leather holder' },
  { href: '/passport-cases/business-class', label: 'Business Class leather cover' },
  { href: '/ready-made', label: 'Ready-made designs' },
  { href: '/charms/colorful', label: 'Colourful charms' },
  { href: '/charms/bronze', label: 'Bronze charms' },
  { href: '/charms/flags', label: 'Flag charms' },
];

// Facts here (sizes, materials, prices, colours) must match src/data/products.json
const PAGES = {
  economy: {
    caseType: 'economy',
    title: 'Personalised Passport Holder for 2, with RFID',
    description:
      'Personalised passport holder with charms and your name. RFID protection, holds 2 passports, magnetic closure, 8 colours. From £8, UK and USA delivery.',
    storyTitle: 'A light passport holder for two passports',
    story: [
      'The Economy is our slim and lightweight personalised passport holder. It holds 2 passports, so it works well for couples and family trips, with 3 card slots, a boarding pass slot, a document pocket and a SIM card slot inside.',
      'It is made of water-resistant PU leather with RFID protection and a magnetic snap closure, and measures 14.9 x 10.7 x 1 cm. Keep it simple, or add colourful, bronze or flag charms and a name to make it yours.',
    ],
  },
  'first-class': {
    caseType: 'firstclass',
    title: 'Personalised Leather Passport Holder for 2',
    description:
      'Genuine leather passport holder, personalised with charms and your name. RFID protection, holds 2 passports, coin pouch, 8 colours. From £20.',
    storyTitle: 'A leather passport holder with room for two',
    story: [
      'The First Class is our roomiest passport wallet. It is made of genuine leather, holds 2 passports and has a coin pouch, 3 card slots, a boarding pass slot, a document pocket and a SIM card slot.',
      'It has RFID protection, is water-resistant, closes with a button snap and measures 14 x 10.5 x 1.5 cm. Personalise the leather with charms and a name for a honeymoon, a birthday or your own next trip.',
    ],
  },
  'business-class': {
    caseType: 'business',
    title: 'Personalised Slim Leather Passport Cover',
    description:
      'Slim genuine leather passport cover, personalised with charms and your name. 4 card slots, 6 colours. A thoughtful travel gift from £15.',
    storyTitle: 'A slim leather passport cover',
    story: [
      'The Business Class is a simple, elegant passport cover in genuine leather. It has a passport pocket, a document pocket and 4 card slots, with no clasp to fiddle with.',
      'It measures 14 x 9.5 x 1 cm, so it slips easily into a bag or jacket. Add a few bronze charms for a classic look, or colourful and flag charms and a name for a personalised travel gift.',
    ],
  },
};

export async function generateStaticParams() {
  return Object.keys(PAGES).map((type) => ({ type }));
}

export async function generateMetadata({ params }) {
  const { type } = await params;
  const page = PAGES[type];
  if (!page) return buildMetadata({ title: 'Passport Cases', description: 'Personalised passport cases with charms.', path: '/passport-cases/economy' });
  const product = Products.cases.find((c) => c.type === page.caseType);
  return buildMetadata({
    title: page.title,
    description: page.description,
    path: `/passport-cases/${type}`,
    image: product?.colors?.[0]?.image,
  });
}

/** Standard delivery of one case, with the times stated on the Shipping page. */
const shippingJsonLd = ({ country, cost, minDays, maxDays }) => ({
  '@type': 'OfferShippingDetails',
  shippingRate: { '@type': 'MonetaryAmount', value: cost.toFixed(2), currency: 'GBP' },
  shippingDestination: { '@type': 'DefinedRegion', addressCountry: country },
  deliveryTime: {
    '@type': 'ShippingDeliveryTime',
    handlingTime: { '@type': 'QuantitativeValue', minValue: 2, maxValue: 3, unitCode: 'DAY' },
    transitTime: { '@type': 'QuantitativeValue', minValue: minDays, maxValue: maxDays, unitCode: 'DAY' },
  },
});

/** Product structured data so Google can show price, stock and delivery in results. */
function productJsonLd(type, page, product) {
  const url = absoluteUrl(`/passport-cases/${type}`);
  const specs = product.specifications || {};
  const features = [
    specs.passportCapacity,
    specs.rfid?.toLowerCase() === 'yes' ? 'RFID protection' : null,
    specs.material,
    specs.closure && !/^no /i.test(specs.closure) ? specs.closure : null,
    specs.cardSlots ? `${specs.cardSlots} card slots` : null,
  ].filter(Boolean);

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: CASE_PAGE_NAMES[page.caseType],
    description: `${page.description} ${features.join(', ')}.`,
    sku: `HC-${page.caseType.toUpperCase()}`,
    brand: { '@type': 'Brand', name: SITE_NAME },
    category: 'Apparel & Accessories > Handbags, Wallets & Cases > Passport Wallets',
    material: specs.material,
    image: (product.colors || []).filter((c) => !c.hidden).map((c) => absoluteUrl(c.image)),
    url,
    offers: {
      '@type': 'Offer',
      url,
      price: Number(product.basePrice).toFixed(2),
      priceCurrency: 'GBP',
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: SITE_NAME },
      shippingDetails: [
        shippingJsonLd({ country: 'GB', cost: UK_DELIVERY_GBP, minDays: 3, maxDays: 5 }),
        shippingJsonLd({ country: 'US', cost: US_DELIVERY_ONE_CASE_GBP, minDays: 10, maxDays: 15 }),
      ],
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'GB',
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: 14,
        returnMethod: 'https://schema.org/ReturnByMail',
        returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
      },
    },
  };
}

export default async function PassportCasesPage({ params }) {
  const { type } = await params;
  const page = PAGES[type];
  const product = page && Products.cases.find((c) => c.type === page.caseType);

  return (
    <>
      {page && product && (
        <>
          <JsonLd data={productJsonLd(type, page, product)} />
          <JsonLd
            data={breadcrumbJsonLd([
              { name: 'Home', path: '/' },
              { name: CASE_PAGE_NAMES[page.caseType], path: `/passport-cases/${type}` },
            ])}
          />
        </>
      )}
      <PassportCases />
      {page && (
        <PageStory title={page.storyTitle} links={ALL_LINKS.filter((l) => l.href !== `/passport-cases/${type}`)}>
          {page.story.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </PageStory>
      )}
    </>
  );
}
