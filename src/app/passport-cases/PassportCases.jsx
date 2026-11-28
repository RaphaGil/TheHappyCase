'use client';

import React from 'react';
import PageHeader from '@/component/Shared/PageHeader';
import LoadingState from '../../component/PassportCases/components/LoadingState';
import StyleSelector from '../../component/PassportCases/components/StyleSelector';
import ImageGallery from '../../component/PassportCases/components/ImageGallery';
import ColorSelection from '../../component/PassportCases/components/ColorSelection';
import SpecificationsDropdown from '../../component/PassportCases/components/SpecificationsDropdown';
import ProductInfo from '../../component/PassportCases/components/ProductInfo';
import PriceAndCTA from '../../component/PassportCases/components/PriceAndCTA';
import TrustRow from '../../component/PassportCases/components/TrustRow';
import CharmsBestSellers from '../../component/WhatWeDo/components/CharmsBestSellers';
import Reviews from '../../component/Review';
import { usePassportCases } from '../../hooks/passportcases/usePassportCases';
import { getCaseDisplayName, getColorName } from '../../utils/passportcases/helpers';

const PassportCases = () => {
  const {
    selectedCaseType,
    selectedColor,
    selectedDetailImage,
    quantity,
    quantityError,
    productsWithQuantities,
    selectedCase,
    currentImage,
    detailImages,
    handleCaseTypeChange,
    handleColorChange,
    handleDetailImageClick,
    handleAddToCart,
    handleIncrementQuantity,
    handleDecrementQuantity,
    isSelectedColorSoldOut,
    isColorSoldOut,
    isCaseTypeSoldOut,
  } = usePassportCases();

  // Show loading state only until case data is ready (inventory loads in background)
  if (!selectedCase || !selectedCase.images || selectedCase.images.length === 0) {
    return <LoadingState />;
  }


  return (
    <div className="min-h-screen bg-white">
      {/* Same header band as the other shop pages; the product name stays as the page's h1 below */}
      <PageHeader
        title="Passport Cases"
        headingAs="p"
        crumbs={[{ href: '/', label: 'Home' }, { href: '/passport-cases', label: 'Passport cases' }]}
        subtitle="Handmade passport cases you can personalise with charms and a name. Pick a style and colour to get started."
      />
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 pb-14 md:py-10 md:pb-20">

        {/* Photos and Details on the left; one buying card on the right (stacked on phones) */}
        <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-[1.1fr_1fr] lg:gap-12">
          <div>
            {/* Phones: style and colour options first, above the photo */}
            <div className="mb-4 space-y-4 md:hidden">
              <StyleSelector
                cases={productsWithQuantities.cases}
                selectedCaseType={selectedCaseType}
                onCaseTypeChange={handleCaseTypeChange}
                isCaseTypeSoldOut={isCaseTypeSoldOut}
                getCaseDisplayName={getCaseDisplayName}
              />
              <ColorSelection
                colors={selectedCase.colors}
                selectedColor={selectedColor}
                onColorChange={handleColorChange}
                isColorSoldOut={isColorSoldOut}
                getColorName={getColorName}
              />
            </div>
            <ImageGallery
              currentImage={currentImage}
              detailImages={detailImages}
              selectedDetailImage={selectedDetailImage}
              selectedCase={selectedCase}
              isSelectedColorSoldOut={isSelectedColorSoldOut}
              onDetailImageClick={handleDetailImageClick}
            />
            <div className="mt-6">
              <SpecificationsDropdown specifications={selectedCase.specifications} variant="card" />
            </div>
          </div>

          <div className="rounded-3xl bg-white p-5 shadow-[0_8px_30px_rgba(48,39,159,0.08)] ring-1 ring-[#30279f]/10 sm:p-7 md:sticky md:top-24">
            {/* Visually hidden: the style control shows the case name and the price is on Add to Cart,
                but search engines and screen readers still need the page heading */}
            <h1 className="sr-only">
              {getCaseDisplayName(selectedCaseType)} Passport Case
            </h1>

            <div className="hidden md:block">
              <StyleSelector
                cases={productsWithQuantities.cases}
                selectedCaseType={selectedCaseType}
                onCaseTypeChange={handleCaseTypeChange}
                isCaseTypeSoldOut={isCaseTypeSoldOut}
                getCaseDisplayName={getCaseDisplayName}
              />
            </div>

            <div className="hidden md:mt-6 md:block">
              <ColorSelection
                colors={selectedCase.colors}
                selectedColor={selectedColor}
                onColorChange={handleColorChange}
                isColorSoldOut={isColorSoldOut}
                getColorName={getColorName}
              />
            </div>

            <div className="hidden border-t border-[#30279f]/10 md:my-6 md:block" />
            <ProductInfo specifications={selectedCase.specifications} plain />
            <div className="my-6 border-t border-[#30279f]/10" />

            <PriceAndCTA
              showPrice={false}
              selectedCase={selectedCase}
              selectedCaseType={selectedCaseType}
              selectedColor={selectedColor}
              quantity={quantity}
              quantityError={quantityError}
              currentImage={currentImage}
              isSelectedColorSoldOut={isSelectedColorSoldOut}
              onIncrementQuantity={handleIncrementQuantity}
              onDecrementQuantity={handleDecrementQuantity}
              onAddToCart={handleAddToCart}
            />
            <div className="mt-4">
              <TrustRow />
            </div>
          </div>
        </div>
      </div>

      {/* Inspiration and social proof below the product */}
      <CharmsBestSellers />
      <Reviews />
    </div>
  );
};

export default PassportCases;
