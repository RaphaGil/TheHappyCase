import React from 'react';
import Link from 'next/link';

/**
 * Short "about this page" section shown under the products: a heading, a few
 * paragraphs and links to related pages. Plain HTML, so search engines can read it.
 */
const PageStory = ({ title, children, links = [] }) => (
  <section className="border-t border-[#30279f]/10 bg-white">
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-8 md:py-16">
      <h2 className="text-h2 text-[#30279f]">{title}</h2>
      <div className="mt-4 space-y-4 leading-relaxed text-gray-600 font-inter">{children}</div>
      {links.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-2">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="inline-block rounded-full bg-[#eef0ff] px-4 py-2 text-sm font-semibold text-[#30279f] transition-colors hover:bg-[#ffd93d] font-inter"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  </section>
);

export default PageStory;
