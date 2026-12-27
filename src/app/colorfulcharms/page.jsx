import { buildMetadata } from '@/lib/seo';
import ColorfulCharms from '@/component/ColorfulCharms';

export const metadata = buildMetadata({
  title: "Colourful Passport Case Charms",
  description: 'Fun, colourful enamel charms for your passport case. Choose your favourites and we glue them to your personalised case.',
  path: '/charms/colorful',
});

export default function ColorfulCharmsPage() {
  return <ColorfulCharms />;
}
