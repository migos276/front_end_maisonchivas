import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight, Play, Quote } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { ProductCard } from '../components/product/ProductCard';
import { useProducts, useFeaturedProducts, useNewDrops, useTrendingProducts } from '../hooks/useProducts';
import { cn } from '../lib/utils';
import { ProductUI } from '../types';

const slides = [
  {
    title: "NOUVELLE COLLECTION PRINTEMPS 👑",
    subtitle: "L'élégance du bitume rencontre le prestige de la couronne.",
    image: "https://picsum.photos/seed/street1/1920/1080",
    cta: "EXPLORER LE DROP"
  },
  {
    title: "SNEAKERS & ACCESSOIRES 🔥",
    subtitle: "Des pièces limitées pour ceux qui règnent sans s'excuser.",
    image: "https://picsum.photos/seed/sneakers_hero/1920/1080",
    cta: "VOIR LES KICKS"
  },
  {
    title: "SOLDES JUSQU'À -50% ⚡",
    subtitle: "Le royaume est en fête. Profitez des archives à prix réduit.",
    image: "https://picsum.photos/seed/sale_hero/1920/1080",
    cta: "SHOPPER LES SOLDES"
  }
];

const getFlashSaleCountdown = () => {
  const now = new Date();
  const nextMidnight = new Date(now);
  nextMidnight.setHours(24, 0, 0, 0);

  const diff = nextMidnight.getTime() - now.getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);

  return [
    { label: 'HEURES', val: String(hours).padStart(2, '0') },
    { label: 'MINUTES', val: String(minutes).padStart(2, '0') },
    { label: 'SECONDES', val: String(seconds).padStart(2, '0') }
  ];
};

