import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, Heart, Share2, ChevronRight, Star, ShieldCheck, Truck, RotateCcw } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '../components/ui/Button';
import { ProductCard } from '../components/product/ProductCard';
import { useProduct, useProducts } from '../hooks/useProducts';
import { useAddToCart } from '../hooks/useCart';
import { ProductUI } from '../types';
import api from '../lib/api';
import { extractApiErrorMessage } from '../lib/account';

export const ProductDetail = () => {
  const { slug } = useParams();
  const { data: product, isLoading, isError } = useProduct(slug || '');
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [addToCartError, setAddToCartError] = useState('');
  const [addToCartSuccess, setAddToCartSuccess] = useState('');
  const [wishlistError, setWishlistError] = useState('');
  const [wishlistSuccess, setWishlistSuccess] = useState('');
  const addToCartMutation = useAddToCart();
  const addToWishlistMutation = useMutation({
    mutationFn: async (productId: string) => {
      const response = await api.post(`wishlist/add/${productId}/`);
      return response.data;
    },
  });

  const safeProduct = useMemo(
    () => (product as ProductUI | undefined) || null,
    [product]
  );
  const { data: allProducts } = useProducts();
  const relatedProducts = (allProducts?.results || [])
    .filter((p: ProductUI) => p.category === safeProduct?.category && p.id !== safeProduct?.id)
    .slice(0, 4);

  useEffect(() => {
    setSelectedImage(0);
    setQuantity(1);
    setSelectedSize(safeProduct?.sizes[0] || '');
    setSelectedColor(safeProduct?.colors[0]?.name || '');
  }, [safeProduct?.id]);

  const selectedVariant = useMemo(() => {
    if (!safeProduct) return null;
    const bySizeAndColor = safeProduct.variants.find(
      (variant) => variant.size === selectedSize && variant.color === selectedColor
    );
    if (bySizeAndColor) return bySizeAndColor;
    const bySize = safeProduct.variants.find((variant) => variant.size === selectedSize);
    if (bySize) return bySize;
    const byColor = safeProduct.variants.find((variant) => variant.color === selectedColor);
    if (byColor) return byColor;
    return safeProduct.variants[0] || null;
  }, [safeProduct, selectedSize, selectedColor]);

  const handleAddToCart = async () => {
    if (!safeProduct) return;

    if (selectedVariant && selectedVariant.stock <= 0) {
      setAddToCartError('Ce produit est en rupture de stock.');
      setAddToCartSuccess('');
      return;
    }

    setAddToCartError('');
    setAddToCartSuccess('');

    try {
      const payload = selectedVariant?.id
        ? { variant_id: selectedVariant.id, quantity }
        : { product_id: safeProduct.id, quantity };
      await addToCartMutation.mutateAsync(payload);
      setAddToCartSuccess('Produit ajoute au panier.');
    } catch (error) {
      const message =
        (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Impossible d’ajouter ce produit au panier.';
      setAddToCartError(message);
      setAddToCartSuccess('');
    }
  };

  const handleAddToWishlist = async () => {
    if (!safeProduct?.id) return;

    setWishlistError('');
    setWishlistSuccess('');

    try {
      await addToWishlistMutation.mutateAsync(String(safeProduct.id));
      setWishlistSuccess('Produit ajouté aux favoris.');
    } catch (error) {
      setWishlistError(extractApiErrorMessage(error, 'Connectez-vous pour ajouter ce produit aux favoris.'));
    }
  };

  if (isLoading) {
    return <div className="pt-32 flex justify-center items-center h-64"><div className="text-gold text-xl">Chargement...</div></div>;
  }

  if (isError || !safeProduct) {
    return (
      <div className="pt-32 pb-20">
        <div className="container mx-auto px-6 text-center">
          <h1 className="text-4xl md:text-6xl mb-6">PRODUIT INTROUVABLE</h1>
          <p className="text-white/50 font-modern uppercase tracking-widest mb-10">
            Ce produit n&apos;est plus disponible ou son lien est invalide.
          </p>
          <Link to="/shop">
            <Button variant="gold" size="lg" glow>RETOUR À LA BOUTIQUE</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-32 pb-20">
      {/* Breadcrumbs */}
      <div className="container mx-auto px-6 mb-12">
        <div className="flex items-center gap-2 text-[10px] font-modern uppercase tracking-widest text-white/40">
          <Link to="/" className="hover:text-gold transition-colors">Accueil</Link>
          <ChevronRight size={12} />
          <Link to="/shop" className="hover:text-gold transition-colors">Boutique</Link>
          <ChevronRight size={12} />
          <Link to={`/shop?category=${safeProduct.categorySlug || safeProduct.category}`} className="hover:text-gold transition-colors">{safeProduct.category}</Link>
          <ChevronRight size={12} />
          <span className="text-white">{safeProduct.name}</span>
        </div>
      </div>

      <div className="container mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-16 mb-32">
        {/* Images Section */}
        <div className="flex flex-col md:flex-row gap-6">
          {/* Thumbnails */}
          <div className="order-2 md:order-1 flex md:flex-col gap-4">
            {safeProduct.images.map((img, i) => (
              <button
                key={i}
                onClick={() => setSelectedImage(i)}
                className={`w-20 aspect-[3/4] border-2 transition-all overflow-hidden ${
                  selectedImage === i ? 'border-gold' : 'border-transparent opacity-50 hover:opacity-100'
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
          
          {/* Main Image */}
          <div className="order-1 md:order-2 flex-grow aspect-[3/4] bg-concrete relative overflow-hidden group">
            <AnimatePresence mode="wait">
              <motion.img
                key={selectedImage}
                initial={{ opacity: 0, scale: 1.1 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.5 }}
                src={safeProduct.images[selectedImage]}
                alt={safeProduct.name}
                className="w-full h-full object-cover"
              />
            </AnimatePresence>
            <div className="absolute top-6 left-6 flex flex-col gap-2">
              {safeProduct.badges.map(badge => (
                <span key={badge} className="bg-electric-purple text-white text-[10px] font-bold px-3 py-1 uppercase tracking-widest">
                  {badge}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Info Section */}
        <div className="flex flex-col">
          <div className="mb-8">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center gap-1 text-gold">
                {[1, 2, 3, 4, 5].map(i => (
                  <Star key={i} size={14} fill={i <= Math.floor(safeProduct.rating) ? 'currentColor' : 'none'} />
                ))}
              </div>
              <span className="text-white/40 text-xs font-modern uppercase tracking-widest">{safeProduct.reviewsCount} AVIS CLIENTS</span>
            </div>
            <h1 className="text-5xl md:text-7xl mb-4 leading-none">{safeProduct.name}</h1>
            <div className="flex items-center gap-4">
              <span className="text-3xl font-modern font-bold text-gold">{safeProduct.price.toLocaleString()} FCFA</span>
              {safeProduct.originalPrice && (
                <span className="text-xl font-modern text-white/30 line-through">{safeProduct.originalPrice.toLocaleString()} FCFA</span>
              )}
            </div>
          </div>

          <p className="text-white/60 font-modern leading-relaxed mb-10 max-w-xl">
            {safeProduct.description}
          </p>

          {/* Options */}
          <div className="space-y-10 mb-12">
            {/* Colors */}
            <div>
              <h4 className="text-xs font-modern uppercase tracking-widest text-white/40 mb-4">Couleur: <span className="text-white">{selectedColor}</span></h4>
              <div className="flex gap-4">
                {safeProduct.colors.map(color => (
                  <button
                    key={color.name}
                    onClick={() => setSelectedColor(color.name)}
                    className={`w-10 h-10 rounded-full border-2 p-1 transition-all ${
                      selectedColor === color.name ? 'border-gold' : 'border-transparent'
                    }`}
                  >
                    <div className="w-full h-full rounded-full" style={{ backgroundColor: color.hex }} />
                  </button>
                ))}
              </div>
            </div>

            {/* Sizes */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-modern uppercase tracking-widest text-white/40">Taille: <span className="text-white">{selectedSize}</span></h4>
                <button className="text-[10px] font-modern uppercase tracking-widest text-gold border-b border-gold/30 hover:border-gold transition-colors">Guide des tailles</button>
              </div>
              <div className="flex flex-wrap gap-3">
                {safeProduct.sizes.map(size => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`min-w-[60px] h-12 border font-modern text-sm uppercase tracking-widest transition-all ${
                      selectedSize === size ? 'bg-white text-deep-black border-white' : 'border-white/10 text-white/60 hover:border-white'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity & Add to Cart */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex items-center border border-white/10 h-16">
                <button 
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-12 h-full text-white/40 hover:text-white transition-colors"
                >-</button>
                <span className="w-12 text-center font-modern">{quantity}</span>
                <button 
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-12 h-full text-white/40 hover:text-white transition-colors"
                >+</button>
              </div>
              <Button
                variant="gold"
                size="lg"
                className="flex-grow h-16 flex items-center justify-center gap-3"
                glow
                onClick={handleAddToCart}
                disabled={addToCartMutation.isPending}
              >
                <ShoppingBag size={20} />
                {addToCartMutation.isPending ? 'AJOUT...' : 'AJOUTER AU PANIER'}
              </Button>
              <button
                className="w-16 h-16 border border-white/10 flex items-center justify-center text-white hover:text-gold hover:border-gold transition-all"
                onClick={handleAddToWishlist}
                disabled={addToWishlistMutation.isPending}
              >
                <Heart size={24} />
              </button>
            </div>
            {addToCartSuccess && (
              <p className="text-green-300 text-xs font-bold uppercase tracking-widest">{addToCartSuccess}</p>
            )}
            {addToCartError && (
              <p className="text-red-300 text-xs font-bold uppercase tracking-widest">{addToCartError}</p>
            )}
            {wishlistSuccess && (
              <p className="text-green-300 text-xs font-bold uppercase tracking-widest">{wishlistSuccess}</p>
            )}
            {wishlistError && (
              <p className="text-red-300 text-xs font-bold uppercase tracking-widest">{wishlistError}</p>
            )}
          </div>

          {/* Features */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-10 border-t border-white/5">
            <div className="flex items-center gap-3 text-white/60">
              <Truck size={20} className="text-gold" />
              <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase tracking-widest">Livraison</span>
                <span className="text-[9px] font-modern uppercase">48h - 72h</span>
              </div>
            </div>
            <div className="flex items-center gap-3 text-white/60">
              <RotateCcw size={20} className="text-gold" />
              <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase tracking-widest">Retours</span>
                <span className="text-[9px] font-modern uppercase">Sous 14 jours</span>
              </div>
            </div>
            <div className="flex items-center gap-3 text-white/60">
              <ShieldCheck size={20} className="text-gold" />
              <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase tracking-widest">Paiement</span>
                <span className="text-[9px] font-modern uppercase">100% Sécurisé</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs / Details */}
      <section className="container mx-auto px-6 mb-32">
        <div className="border-b border-white/5 flex gap-12 mb-12">
          {['Description', 'Détails Techniques', 'Avis (48)'].map((tab, i) => (
            <button key={tab} className={`pb-4 font-display text-xl uppercase tracking-widest transition-all ${i === 0 ? 'text-gold border-b-2 border-gold' : 'text-white/30 hover:text-white'}`}>
              {tab}
            </button>
          ))}
        </div>
        <div className="max-w-3xl">
          <p className="text-white/60 font-modern leading-relaxed mb-6">
            Inspiré par l'architecture brutale et la culture rave des années 90, ce produit incarne l'ADN de Chivasking. Chaque détail a été pensé pour offrir une expérience sensorielle unique, alliant robustesse urbaine et finitions haute couture.
          </p>
          <ul className="space-y-4 text-white/60 font-modern text-sm">
            <li className="flex items-center gap-3"><span className="w-1.5 h-1.5 bg-gold rounded-full" /> 100% Coton Premium 450 GSM</li>
            <li className="flex items-center gap-3"><span className="w-1.5 h-1.5 bg-gold rounded-full" /> Broderie haute densité fil d'or</li>
            <li className="flex items-center gap-3"><span className="w-1.5 h-1.5 bg-gold rounded-full" /> Coupe Oversize structurée</li>
            <li className="flex items-center gap-3"><span className="w-1.5 h-1.5 bg-gold rounded-full" /> Fabriqué dans nos ateliers partenaires</li>
          </ul>
        </div>
      </section>

      {/* Related Products */}
      <section className="container mx-auto px-6">
        <h2 className="text-4xl md:text-6xl mb-12">VOUS AIMEREZ AUSSI</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {relatedProducts.map(p => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
};
