// src/pages/ProductsPage.tsx - Fixed version without infinite loops
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Filter } from 'lucide-react';
import { SEOHead } from '../components/SEO/SEOHead';
import { ProductGrid } from '../components/Products/ProductGrid';
import { useStore } from '../store/useStore';

export const ProductsPage: React.FC = () => {
  const { category } = useParams<{ category: string }>();
  const { products, loading, error, fetchProducts, currentCategoryFilter } = useStore();
  const [sortBy, setSortBy] = useState('name');
  
  // Use ref to track if we've done initial load
  const hasInitializedRef = useRef(false);
  const lastCategoryRef = useRef<string | undefined>(undefined);

  const categories = ['all', 'clothing', 'accessories', 'shoes', 'bags'];

  // Memoize the current category to prevent unnecessary re-renders
  const currentCategory = category || 'all';

  console.log('📄 ProductsPage render:', {
    category: currentCategory,
    productsCount: products.length,
    loading,
    currentCategoryFilter,
    hasInitialized: hasInitializedRef.current,
    lastCategory: lastCategoryRef.current
  });

  // Single effect to handle ALL fetching logic
  useEffect(() => {
    console.log('🔄 ProductsPage: Fetch effect triggered');
    console.log('   Current category:', currentCategory);
    console.log('   Last category:', lastCategoryRef.current);
    console.log('   Has initialized:', hasInitializedRef.current);
    console.log('   Store filter:', currentCategoryFilter);

    // Check if we need to fetch
    const needsFetch = !hasInitializedRef.current || 
                      lastCategoryRef.current !== currentCategory ||
                      currentCategoryFilter !== (currentCategory === 'all' ? null : currentCategory);

    if (needsFetch) {
      console.log('✅ Fetching products for category:', currentCategory);
      
      // Update refs BEFORE fetching to prevent double-fetch
      hasInitializedRef.current = true;
      lastCategoryRef.current = currentCategory;

      if (currentCategory === 'all') {
        fetchProducts();
      } else {
        fetchProducts(currentCategory);
      }
    } else {
      console.log('⏭️ Skipping fetch - already have correct data');
    }
  }, [currentCategory]); // Only depend on currentCategory, not fetchProducts!

  // Separate effect for sorting (client-side only)
  const sortedProducts = React.useMemo(() => {
    if (products.length === 0) return [];

    console.log('📊 Sorting products:', { sortBy, count: products.length });
    
    const sorted = [...products].sort((a, b) => {
      switch (sortBy) {
        case 'price-low':
          return a.price - b.price;
        case 'price-high':
          return b.price - a.price;
        case 'name':
        default:
          return a.name.localeCompare(b.name);
      }
    });

    console.log('✅ Sorted products:', {
      count: sorted.length,
      first: sorted[0]?.name,
      sortBy
    });

    return sorted;
  }, [products, sortBy]);

  const handleCategoryChange = useCallback((newCategory: string) => {
    console.log('🎯 Manual category change:', newCategory);
    
    // Navigate to the new category URL - this will trigger useEffect via category param change
    window.history.pushState(null, '', 
      newCategory === 'all' ? '/products' : `/category/${newCategory}`
    );
    
    // Force re-render by updating ref
    lastCategoryRef.current = undefined;
    
    // Trigger fetch
    if (newCategory === 'all') {
      fetchProducts();
    } else {
      fetchProducts(newCategory);
    }
  }, [fetchProducts]);

  const handleSortChange = (newSort: string) => {
    console.log('📊 Sort changed to:', newSort);
    setSortBy(newSort);
  };

  console.log('📄 Rendering with:', {
    loading,
    productsCount: products.length,
    sortedCount: sortedProducts.length,
    currentCategory
  });

  return (
    <div className="min-h-screen">
      <SEOHead
        title={`${currentCategory !== 'all' ? currentCategory.charAt(0).toUpperCase() + currentCategory.slice(1) : 'All Products'} - Minimal Store`}
        description={`Browse our ${currentCategory !== 'all' ? currentCategory : 'complete'} collection of minimal fashion pieces.`}
        canonical={`https://minimal-store.com/${currentCategory !== 'all' ? `category/${currentCategory}` : 'products'}`}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-bold text-black mb-4"
          >
            {currentCategory !== 'all' 
              ? currentCategory.charAt(0).toUpperCase() + currentCategory.slice(1) 
              : 'All Products'}
          </motion.h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Discover our {currentCategory !== 'all' ? currentCategory : 'complete'} collection of carefully curated minimal fashion pieces.
          </p>
        </div>

        {/* Error State */}
        {error && !loading && (
          <div className="bg-red-50 border border-red-200 p-4 rounded mb-6">
            <div className="text-red-800">
              <strong>Error:</strong> {error}
            </div>
            <button 
              onClick={() => fetchProducts(currentCategory === 'all' ? undefined : currentCategory)}
              className="mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 space-y-4 md:space-y-0">
          <div className="flex items-center space-x-4">
            <Filter size={20} />
            <div className="flex flex-wrap gap-2">
              {categories.map(categoryName => (
                <button
                  key={categoryName}
                  onClick={() => handleCategoryChange(categoryName)}
                  className={`px-4 py-2 text-sm font-medium capitalize transition-colors ${
                    currentCategory === categoryName
                      ? 'bg-black text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {categoryName}
                </button>
              ))}
            </div>
          </div>
          
          <select
            value={sortBy}
            onChange={(e) => handleSortChange(e.target.value)}
            className="border border-gray-300 rounded px-3 py-2 bg-white"
          >
            <option value="name">Sort by Name</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
          </select>
        </div>

        {/* Products Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
            <p className="text-gray-500">Loading products...</p>
            <p className="text-xs text-gray-400 mt-2">
              Fetching {currentCategory === 'all' ? 'all products' : `products in "${currentCategory}"`}...
            </p>
          </div>
        ) : sortedProducts.length === 0 && !error ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No products found</h3>
            <p className="text-gray-500 mb-4">
              {currentCategory === 'all' 
                ? 'No products are available at the moment.' 
                : `No products found in the "${currentCategory}" category.`}
            </p>
            {currentCategory !== 'all' && (
              <button 
                onClick={() => handleCategoryChange('all')}
                className="px-4 py-2 bg-black text-white rounded hover:bg-gray-800"
              >
                View All Products
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="mb-4 text-sm text-gray-600">
              Showing {sortedProducts.length} product{sortedProducts.length !== 1 ? 's' : ''}
              {currentCategory !== 'all' && ` in "${currentCategory}"`}
            </div>
            <ProductGrid products={sortedProducts} />
          </>
        )}
      </div>
    </div>
  );
};