export const Home = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [flashSaleCountdown, setFlashSaleCountdown] = useState(getFlashSaleCountdown);
  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 500], [0, 200]);

  const { data: allProductsData, isLoading: productsLoading } = useProducts('products/', { staleTime: 300000 });
  const allProducts = allProductsData?.results || [];
  const { data: featuredProducts } = useFeaturedProducts();
  const { data: newDrops } = useNewDrops();
  const { data: trending } = useTrendingProducts();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setFlashSaleCountdown(getFlashSaleCountdown());
    }, 1000);

    return () => clearInterval(timer);
  }, []);


  return (
    <div className="overflow-hidden bg-[#080808]">
      {/* Hero Section */}
      <section className="relative h-[800px] w-full overflow-hidden bg-[#080808] flex items-center">
        <div className="container mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 items-center relative z-10">
          <div className="max-w-2xl">
            <motion.p
              initial={{ x: -30, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              className="text-gold font-sans font-bold tracking-[0.4em] text-[11px] mb-6 uppercase"
            >
              DROP 04 // SPRING 2024
            </motion.p>
            <motion.h1
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="text-8xl md:text-[120px] font-display leading-[0.85] mb-8 uppercase text-white font-bold"
            >
              NOUVELLE<br />
              ERE REGALE
            </motion.h1>
            <motion.p
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-white/50 font-sans text-sm max-w-md mb-12 leading-relaxed uppercase tracking-widest"
            >
              L'élégance du bitume rencontre le prestige de la couronne. Découvrez la collection "The Sovereign Street".
            </motion.p>
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              <Button variant="gold" size="lg" className="px-12 py-6 text-[11px] font-bold tracking-[0.2em] uppercase rounded-none">
                EXPLORER LE DROP
              </Button>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1 }}
            className="hidden lg:block relative h-[700px]"
          >
            <img 
              src="https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&q=80&w=1000" 
              alt="Hero Mannequin" 
              className="w-full h-full object-contain"
            />
          </motion.div>
        </div>

        {/* Slider Controls */}
        <div className="absolute bottom-12 right-12 flex gap-4 z-20">
          <button className="w-12 h-12 border border-white/10 flex items-center justify-center text-gold hover:bg-gold hover:text-black transition-all">
            <ChevronLeft size={20} />
          </button>
          <button className="w-12 h-12 border border-white/10 flex items-center justify-center text-gold hover:bg-gold hover:text-black transition-all">
            <ChevronRight size={20} />
          </button>
        </div>
      </section>

      {/* Brand Marquee */}
      <section className="py-16 bg-[#080808] border-y border-white/5 overflow-hidden">
        <motion.div
          animate={{ x: [0, -1000] }}
          transition={{ repeat: Infinity, duration: 30, ease: "linear" }}
          className="flex items-center gap-24 whitespace-nowrap"
        >
          {['SUPREME', 'OFF-WHITE', 'BALENCIAGA', 'STUSSY', 'NIKE LAB', 'MAISONCHIVAS', 'SUPREME'].map((brand, i) => (
            <span key={i} className="text-white/20 font-display text-4xl tracking-[0.2em] uppercase">{brand}</span>
          ))}
          {['SUPREME', 'OFF-WHITE', 'BALENCIAGA', 'STUSSY', 'NIKE LAB', 'MAISONCHIVAS', 'SUPREME'].map((brand, i) => (
            <span key={i} className="text-white/20 font-display text-4xl tracking-[0.2em] uppercase">{brand}</span>
          ))}
        </motion.div>
      </section>

      {/* Boutique par univers */}
      <section className="py-32 container mx-auto px-6">
        <div className="flex items-end justify-between mb-20">
          <div>
            <h2 className="text-6xl font-display text-white uppercase leading-none">
              BOUTIQUE PAR<br />
              <span className="text-gold">UNIVERS</span>
            </h2>
          </div>
          <span className="text-white/30 font-sans text-[11px] font-bold uppercase tracking-[0.3em]">SÉLECTION CURATÉE</span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { name: 'Streetwear', img: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&q=80&w=600' },
            { name: 'Sneakers', img: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&q=80&w=600' },
            { name: 'Accessoires', img: 'https://images.unsplash.com/photo-1543076447-215ad9ba6923?auto=format&fit=crop&q=80&w=600' }
          ].map((vibe) => (
            <motion.div
              key={vibe.name}
              whileHover={{ y: -10 }}
              className="relative aspect-[4/5] overflow-hidden group cursor-pointer bg-[#1a1a1a]"
            >
              <img src={vibe.img} alt={vibe.name} className="w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-all duration-700" />
              <div className="absolute bottom-10 left-10">
                <h3 className="text-3xl font-display text-white uppercase mb-2">{vibe.name}</h3>
                <span className="text-white/40 text-[10px] font-bold uppercase tracking-[0.2em] border-b border-white/20 pb-1">VOIR TOUT</span>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-32 bg-[#080808]">
        <div className="container mx-auto px-6">
          <div className="flex items-end justify-between mb-20">
            <h2 className="text-6xl font-display text-white uppercase">LES INCONTOURNABLES</h2>
            <div className="flex gap-12">
              <button className="text-gold border-b-2 border-gold pb-2 font-sans text-[11px] font-bold uppercase tracking-[0.2em]">BEST SELLERS</button>
              <button className="text-white/30 hover:text-white transition-colors pb-2 font-sans text-[11px] font-bold uppercase tracking-[0.2em]">DROPS RÉCENTS</button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-16">
            {(featuredProducts?.results || allProducts || []).slice(0,8).map((product: ProductUI) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {productsLoading && (
            <div className="flex justify-center py-16">
              <div className="text-gold text-xl">Chargement des produits...</div>
            </div>
          )}
        </div>
      </section>

      {/* Flash Sale Banner */}
      <section className="py-24 relative overflow-hidden bg-gold text-black">
        <div className="absolute inset-0 opacity-10 font-display text-[25vw] flex items-center justify-center whitespace-nowrap select-none font-bold">
          FLASH SALE
        </div>
        <div className="container mx-auto px-6 relative z-10 flex flex-col md:flex-row items-center justify-between gap-12">
          <div>
            <h2 className="text-8xl font-display mb-4 leading-none uppercase font-bold">VENTE ÉCLAIR</h2>
            <p className="text-xl font-sans font-bold uppercase tracking-[0.3em]">-50% SUR UNE SÉLECTION D'ARCHIVES</p>
          </div>
          <div className="flex items-center gap-16">
            <div className="flex gap-12">
              {flashSaleCountdown.map((time) => (
                <div key={time.label} className="text-center">
                  <span className="text-7xl font-display block font-bold">{time.val}</span>
                  <span className="text-[10px] font-sans font-bold tracking-[0.2em]">{time.label}</span>
                </div>
              ))}
            </div>
            <Button className="bg-black text-white hover:bg-white hover:text-black px-12 py-6 rounded-none text-[11px] font-bold tracking-[0.2em] uppercase">
              ACCÉDER À LA VENTE
            </Button>
          </div>
        </div>
      </section>

      {/* Instagram Moodboard */}
      <section className="py-32 container mx-auto px-6">
        <div className="text-center mb-24">
          <h2 className="text-6xl font-display text-white uppercase">ILS PORTENT <span className="text-[#7B2FFF]">MAISONCHIVAS</span></h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <motion.div
              key={i}
              whileHover={{ scale: 1.02 }}
              className="aspect-square bg-[#1a1a1a] overflow-hidden cursor-pointer relative group"
            >
              <img src={`https://picsum.photos/seed/insta${i}/800/800`} alt="lifestyle" className="w-full h-full object-cover grayscale transition-all duration-700" />
            </motion.div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-40 bg-[#080808]">
        <div className="container mx-auto px-6 max-w-4xl text-center">
          <div className="text-gold text-6xl mb-12 flex justify-center">
            <Quote size={48} fill="currentColor" />
          </div>
          <p className="text-3xl md:text-4xl font-sans font-bold leading-relaxed mb-16 text-white uppercase tracking-tight">
            "Une qualité irréprochable qui justifie le prix. La coupe du hoodie est tout simplement parfaite. On sent le luxe à chaque mouvement."
          </p>
          <div className="flex flex-col items-center">
            <h4 className="font-display text-2xl text-white uppercase mb-2">MICKAËL R.</h4>
            <span className="text-white/30 text-[11px] font-bold uppercase tracking-[0.3em]">COLLECTIONNEUR PARISIEN</span>
          </div>
        </div>
      </section>

      {/* Newsletter Section */}
      <section className="py-40 relative overflow-hidden flex items-center justify-center text-center">
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&q=80&w=1920" 
            alt="Newsletter BG" 
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-transparent to-[#080808]" />
        </div>
        
        <div className="container mx-auto px-6 relative z-10 max-w-2xl">
          <h2 className="text-7xl font-display text-white uppercase mb-4 leading-none">
            REJOINS LA<br />
            <span className="text-gold">ROYAUTÉ</span>
          </h2>
          <p className="text-white/50 font-sans text-sm mb-12 uppercase tracking-[0.2em] leading-relaxed">
            Accédez en avant-première aux drops exclusifs et recevez des invitations pour nos événements privés.
          </p>
          <form className="flex flex-col sm:flex-row gap-4">
            <input
              type="email"
              placeholder="VOTRE EMAIL"
              className="flex-1 bg-white/5 border border-white/10 px-8 py-5 text-[11px] font-bold tracking-[0.2em] text-white focus:outline-none focus:border-gold transition-colors uppercase"
            />
            <Button variant="gold" className="px-12 py-5 rounded-none text-[11px] font-bold tracking-[0.2em] uppercase">
              M'INSCRIRE
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
};
