import { buildMetadata } from '@/lib/seo';
import FAQ from '@/component/FAQ';

export const metadata = buildMetadata({
  title: "Passport Holder FAQs: Sizes, Charms & Delivery",
  description: 'Answers about our personalised passport holders: charms, names, sizes, RFID protection, delivery times, returns and payment.',
  path: '/faq',
});

export default function FAQPage() {
  return <FAQ />;
}
