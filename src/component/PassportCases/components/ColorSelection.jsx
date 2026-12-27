import React from 'react';

const ColorSelection = ({ 
  colors: allColors, 
  selectedColor, 
  onColorChange, 
  isColorSoldOut,
  getColorName 
}) => {
  const colors = allColors.filter((c) => !c.hidden);
  return (
    <div role="group" aria-label="Colour">
      {/* Phones: swatches sit close together and wrap, centred. Tablet/desktop: balanced grid rows. */}
      <div
        className="flex flex-wrap justify-center gap-x-1 gap-y-3 md:grid md:justify-normal md:gap-x-2"
        style={{ gridTemplateColumns: `repeat(${colors.length <= 6 ? colors.length : Math.ceil(colors.length / 2)}, minmax(0, 1fr))` }}
      >
        {colors.map((colorOption, index) => {
          const colorSoldOut = isColorSoldOut(colorOption.color);
          const colorName = getColorName(colorOption.image);
          return (
            <div key={index} className="flex w-16 flex-col items-center sm:gap-1 md:w-auto">
              <button
                onClick={() => {
                  if (!colorSoldOut) {
                    onColorChange(colorOption.color);
                  }
                }}
                disabled={colorSoldOut}
                aria-label={colorSoldOut ? `${colorName || 'Colour'} (sold out)` : colorName || `Colour ${index + 1}`}
                aria-pressed={selectedColor === colorOption.color}
                className={`w-10 h-10 rounded-full border-2 border-white transition-all duration-200 relative shadow-sm ${
 selectedColor === colorOption.color
 ? 'ring-2 ring-[#30279f] ring-offset-1'
 : 'ring-1 ring-gray-200 hover:ring-[#30279f]/50'
 } ${colorSoldOut ? 'cursor-not-allowed opacity-40' : ''}`}
                style={{ backgroundColor: colorOption.color }}
                title={colorSoldOut ? 'Sold Out' : colorName || `Color ${index + 1}`}
              />
              {colorSoldOut ? (
                <span className="text-xs mt-1 text-red-600 font-medium text-center font-inter">Sold out</span>
              ) : (
                colorName && (
                  <span className="text-xs text-gray-600 text-center mt-1 font-inter leading-tight">
                    {colorName}
                  </span>
                )
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ColorSelection;
