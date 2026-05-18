import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Filter, Grid, List, ChevronDown, Search, Check } from 'lucide-react';
import { ProductCard } from '../components/product/ProductCard';
import { useCategories, useProducts } from '../hooks/useProducts';
import { getApiErrorMessage } from '../lib/api';
import { cn } from '../lib/utils';
import { Category, ProductUI } from '../types';

const PRODUCTS_PER_PAGE = 12;
const GENDER_OPTIONS = [
  { label: 'Homme', value: 'male' },
  { label: 'Femme', value: 'female' },
  { label: 'Unisexe', value: 'unisex' },
] as const;
const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'XXL'] as const;
const COLOR_SWATCH_FALLBACKS: Record<string, string> = {
  black: '#000000',
  white: '#ffffff',
  red: '#c1121f',
  navy: '#1b2a41',
  khaki: '#78866b',
  grey: '#6b7280',
  gray: '#6b7280',
  blue: '#2563eb',
  green: '#16a34a',
  yellow: '#facc15',
  gold: '#f59e0b',
  purple: '#7c3aed',
  pink: '#ec4899',
  orange: '#f97316',
  brown: '#92400e',
  beige: '#d6c6a5',
};

const flattenCategories = (items: unknown, seen = new Set<string>()): Category[] => {
  if (!Array.isArray(items)) return [];

  return items.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];

    const category = item as Category;
    const key = String(category.id ?? '');
    if (!key || seen.has(key)) return [];
    seen.add(key);

    return [category, ...flattenCategories(category.children, seen)];
  });
};

