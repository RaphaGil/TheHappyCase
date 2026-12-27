'use client';

import React from 'react';
import Products from '../../data/products.json';
import CharmsPage from '../Charms/CharmsPage';
import { filterBronzeCharms } from '../../data/filterFunctions';

const BronzeCharms = () => {
  const bronzePins = Products.pins.bronze;

  return (
    <CharmsPage
      title="Bronze Charms"
      description="Pick your favourites, design your case and we'll glue the charms on for you."
      pins={bronzePins}
      categories={[
        { key: 'all', label: 'ALL' },
        { key: 'travel', label: 'TRAVEL' },
        { key: 'landmarks', label: 'LANDMARKS' },
        { key: 'animals', label: 'ANIMALS' },
        { key: 'symbols', label: 'SYMBOLS' }
      ]}
      filterFunction={filterBronzeCharms}
      defaultPrice={1.0}
      categoryName="bronze"
      searchPlaceholder="Search charms..."
      inlineTabs={true}
      callToActionLinks={[
        { path: '/custom-passport', label: 'Start Creating' },
        { path: '/colorfulcharms', label: 'Colorful Charms' },
        { path: '/flags', label: 'Flags' }
      ]}
    />
  );
};

export default BronzeCharms;

