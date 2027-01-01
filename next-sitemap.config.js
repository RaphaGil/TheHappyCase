/**
 * Generates out/sitemap.xml and out/robots.txt after `next build` (see "postbuild" in package.json).
 * This is the single source for both files.
 * @type {import('next-sitemap').IConfig}
 */
import fs from 'fs';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://thehappycase.store';

// Pages that should never be indexed (transactional, account or admin pages).
// They carry a noindex tag. Do not block them in robots.txt: Google must open a page to see that tag.
const PRIVATE_PATHS = [
  '/cart',
  '/checkout',
  '/login',
  '/payment-success',
  '/my-orders',
  '/authentication',
  '/dashboard',
];

// Redirect-only or duplicate pages: kept out of the sitemap so Google indexes the main URL
const NOT_IN_SITEMAP = [
  ...PRIVATE_PATHS.flatMap((p) => [p, `${p}/*`]),
  '/charms',
  '/passport-cases',
  '/colorfulcharms',
  '/bronzecharms',
  '/flags',
  '/refundpolicy',
  '/404',
  '/_not-found',
];

const img = (path) => siteUrl + path;

// Every ready-made design picture is listed, so new designs are added by themselves
const readyDesigns = JSON.parse(fs.readFileSync('src/data/readyDesigns.json', 'utf8'));
const designImage = (slug) => img(`/images/ReadyDesigns/${slug}.webp`);

// Representative images per page for Google Image search
const PAGE_IMAGES = {
  '/': [img('/og-image.jpg'), img('/images/SmartCase/economycaselightpink.webp')],
  '/custom-passport': [img('/images/SmartCase/economycaselightpink.webp'), img('/images/FirstClassCase/firstclasscasebrown.webp')],
  '/custom-passport-case': ['happy-traveller', 'world-traveller', 'travel-with-love', 'old-school-explorer'].map(designImage),
  '/gifts-for-travellers': ['travel-with-love', 'dad', 'couple-wine', 'baby-traveller'].map(designImage),
  '/ready-made': readyDesigns.map((d) => designImage(d.slug)),
  '/passport-cases/economy': [img('/images/SmartCase/economycaselightpink.webp'), img('/images/SmartCase/economycasejeansblue.webp'), img('/images/SmartCase/economycaseblack.webp')],
  '/passport-cases/first-class': [img('/images/FirstClassCase/firstclasscasebrown.webp'), img('/images/FirstClassCase/firstclasscasepink.webp')],
  '/passport-cases/business-class': [img('/images/BusinessClassCase/businessclasscasegray.webp'), img('/images/BusinessClassCase/businessclasscasepink.webp')],
  '/charms/colorful': [img('/images/ColorfulPins/heartglobe.webp'), img('/images/ColorfulPins/airplane.webp')],
  '/charms/bronze': [img('/images/BronzePins/airplane.webp'), img('/images/BronzePins/globe.webp')],
  '/charms/flags': [img('/images/Flags/france.webp'), img('/images/Flags/brazil.webp')],
};

const PRIORITY = {
  '/': 1,
  '/custom-passport-case': 0.95,
  '/custom-passport': 0.95,
  '/passport-cases/economy': 0.9,
  '/passport-cases/first-class': 0.9,
  '/passport-cases/business-class': 0.9,
  '/charms/colorful': 0.85,
  '/charms/bronze': 0.85,
  '/charms/flags': 0.85,
  '/ready-made': 0.9,
  '/gifts-for-travellers': 0.9,
  '/about': 0.6,
  '/faq': 0.7,
  '/shipping': 0.6,
  '/returns': 0.5,
  '/privacypolicy': 0.3,
};

export default {
  siteUrl,
  outDir: 'out',
  generateRobotsTxt: true,
  generateIndexSitemap: false,
  exclude: NOT_IN_SITEMAP,
  robotsTxtOptions: {
    policies: [{ userAgent: '*', allow: '/' }],
  },
  transform: async (config, path) => {
    // Next exports some folders with their original casing; always publish lowercase URLs
    const loc = path.toLowerCase() === path ? path : path.toLowerCase();
    const changefreq = loc === '/' ? 'daily' : loc.startsWith('/passport-cases') || loc.startsWith('/charms') ? 'weekly' : 'monthly';
    return {
      loc,
      changefreq,
      priority: PRIORITY[loc] ?? 0.5,
      images: (PAGE_IMAGES[loc] || []).map((url) => ({ loc: new URL(url) })),
    };
  },
};
