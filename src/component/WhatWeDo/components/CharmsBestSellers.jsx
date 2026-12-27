'use client';

import React from 'react';
import Link from 'next/link';
import SectionHeader from './SectionHeader';
import { charmsBestSellers } from '../../../data/data';
import { normalizeImagePath } from '../../../utils/imagePath';

const collectionFor = (src) =>
  src.includes('/BronzePins/') ? 'Bronze' : src.includes('/Flags/') ? 'Flag' : 'Colourful';

const CharmsBestSellers = () => (
  <section className="section-lemon">
    <div className="mx-auto max-w-7xl px-4 py-14 md:px-8 md:py-20">
      <SectionHeader
        eyebrow="Customer favourites"
        title="Best selling charms"
        subtitle="The charms our travellers pick again and again."
        linkHref="/charms"
        linkLabel="View all charms"
      />
      <ul className="mx-auto flex max-w-[36rem] flex-wrap justify-center gap-3 sm:gap-4 md:gap-6 lg:max-w-[60rem]">
        {charmsBestSellers.map((charm, i) => {
          return (
            <li
              key={`${charm.src}-${i}`}
              className="w-[calc((100%-1.5rem)/3)] sm:w-[calc((100%-2rem)/3)] md:w-[calc((100%-3rem)/3)] lg:w-[calc((100%-6rem)/5)]"
            >
              <Link
                href={charm.href}
                className="card-happy group flex h-full flex-col overflow-hidden"
                aria-label={`Shop ${charm.name} charm`}
              >
                <div className="relative aspect-square bg-white">
                  <span className="absolute left-1.5 top-1.5 z-10 rounded-full bg-[#30279f] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#ffd93d] font-inter sm:left-2.5 sm:top-2.5 sm:px-2 sm:text-[10px]">
                    Bestseller
                  </span>
                  <img
                    src={normalizeImagePath(charm.src)}
                    alt={charm.name}
                    className="absolute inset-0 top-5 m-auto h-[56%] w-[56%] object-contain transition-transform duration-300 group-hover:scale-110 sm:top-0"
                    loading="lazy"
                    decoding="async"
                    width="160"
                    height="160"
                  />
                </div>
                <div className="flex flex-1 flex-col border-t border-[#30279f]/5 px-2 py-2 sm:px-3 sm:py-2.5">
                  <p className="text-xs font-medium text-gray-500 font-inter">
                    {collectionFor(charm.src)}
                    <span className="hidden sm:inline"> charm</span>
                  </p>
                  <p className="text-sm font-medium leading-snug text-gray-900 font-inter line-clamp-3">{charm.name}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  </section>
);

export default CharmsBestSellers;
