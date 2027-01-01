import Charms from '../CharmsPage';
import Products from '@/data/products.json';
import PageStory from '@/component/Shared/PageStory';
import { CHARM_PAGE_NAMES } from '@/data/seoPages';
import { buildMetadata, JsonLd, breadcrumbJsonLd, absoluteUrl } from '@/lib/seo';

const ALL_LINKS = [
  { href: '/charms/colorful', label: 'Colourful charms' },
  { href: '/charms/bronze', label: 'Bronze charms' },
  { href: '/charms/flags', label: 'Flag charms' },
  { href: '/custom-passport', label: 'Design your own passport holder' },
  { href: '/ready-made', label: 'Ready-made designs' },
];

const PAGES = {
  colorful: {
    title: 'Colourful Charms for Passport Holders',
    description:
      'Colourful travel charms for your passport holder: planes, globes, suitcases, food, pets and more. Choose your favourites and we glue them on your case.',
    storyTitle: 'Make a passport holder with colourful charms',
    story:
      'Choose from planes, globes, suitcases, cameras, beach days, food, sports and pets to tell your own travel story. Colourful charms look bright on a plain case, and you can mix them with bronze and flag charms.',
  },
  bronze: {
    title: 'Bronze Charms for Passport Covers',
    description:
      'Classic bronze travel charms for your passport cover: landmarks, planes, globes and more. Choose your favourites and we glue them to your personalised case.',
    storyTitle: 'Make a passport cover with bronze charms',
    story:
      'Bronze charms give a passport cover a timeless, vintage look. Choose planes, globes, cameras and landmarks such as the Statue of Liberty and the pyramids. They look lovely on our genuine leather cases.',
  },
  flags: {
    title: 'Country Flag Charms for Passport Covers',
    description:
      'Country flag charms for your passport cover. Show where you are from or everywhere you have been. Choose your flags and we glue them to your case.',
    storyTitle: 'Make a passport cover with country flags',
    story:
      'Add the flag of the country you come from, the places you have visited or the trip you are dreaming about. Flag charms go well with plane and globe charms, and make a personal gift for someone who loves to travel.',
  },
};

export async function generateStaticParams() {
  return Object.keys(PAGES).map((type) => ({ type }));
}

export async function generateMetadata({ params }) {
  const { type } = await params;
  const page = PAGES[type] || PAGES.colorful;
  const first = Products.pins?.[type]?.find((p) => !p.hidden);
  return buildMetadata({
    title: page.title,
    description: page.description,
    path: `/charms/${PAGES[type] ? type : 'colorful'}`,
    image: first?.src,
  });
}

export default async function CharmsPage({ params }) {
  const { type } = await params;
  const page = PAGES[type];
  const pins = (Products.pins?.[type] || []).filter((p) => !p.hidden);

  return (
    <>
      {page && (
        <>
          <JsonLd
            data={{
              '@context': 'https://schema.org',
              '@type': 'CollectionPage',
              name: CHARM_PAGE_NAMES[type],
              description: page.description,
              url: absoluteUrl(`/charms/${type}`),
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: pins.length,
                itemListElement: pins.slice(0, 20).map((p, i) => ({
                  '@type': 'ListItem',
                  position: i + 1,
                  name: p.name,
                  image: absoluteUrl(p.src),
                })),
              },
            }}
          />
          <JsonLd
            data={breadcrumbJsonLd([
              { name: 'Home', path: '/' },
              { name: CHARM_PAGE_NAMES[type], path: `/charms/${type}` },
            ])}
          />
        </>
      )}
      <Charms />
      {page && (
        <PageStory title={page.storyTitle} links={ALL_LINKS.filter((l) => l.href !== `/charms/${type}`)}>
          <p>{page.story}</p>
          <p>
            Charms are sold together with a passport case. Pick your case, place the charms where you want them and we
            glue them on for you.
          </p>
        </PageStory>
      )}
    </>
  );
}
