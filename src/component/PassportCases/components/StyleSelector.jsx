import React from 'react';

/** Case style picker as one segmented control. */
const StyleSelector = ({ cases, selectedCaseType, onCaseTypeChange, isCaseTypeSoldOut, getCaseDisplayName }) => (
  <div role="radiogroup" aria-label="Style" className="grid grid-cols-3 gap-1 rounded-full bg-[#eef0ff] p-1">
    {cases.map((c) => {
      const selected = selectedCaseType === c.type;
      const soldOut = isCaseTypeSoldOut(c.type);
      return (
        <button
          key={c.type}
          type="button"
          role="radio"
          aria-checked={selected}
          disabled={soldOut}
          onClick={() => onCaseTypeChange(c.type)}
          className={`rounded-full px-2 py-2.5 text-center text-sm font-semibold leading-tight transition-all duration-200 font-inter ${
            selected ? 'bg-[#30279f] text-white shadow-md' : 'text-[#30279f] hover:bg-white/70'
          } ${soldOut ? 'cursor-not-allowed opacity-50' : ''}`}
        >
          {getCaseDisplayName(c.type)}
          {soldOut && <span className="block text-[11px] font-medium">Sold out</span>}
        </button>
      );
    })}
  </div>
);

export default StyleSelector;