export const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  
  const category = searchParams.get('category') || '';
  const searchQuery = searchParams.get('search') || '';
  const sortBy = searchParams.get('sort') || '-created_at';
  const gender = searchParams.get('gender') || '';
  const size = searchParams.get('size') || '';
  const color = searchParams.get('color') || '';
  const minPrice = searchParams.get('min_price') || '';
  const maxPrice = searchParams.get('max_price') || '';
  const inStockOnly = searchParams.get('in_stock') === 'true';
  const pageParam = Number(searchParams.get('page') || '1');
  const page = Number.isFinite(pageParam) && pageParam > 0 ? Math.floor(pageParam) : 1;

  const {
    data: categoriesData,
    isLoading: categoriesLoading,
    isError: categoriesError,
  } = useCategories();
  const categories = useMemo(() => flattenCategories(categoriesData), [categoriesData]);
  
  const productQueryParams = new URLSearchParams();
  if (category) productQueryParams.set('category', category);
  if (searchQuery) productQueryParams.set('search', searchQuery);
  if (sortBy) productQueryParams.set('ordering', sortBy);
  if (gender) productQueryParams.set('gender', gender);
  if (size) productQueryParams.set('size', size);
  if (color) productQueryParams.set('color', color);
  if (minPrice) productQueryParams.set('min_price', minPrice);
  if (maxPrice) productQueryParams.set('max_price', maxPrice);
  if (inStockOnly) productQueryParams.set('in_stock', 'true');

  const endpoint = `products/${productQueryParams.toString() ? `?${productQueryParams.toString()}` : ''}`;
  const { data: productsData, isLoading, error } = useProducts(endpoint);
  const shopErrorMessage = error
    ? getApiErrorMessage(error, 'Impossible de charger les produits pour le moment.')
    : '';
  const allProducts = useMemo(
    () => (Array.isArray(productsData?.results) ? productsData.results : []),
    [productsData]
  );
  const totalCount = typeof productsData?.count === 'number' ? productsData.count : allProducts.length;
  const usesBackendPagination = totalCount > allProducts.length;
  const totalPages = usesBackendPagination
    ? (productsData?.totalPages || 1)
    : Math.max(1, Math.ceil(allProducts.length / PRODUCTS_PER_PAGE));
  const products = usesBackendPagination
    ? allProducts
    : allProducts.slice((page - 1) * PRODUCTS_PER_PAGE, page * PRODUCTS_PER_PAGE);
  const pageSize = usesBackendPagination ? Math.max(allProducts.length, 1) : PRODUCTS_PER_PAGE;
  const startItem = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = totalCount === 0 ? 0 : Math.min((page - 1) * pageSize + products.length, totalCount);
  
  const updateSearchParams = (newParams: Record<string, string>) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(newParams).forEach(([key, value]) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
    setSearchParams(params, { replace: true });
  };

  const handleCategoryChange = (cat: string) => {
    updateSearchParams({ category: cat || '', page: '1' });
  };

  const [searchInput, setSearchInput] = useState(searchQuery);
  
  useEffect(() => {
    setSearchInput(searchQuery);
  }, [searchQuery]);

  const handleSearch = () => {
    updateSearchParams({ search: searchInput || '', page: '1' });
  };

  const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchInput(e.target.value);
  };

  const handleSortChange = (sort: string) => {
    updateSearchParams({ sort, page: '1' });
  };

  const handleGenderChange = (nextGender: string) => {
    updateSearchParams({ gender: gender === nextGender ? '' : nextGender, page: '1' });
  };

  const handleSizeChange = (nextSize: string) => {
    updateSearchParams({ size: size === nextSize ? '' : nextSize, page: '1' });
  };

  const handleColorChange = (nextColor: string) => {
    updateSearchParams({ color: color === nextColor ? '' : nextColor, page: '1' });
  };

  const [minPriceInput, setMinPriceInput] = useState(minPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(maxPrice);

  const handleStockToggle = () => {
    updateSearchParams({ in_stock: inStockOnly ? '' : 'true', page: '1' });
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  useEffect(() => {
    setMinPriceInput(minPrice);
  }, [minPrice]);

  useEffect(() => {
    setMaxPriceInput(maxPrice);
  }, [maxPrice]);

  const handleApplyPrice = () => {
    const normalizedMin = minPriceInput.replace(/[^\d]/g, '');
    const normalizedMax = maxPriceInput.replace(/[^\d]/g, '');

    if (normalizedMin && normalizedMax && Number(normalizedMin) > Number(normalizedMax)) {
      updateSearchParams({ min_price: normalizedMax, max_price: normalizedMin, page: '1' });
      return;
    }

    updateSearchParams({ min_price: normalizedMin, max_price: normalizedMax, page: '1' });
  };

  useEffect(() => {
    if (page > totalPages && totalPages > 0) {
      updateSearchParams({ page: String(totalPages) });
    }
  }, [page, totalPages]);

  const paginationStart = Math.max(1, totalPages <= 5 ? 1 : Math.min(page - 2, totalPages - 4));
  const paginationLength = Math.min(5, totalPages);
  const visiblePages = Array.from({ length: paginationLength }, (_, index) => paginationStart + index);

  const colorOptions = useMemo(() => {
    const colorMap = new Map<string, string>();

    allProducts.forEach((product) => {
      product.colors.forEach((productColor) => {
        const key = productColor.name.trim();
        if (!key) return;

        const existingHex = colorMap.get(key);
        if (!existingHex) {
          const fallbackHex = COLOR_SWATCH_FALLBACKS[key.toLowerCase()] || '#9ca3af';
          colorMap.set(key, productColor.hex || fallbackHex);
        }
      });
    });

    if (color && !colorMap.has(color)) {
      colorMap.set(color, COLOR_SWATCH_FALLBACKS[color.toLowerCase()] || '#9ca3af');
    }

    return Array.from(colorMap.entries()).map(([name, hex]) => ({ name, hex }));
  }, [allProducts, color]);

  return (
    <div className="pt-40 pb-20 min-h-screen bg-[#080808]">
      {/* Breadcrumbs & Header */}
      <section className="container mx-auto px-6 mb-16">
        <div className="text-white/30 text-[10px] font-bold uppercase tracking-[0.3em] mb-6">
          <Link to="/" className="hover:text-gold transition-colors">ACCUEIL</Link>
          <span className="mx-2">›</span>
          <span className="text-white/60">BOUTIQUE</span>
        </div>
        <div className="relative inline-block mb-12">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-7xl md:text-8xl font-display text-white uppercase leading-none"
          >
            NOTRE BOUTIQUE
          </motion.h1>
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: '100px' }}
            className="h-1.5 bg-gold mt-4"
          />
        </div>
      </section>

      <section className="container mx-auto px-6">
        <div className="flex flex-col lg:flex-row gap-16">
          {/* Sidebar Filters */}
          <aside className="lg:w-64 flex-shrink-0 space-y-12">
            {/* Search Bar */}
            <div className="relative mb-12">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40 w-4 h-4" />
              <input
                type="text"
                value={searchInput}
                onChange={handleSearchInputChange}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Rechercher un produit..."
                className="w-full pl-10 pr-4 py-4 bg-white/5 border border-white/20 rounded-none text-white/80 placeholder-white/40 focus:outline-none focus:border-gold text-sm font-bold tracking-wider"
              />
              <button
                onClick={handleSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
                aria-label="Rechercher"
              >
                <Search size={16} />
              </button>
            </div>

            {/* Categories */}
            <div>
              <h3 className="text-white font-display text-sm uppercase tracking-[0.2em] mb-8">Catégories</h3>
              {categoriesLoading ? (
                <div className="text-[11px] font-bold uppercase tracking-widest text-white/30">Chargement...</div>
              ) : categoriesError ? (
                <div className="text-[11px] font-bold uppercase tracking-widest text-red-400/80">
                  Catégories indisponibles
                </div>
              ) : (
                <ul className="space-y-4">
                <li 
                  onClick={() => handleCategoryChange('')}
                  className={cn(
                    "flex items-center justify-between text-[11px] font-bold uppercase tracking-widest cursor-pointer transition-colors",
                    !category ? "text-gold" : "text-white/60 hover:text-white"
                  )}
                >
                  <span>Toutes</span>
                  <span className="text-[9px] opacity-40">({totalCount})</span>
                </li>
                {categories.map((cat) => (
                  <li 
                    key={cat.id}
                    onClick={() => handleCategoryChange(cat.slug)}
                    className={cn(
                      "flex items-center justify-between text-[11px] font-bold uppercase tracking-widest cursor-pointer transition-colors",
                      category === cat.slug ? "text-gold" : "text-white/60 hover:text-white"
                    )}
                  >
                    <span>{cat.name}</span>
                    <span className="text-[9px] opacity-40">({cat.nb_products})</span>
                  </li>
                ))}
                </ul>
              )}
            </div>

            {/* Gender */}
            <div>
              <h3 className="text-white font-display text-sm uppercase tracking-[0.2em] mb-8">Genre</h3>
              <div className="space-y-4">
                {GENDER_OPTIONS.map((option) => (
                  <label key={option.value} className="flex items-center gap-3 cursor-pointer group">
                    <div className={cn(
                      "w-4 h-4 border flex items-center justify-center transition-colors",
                      gender === option.value ? "bg-gold border-gold text-black" : "border-white/20 group-hover:border-white"
                    )}>
                      {gender === option.value && <Check size={10} />}
                    </div>
                    <input
                      type="checkbox"
                      checked={gender === option.value}
                      onChange={() => handleGenderChange(option.value)}
                      className="sr-only"
                    />
                    <span className="text-[11px] font-bold uppercase tracking-widest text-white/60 group-hover:text-white">
                      {option.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Sizes */}
            <div>
              <h3 className="text-white font-display text-sm uppercase tracking-[0.2em] mb-8">Tailles</h3>
              <div className="grid grid-cols-3 gap-2">
                {SIZE_OPTIONS.map((option) => (
                  <button
                    key={option}
                    onClick={() => handleSizeChange(option)}
                    className={cn(
                      "h-10 border text-[10px] font-bold transition-all",
                      size === option ? "bg-gold border-gold text-black" : "border-white/10 text-white/40 hover:border-white hover:text-white"
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            {/* Price */}
            <div>
              <h3 className="text-white font-display text-sm uppercase tracking-[0.2em] mb-8">Prix (FCFA)</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    min={0}
                    value={minPriceInput}
                    onChange={(e) => setMinPriceInput(e.target.value)}
                    placeholder="Min"
                    className="w-full bg-white/5 border border-white/20 px-3 py-2 text-[11px] font-bold tracking-widest text-white/80 placeholder-white/30 focus:outline-none focus:border-gold"
                  />
                  <input
                    type="number"
                    min={0}
                    value={maxPriceInput}
                    onChange={(e) => setMaxPriceInput(e.target.value)}
                    placeholder="Max"
                    className="w-full bg-white/5 border border-white/20 px-3 py-2 text-[11px] font-bold tracking-widest text-white/80 placeholder-white/30 focus:outline-none focus:border-gold"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleApplyPrice}
                    className="flex-1 h-9 bg-gold text-black text-[10px] font-bold uppercase tracking-widest hover:opacity-90 transition-opacity"
                  >
                    Appliquer
                  </button>
                  <button
                    onClick={() => {
                      setMinPriceInput('');
                      setMaxPriceInput('');
                      updateSearchParams({ min_price: '', max_price: '', page: '1' });
                    }}
                    className="h-9 px-3 border border-white/20 text-white/70 text-[10px] font-bold uppercase tracking-widest hover:text-white hover:border-white transition-colors"
                  >
                    Réinitialiser
                  </button>
                </div>
              </div>
            </div>

            {/* Colors */}
            <div>
              <h3 className="text-white font-display text-sm uppercase tracking-[0.2em] mb-8">Couleurs</h3>
              <div className="flex flex-wrap gap-3">
                {colorOptions.map((option) => (
                  <button
                    key={option.name}
                    onClick={() => handleColorChange(option.name)}
                    className={cn(
                      "w-6 h-6 cursor-pointer border transition-all",
                      color === option.name ? "border-gold p-0.5" : "border-transparent hover:border-white/40"
                    )}
                    aria-label={`Filtrer par couleur ${option.name}`}
                    title={option.name}
                  >
                    <div className="w-full h-full" style={{ backgroundColor: option.hex }} />
                  </button>
                ))}
              </div>
            </div>

            {/* Availability */}
            <div>
              <h3 className="text-white font-display text-sm uppercase tracking-[0.2em] mb-8">Disponibilité</h3>
              <label className="flex items-center gap-3 cursor-pointer group">
                <div className={cn(
                  "w-4 h-4 border flex items-center justify-center transition-colors",
                  inStockOnly ? "bg-gold border-gold text-black" : "border-white/20 group-hover:border-white"
                )}>
                  {inStockOnly && <Check size={10} />}
                </div>
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={handleStockToggle}
                  className="sr-only"
                />
                <span className="text-[11px] font-bold uppercase tracking-widest text-white/60 group-hover:text-white">
                  En stock uniquement
                </span>
              </label>
            </div>
          </aside>

          {/* Main Content */}
          <div className="flex-1">
            {/* Top Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-12 pb-8 border-b border-white/5">
              <span className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em]">
                AFFICHAGE DE <span className="text-white">{startItem}-{endItem}</span> SUR {totalCount} PRODUITS
              </span>
              <div className="flex items-center gap-8">
                <div className="flex items-center gap-3 relative">
                  <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest">TRIER PAR:</span>
                  <select 
                    onChange={(e) => handleSortChange(e.target.value)}
                    value={sortBy}
                    className="bg-transparent border border-white/20 px-3 py-1 text-[10px] font-bold text-white uppercase tracking-widest cursor-pointer hover:text-gold transition-colors appearance-none"
                  >
                    <option value="-created_at">Nouveautés</option>
                    <option value="base_price">Prix croissant</option>
                    <option value="-base_price">Prix décroissant</option>
                  </select>
                </div>
                <div className="flex items-center gap-4 border-l border-white/10 pl-8">
                  <button 
                    onClick={() => setViewMode('grid')}
                    className={cn("transition-colors", viewMode === 'grid' ? "text-gold" : "text-white/20 hover:text-white")}
                  >
                    <Grid size={18} />
                  </button>
                  <button 
                    onClick={() => setViewMode('list')}
                    className={cn("transition-colors", viewMode === 'list' ? "text-gold" : "text-white/20 hover:text-white")}
                  >
                    <List size={18} />
                  </button>
                </div>
              </div>
            </div>

            {/* Product Grid */}
            {error ? (
              <div className="text-center py-16 border border-red-500/20 bg-red-500/5">
                <h3 className="text-2xl text-white mb-2">Impossible de charger la boutique</h3>
                <p className="text-white/50 mb-6">{shopErrorMessage}</p>
                <button onClick={clearFilters} className="px-8 py-3 border border-white/20 text-white/60 hover:text-white hover:border-white transition-all text-sm uppercase tracking-wider">
                  Réinitialiser les filtres
                </button>
              </div>
            ) : isLoading ? (
              <div className="flex justify-center py-16">
                <div className="text-gold text-xl">Chargement des produits...</div>
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-16">
                <div className="text-6xl text-white/20 mb-4"><Filter size={64} /></div>
                <h3 className="text-2xl text-white mb-2">Aucun produit trouvé</h3>
                <p className="text-white/40 mb-8">Essayez d'ajuster vos filtres ou votre recherche.</p>
                <button onClick={clearFilters} className="px-8 py-3 border border-white/20 text-white/60 hover:text-white hover:border-white transition-all text-sm uppercase tracking-wider">
                  Effacer les filtres
                </button>
              </div>
            ) : (
              <div className={cn("grid gap-x-8 gap-y-12", viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1')}>
                {products.map((product: ProductUI) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-24 flex items-center justify-center gap-2">
                <button 
                  onClick={() => updateSearchParams({ page: Math.max(1, page - 1).toString() })}
                  disabled={page === 1}
                  className="w-10 h-10 border border-white/5 flex items-center justify-center text-white/20 hover:text-gold transition-colors disabled:opacity-50"
                >
                  <ChevronDown className="rotate-90" size={14} />
                </button>
                {visiblePages.map((visiblePage) => (
                  <button
                    key={visiblePage}
                    onClick={() => updateSearchParams({ page: visiblePage.toString() })}
                    className={cn(
                      "w-10 h-10 text-[11px] font-bold transition-all",
                      page === visiblePage ? "bg-gold text-black" : "bg-[#1a1a1a] text-white/40 hover:text-white hover:bg-white/10"
                    )}
                  >
                    {visiblePage}
                  </button>
                ))}
                <button 
                  onClick={() => updateSearchParams({ page: Math.min(totalPages, page + 1).toString() })}
                  disabled={page === totalPages}
                  className="w-10 h-10 border border-white/5 flex items-center justify-center text-white/20 hover:text-gold transition-colors disabled:opacity-50"
                >
                  <ChevronDown className="-rotate-90" size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
