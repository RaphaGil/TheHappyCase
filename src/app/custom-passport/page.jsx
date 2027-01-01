import { breadcrumbJsonLd, buildMetadata, JsonLd } from '@/lib/seo';
import { Suspense } from 'react';
import CustomPassportHolderPageClient from './CustomPassportHolderPageClient';
import CreateYoursLoading from '@/component/CreateYours/CreateYoursLoading';

export const metadata = buildMetadata({
  title: "Passport Holder Designer: Create Yours Online",
  description: 'Use our online designer to create your passport holder. Pick a case and colour, place colourful, bronze or flag charms and add a name. Handmade with love.',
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
