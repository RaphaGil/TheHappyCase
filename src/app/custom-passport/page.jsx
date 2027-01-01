import { breadcrumbJsonLd, buildMetadata, JsonLd } from '@/lib/seo';
import { Suspense } from 'react';
import CustomPassportHolderPageClient from './CustomPassportHolderPageClient';
import CreateYoursLoading from '@/component/CreateYours/CreateYoursLoading';

export const metadata = buildMetadata({
  title: "Design Your Own Custom Passport Holder",
  description: 'Design your own custom passport holder online. Pick a case and colour, add colourful, bronze or flag charms and a name. Handmade with love.',
  path: '/custom-passport',
});

export default function CustomPassportHolderPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Create yours', path: '/custom-passport' }])} />
      <Suspense fallback={<CreateYoursLoading />}>
        <CustomPassportHolderPageClient />
      </Suspense>
    </>
  );
}
