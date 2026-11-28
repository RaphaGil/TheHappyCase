import React from 'react';

const Item = ({ children, icon }) => (
  <li className="flex items-center gap-1.5">
    <span className="text-[#30279f]" aria-hidden="true">{icon}</span>
    {children}
  </li>
);

/** Small reassurance row shown under the buy buttons. */
const TrustRow = () => {
  return (
    <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-gray-600 font-inter">
      <Item
        icon={
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="5" y="11" width="14" height="9" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
        }
      >
        Secure checkout
      </Item>
      <Item
        icon={
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
          </svg>
        }
      >
        Handmade with love
      </Item>
    </ul>
  );
};

export default TrustRow;
