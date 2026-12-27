import { buildMetadata } from '@/lib/seo';
import BronzeCharms from '@/component/BronzeCharms';

export const metadata = buildMetadata({
  title: "Bronze Passport Case Charms",
  description: 'Classic bronze travel charms for your passport case. Choose your favourites and we glue them to your personalised case.',
  path: '/charms/bronze',
});

export default function BronzeCharmsPage() {
  return <BronzeCharms />;
}
