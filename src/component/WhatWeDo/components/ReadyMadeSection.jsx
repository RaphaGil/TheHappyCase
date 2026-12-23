import React from 'react';
import SectionHeader from './SectionHeader';
import ReadyDesigns from '../../ReadyDesigns';

const ReadyMadeSection = () => (
  <section className="mx-auto max-w-7xl px-4 py-14 md:px-8 md:py-20">
    <SectionHeader
      eyebrow="Ready to go"
      title="Already designed for you"
      subtitle="Charms glued on, one fixed price. Just choose your colour."
      linkHref="/ready-made"
      linkLabel="See all designs"
    />
    <ReadyDesigns slugs={['disney', 'explorer', 'beach-vibes', 'around-the-world']} />
  </section>
);

export default ReadyMadeSection;
