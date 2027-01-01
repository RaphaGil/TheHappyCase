'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import PageHeader from '@/component/Shared/PageHeader';
import Link from 'next/link';
import { useCart } from '../../context/CartContext';
import { useInventoryReady } from '../../hooks/useInventoryReady';
import InventoryAlertModal from '../../component/InventoryAlertModal';
import { getMaxAvailableQuantity } from '../../utils/inventory';
import { filterPinsByCategory } from '../../data/filterHelpers';

// Components
import CharmTypeTabs from '../../component/Charms/CharmTypeTabs';
import SubCategoryTabs from '../../component/Charms/SubCategoryTabs';
import SearchBar from '../../component/Charms/SearchBar';
import ResultsCount from '../../component/Charms/ResultsCount';
import CharmGridItemWithInventory from '../../component/Charms/CharmGridItemWithInventory';
import SimplePagination from '../../component/Charms/SimplePagination';
import EmptyState from '../../component/Charms/EmptyState';
import { CHARM_PAGE_NAMES } from '../../data/seoPages';
import AirplaneLoading from '../../component/Shared/AirplaneLoading';

// Utils
import { getProductsWithQuantities, getCharmPrice, getCharmCategory, getCharmName } from '../../utils/charms/helpers';
import {
  CHARM_TYPES,
  FLAGS_CATEGORIES,
  BRONZE_CATEGORIES,
  COLORFUL_CATEGORIES,
  ITEMS_PER_PAGE
} from '../../utils/charms/constants';

// Map URL path parameter (kebab-case) to internal charm type
const PATH_TO_TYPE = {
  'colorful': 'colorful',
  'bronze': 'bronze',
  'flags': 'flags',
  // Legacy support
  'Colorful': 'colorful',
  'Bronze': 'bronze',
  'Flags': 'flags',
};

// Map internal charm type to URL path parameter (kebab-case)
const TYPE_TO_PATH = {
  'colorful': 'colorful',
  'bronze': 'bronze',
  'flags': 'flags',
};

