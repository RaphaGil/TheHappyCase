import { buildMetadata } from '@/lib/seo';
import About from '@/component/About';

export const metadata = buildMetadata({
  title: "About Us: Handmade Passport Holders",
  description: 'Meet The Happy Case: personalised passport holders with charms, started by a travel enthusiast, designed by you and handmade with love for every journey.',
  path: '/about',
});

export default function AboutPage() {
  return <About />;
}
