import React from 'react';
import SectionHeader from './SectionHeader';
import ReadyDesigns from '../../ReadyDesigns';

const ReadyMadeSection = () => (
  <section className="mx-auto max-w-7xl px-4 py-14 md:px-8 md:py-20">
    <SectionHeader
      eyebrow="Ready to go"
      title="Already designed for you"
      subtitle="Charms glued on, one fixed price."
      linkHref="/ready-made"
      linkLabel="See all designs"
    />
    <ReadyDesigns slugs={['disney', 'explorer', 'beach-vibes', 'london']} headingAs="h3" />
  </section>
);

export default ReadyMadeSection;
