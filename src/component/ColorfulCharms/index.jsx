'use client';

import React from 'react';
import Products from '../../data/products.json';
import CharmsPage from '../Charms/CharmsPage';
import { filterColorfulCharms } from '../../data/filterFunctions';

const ColorfulCharms = () => {
  const colorfulPins = Products.pins.colorful;

  return (
    <CharmsPage
      title="Colorful Charms"
      description="Pick your favourites, design your case and we'll glue the charms on for you."
      pins={colorfulPins}
      categories={[
        { key: 'all', label: 'ALL' },
        { key: 'drinks', label: 'DRINKS' },
        { key: 'food', label: 'FOOD' },
        { key: 'travel', label: 'TRAVEL' },
        { key: 'inspiration', label: 'INSPIRATION' },
        { key: 'flags', label: 'FLAGS' },
        { key: 'disney', label: 'DISNEY' }
      ]}
      filterFunction={filterColorfulCharms}
      defaultPrice={2.0}
      categoryName="colorful"
      searchPlaceholder="Search charms..."
      callToActionLinks={[
        { path: '/custom-passport', label: 'Start Creating' },
        { path: '/bronzecharms', label: 'Bronze Charms' },
        { path: '/flags', label: 'Flags' }
      ]}
    />
  );
};

export default ColorfulCharms;

