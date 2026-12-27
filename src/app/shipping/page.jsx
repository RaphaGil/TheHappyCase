import { buildMetadata } from '@/lib/seo';
import ShippingPolicy from '@/component/ShippingPolicy';

export const metadata = buildMetadata({
  title: "Shipping & Delivery",
  description: 'Personalised passport case delivery: £3 in the UK, from £14 to the USA with all taxes and fees included. Dispatched in 2–3 business days.',
  path: '/shipping',
});

export default function ShippingPage() {
  return <ShippingPolicy />;
}
