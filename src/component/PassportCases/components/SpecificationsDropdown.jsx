import React, { useState } from 'react';

// Inline SVG chevron - avoids FontAwesome flash (big black tick) on page load
const ChevronIcon = ({ isOpen }) => (
  <svg
    className={`w-4 h-4 text-[#30279f] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden
  >
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
  </svg>
);

const SpecificationsDropdown = ({
  specifications,
  isOpen,
  onToggle,
  variant = 'dropdown', // 'card' = rounded "Details" card that opens and closes on its own
}) => {
  const [cardOpen, setCardOpen] = useState(false);

  if (!specifications) return null;

  // Capacity and RFID protection are already shown in the highlights box above,
  // so they are left out here (and "RFID Protection" is dropped from Features).
  const hasRfid = specifications.rfid?.toLowerCase() === 'yes';
  const features = (specifications.features || '')
    .split(',')
    .map((f) => f.trim())
    .filter((f) => f && !(hasRfid && /rfid/i.test(f)))
    .join(', ');
  const rows = [
    ['Dimensions', specifications.dimensions],
    ['Weight', specifications.weight],
    // Genuine leather is promoted to the highlights box, so only list other materials here
    ['Material', /genuine leather/i.test(specifications.material || '') ? null : specifications.material],
    ['Closure', specifications.closure],
    ['Card slots', specifications.cardSlots],
    ['Interior', specifications.interior?.trim()],
    ['RFID protection', hasRfid ? null : specifications.rfid],
    ['Features', features],
    ['Care', specifications.care],
  ].filter(([, value]) => value);

  if (variant === 'card') {
    return (
      <section className="rounded-3xl bg-[#fffbd6]">
        <button
          type="button"
          onClick={() => setCardOpen((o) => !o)}
          aria-expanded={cardOpen}
          aria-controls="case-details-list"
          className="flex w-full items-center justify-between rounded-3xl px-5 py-3 text-left sm:px-6"
        >
          <h2 id="case-details-title" className="text-lg text-[#30279f]">Details</h2>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white">
            <ChevronIcon isOpen={cardOpen} />
          </span>
        </button>
        {/* Always in the page (just hidden when closed) so search engines can read the details */}
          <dl id="case-details-list" className={`${cardOpen ? 'flex' : 'hidden'} flex-col px-5 pb-4 sm:px-6`}>
            {rows.map(([label, value]) => (
              <div key={label} className="flex items-start justify-between gap-6 border-t border-[#30279f]/10 py-2">
                <dt className="text-xs text-gray-600 font-inter">{label}</dt>
                <dd className="text-right text-xs font-medium text-gray-900 font-inter">{value}</dd>
              </div>
            ))}
          </dl>
      </section>
    );
  }


  return (
    <div className="border-y border-[#30279f]/10">
      <button
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between py-4 text-sm font-semibold text-gray-900 hover:text-[#30279f] transition-colors font-inter"
      >
        <span>Specifications</span>
        <ChevronIcon isOpen={isOpen} />
      </button>
      {isOpen && (
        <dl className="flex flex-col pb-4">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-start justify-between gap-6 border-b border-[#30279f]/5 py-2">
              <dt className="text-sm text-gray-500 font-inter">{label}</dt>
              <dd className="text-right text-sm text-gray-900 font-inter">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
};

export default SpecificationsDropdown;