const Charms = () => {
  const params = useParams();
  const pathType = params?.type;
  const router = useRouter();
  const { addToCart, cart } = useCart();
  
  // Convert URL path parameter to internal charm type
  const initialCharmType = pathType && PATH_TO_TYPE[pathType] 
    ? PATH_TO_TYPE[pathType] 
    : 'colorful';
  
  const [selectedCharmType, setSelectedCharmType] = useState(initialCharmType);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedContinent, setSelectedContinent] = useState('all');
  const [selectedBronzeCategory, setSelectedBronzeCategory] = useState('all');
  const [selectedColorfulCategory, setSelectedColorfulCategory] = useState('all');
  const [bronzeCurrentPage, setBronzeCurrentPage] = useState(1);
  const [colorfulCurrentPage, setColorfulCurrentPage] = useState(1);
  const [flagsCurrentPage, setFlagsCurrentPage] = useState(1);
  const [showInventoryModal, setShowInventoryModal] = useState(false);
  const [inventoryMessage, setInventoryMessage] = useState('');
  const [inventoryType, setInventoryType] = useState('error');

  // Get all charms for selected type
  const getAllCharms = useCallback(() => {
    const productsWithQuantities = getProductsWithQuantities();
    if (selectedCharmType === 'colorful') {
      return (productsWithQuantities.pins.colorful || []).filter((charm) => !charm.hidden);
    } else if (selectedCharmType === 'bronze') {
      return (productsWithQuantities.pins.bronze || []).filter((charm) => !charm.hidden);
    } else if (selectedCharmType === 'flags') {
      return (productsWithQuantities.pins.flags || []).filter((charm) => !charm.hidden);
    }
    return [];
  }, [selectedCharmType]);

  // Filter charms based on search and category
  const filteredCharms = useMemo(() => {
    let charms = getAllCharms();
    
    // Apply search filter
    if (searchTerm) {
      charms = charms.filter(charm => 
        charm.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Apply category filter using filterHelpers
    const selectedCategory = 
      selectedCharmType === 'flags' ? selectedContinent :
      selectedCharmType === 'bronze' ? selectedBronzeCategory :
      selectedColorfulCategory;
    
    if (selectedCategory !== 'all') {
      charms = filterPinsByCategory(charms, selectedCharmType, selectedCategory);
    }
    
    return charms;
  }, [getAllCharms, searchTerm, selectedCharmType, selectedContinent, selectedBronzeCategory, selectedColorfulCategory]);

  // Pagination state management
  const getCurrentPage = useCallback(() => {
    if (selectedCharmType === 'bronze') return bronzeCurrentPage;
    if (selectedCharmType === 'colorful') return colorfulCurrentPage;
    if (selectedCharmType === 'flags') return flagsCurrentPage;
    return 1;
  }, [selectedCharmType, bronzeCurrentPage, colorfulCurrentPage, flagsCurrentPage]);

  const setCurrentPage = useCallback((page) => {
    if (selectedCharmType === 'bronze') setBronzeCurrentPage(page);
    if (selectedCharmType === 'colorful') setColorfulCurrentPage(page);
    if (selectedCharmType === 'flags') setFlagsCurrentPage(page);
  }, [selectedCharmType]);

  const currentPage = getCurrentPage();
  const totalPages = Math.ceil(filteredCharms.length / ITEMS_PER_PAGE);

  // Get paginated charms
  const displayedCharms = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return filteredCharms.slice(startIndex, endIndex);
  }, [filteredCharms, currentPage]);

  // Update charm type when URL path parameter changes
  useEffect(() => {
    if (pathType && PATH_TO_TYPE[pathType]) {
      const newType = PATH_TO_TYPE[pathType];
      setSelectedCharmType(newType);
    } else if (!pathType) {
      // If no path type, default to colorful
      setSelectedCharmType('colorful');
    }
  }, [pathType]);

  const handleCharmTypeChange = useCallback((type) => {
    setSelectedCharmType(type);
    setSelectedContinent('all');
    setSelectedBronzeCategory('all');
    setSelectedColorfulCategory('all');
    setBronzeCurrentPage(1);
    setColorfulCurrentPage(1);
    setFlagsCurrentPage(1);
    // Navigate to the new path based on the charm type
    const pathType = TYPE_TO_PATH[type] || 'Colorful';
    router.replace(`/charms/${pathType}`);
  }, [router]);

  const handleAddToCart = useCallback((charm) => {
    const product = {
      id: `charm-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: getCharmName(charm.name),
      price: getCharmPrice(charm, selectedCharmType),
      totalPrice: getCharmPrice(charm, selectedCharmType),
      image: charm.src,
      pin: charm,
      category: getCharmCategory(selectedCharmType),
      type: 'charm'
    };

    // Check stock availability before adding to cart
    const maxAvailable = getMaxAvailableQuantity(product, cart);
    
    if (maxAvailable !== null && maxAvailable === 0) {
      const charmDisplayName = charm.name || 'this charm';
      const errorMessage = `Oops! We don't have any more ${charmDisplayName} in stock right now, so you can't add more to your basket.`;
      setInventoryMessage(errorMessage);
      setInventoryType('error');
      setShowInventoryModal(true);
      return;
    }

    console.log('📌 Charms page - Adding charm to cart:', {
      charmName: charm.name,
      charmSrc: charm.src,
      category: getCharmCategory(selectedCharmType),
      product: product
    });
    addToCart(product);
  }, [selectedCharmType, cart, addToCart]);

  // Get category tabs based on selected charm type
  const getCategoryTabs = () => {
    if (selectedCharmType === 'flags') return FLAGS_CATEGORIES;
    if (selectedCharmType === 'bronze') return BRONZE_CATEGORIES;
    if (selectedCharmType === 'colorful') return COLORFUL_CATEGORIES;
    return [];
  };

  const getSelectedCategory = () => {
    if (selectedCharmType === 'flags') return selectedContinent;
    if (selectedCharmType === 'bronze') return selectedBronzeCategory;
    if (selectedCharmType === 'colorful') return selectedColorfulCategory;
    return 'all';
  };

  const handleCategoryChange = useCallback((category) => {
    if (selectedCharmType === 'flags') {
      setSelectedContinent(category);
      setFlagsCurrentPage(1);
    } else if (selectedCharmType === 'bronze') {
      setSelectedBronzeCategory(category);
      setBronzeCurrentPage(1);
    } else if (selectedCharmType === 'colorful') {
      setSelectedColorfulCategory(category);
      setColorfulCurrentPage(1);
    }
  }, [selectedCharmType]);

  const handleClearFilters = useCallback(() => {
    setSearchTerm('');
    if (selectedCharmType === 'flags') {
      setSelectedContinent('all');
      setFlagsCurrentPage(1);
    } else if (selectedCharmType === 'bronze') {
      setSelectedBronzeCategory('all');
      setBronzeCurrentPage(1);
    } else if (selectedCharmType === 'colorful') {
      setSelectedColorfulCategory('all');
      setColorfulCurrentPage(1);
    }
  }, [selectedCharmType]);


  return (
    <div className="min-h-screen bg-white">
      <PageHeader
        title={CHARM_PAGE_NAMES[selectedCharmType]}
        crumbs={[{ href: '/', label: 'Home' }, { href: '/charms/colorful', label: CHARM_PAGE_NAMES[selectedCharmType] }]}
        subtitle="Pick your favourites, design your case and we'll glue the charms on for you."
      />
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-10">

        {/* Filters Section */}
        <div className="pb-6">
          <CharmTypeTabs
            charmTypes={CHARM_TYPES}
            selectedType={selectedCharmType}
            onTypeChange={handleCharmTypeChange}
          />

          <SubCategoryTabs
            categories={getCategoryTabs()}
            selectedCategory={getSelectedCategory()}
            onCategoryChange={handleCategoryChange}
          />
        </div>

        {/* Search and Results Section */}
        <div className="mb-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <SearchBar
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            placeholder="Search charms..."
          />

          <ResultsCount
            count={filteredCharms.length}
            currentPage={currentPage}
            totalPages={totalPages}
          />
        </div>

        {/* Charms Grid */}
        {filteredCharms.length > 0 ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 content-start gap-3 sm:gap-4 md:gap-6 mb-12 min-h-[400px] sm:min-h-[600px]">
              {displayedCharms.map((charm, index) => (
                <CharmGridItemWithInventory
                  key={index}
                  charm={charm}
                  index={index}
                  charmType={selectedCharmType}
                  cart={cart}
                  charmPrice={getCharmPrice(charm, selectedCharmType)}
                />
              ))}
            </div>
            
            <SimplePagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />

            <div className="mt-12 flex flex-col items-center gap-5 rounded-3xl bg-[#30279f] px-6 py-10 text-center md:flex-row md:justify-between md:px-12 md:text-left">
              <div>
                <p className="font-brand text-2xl text-white md:text-3xl">Want your charms pre-glued?</p>
                <p className="mt-1 text-sm text-white/80 font-inter">Design your case online and we&apos;ll put it together for you.</p>
              </div>
              <Link href="/custom-passport" className="btn-happy btn-sunny flex-shrink-0 font-inter">
                Design yours
              </Link>
            </div>
          </>
        ) : (
          <EmptyState
            message="No charms found"
            onClearFilters={handleClearFilters}
          />
        )}
      </div>
      
      {/* Inventory Alert Modal */}
      <InventoryAlertModal
        show={showInventoryModal}
        onClose={() => {
          setShowInventoryModal(false);
          setInventoryMessage('');
        }}
        message={inventoryMessage}
        type={inventoryType}
      />
    </div>
  );
};

export default Charms;
