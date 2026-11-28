import React from 'react';

const AddToCartButton = ({ product, onAdd, className, disabled = false, label = 'Add to Cart' }) => {
  const baseClasses =
    'btn-happy btn-sunny w-full px-4 py-3 text-sm font-inter';

  return (
    <button
      className={`${baseClasses} ${className || ''}`.trim()}
      onClick={() => !disabled && onAdd(product)}
      disabled={disabled}
    >
      {label}
    </button>
  );
};

export default AddToCartButton;
