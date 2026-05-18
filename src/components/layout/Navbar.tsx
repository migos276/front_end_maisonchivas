import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, Heart, ShoppingBag, User, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../../lib/utils';
import { useCart } from '../../hooks/useCart';

export const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { data: cart } = useCart();
  const cartCount = cart?.itemsCount || 0;

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Accueil', path: '/' },
    { name: 'Shop', path: '/shop' },
    { name: 'Nouveautés', path: '/new' },
    { name: 'Soldes', path: '/sale' },
    { name: 'À propos', path: '/about' },
  ];

  return (
    <nav
      className={cn(
        'fixed top-0 left-0 w-full z-50 transition-all duration-500',
        isScrolled ? 'bg-deep-black/95 backdrop-blur-xl border-b border-white/5 py-4' : 'bg-transparent py-8'
      )}
    >
      <div className="container mx-auto px-6 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="text-gold text-2xl">👑</div>
          <span className="font-display text-2xl tracking-tighter text-white uppercase">
            MAISONCHIVAS
          </span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden lg:flex items-center space-x-12">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              to={link.path}
              className={cn(
                'font-sans text-[11px] font-bold uppercase tracking-[0.2em] transition-all relative group',
                location.pathname === link.path ? 'text-gold' : 'text-white/80 hover:text-white'
              )}
            >
              {link.name}
              {location.pathname === link.path && (
                <motion.div 
                  layoutId="nav-underline"
                  className="absolute -bottom-2 left-0 w-full h-[2px] bg-gold"
                />
              )}
            </Link>
          ))}
        </div>

        {/* Icons */}
        <div className="flex items-center space-x-8">
          <button className="text-white/80 hover:text-gold transition-colors">
            <Search size={18} />
          </button>
          <Link to="/wishlist" className="text-white/80 hover:text-gold transition-colors">
            <Heart size={18} />
          </Link>
          <Link to="/cart" className="text-white/80 hover:text-gold transition-colors relative">
            <ShoppingBag size={18} />
            <span className="absolute -top-2 -right-2 bg-[#7B2FFF] text-white text-[9px] font-bold min-w-4 h-4 px-1 rounded-full flex items-center justify-center">
              {cartCount > 99 ? '99+' : cartCount}
            </span>
          </Link>
          <Link to="/account" className="text-white/80 hover:text-gold transition-colors">
            <User size={18} />
          </Link>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-0 bg-deep-black z-40 lg:hidden flex flex-col items-center justify-center space-y-8"
          >
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className="font-display text-4xl uppercase tracking-widest text-white hover:text-gold transition-colors"
              >
                {link.name}
              </Link>
            ))}
            <button
              className="absolute top-6 right-6 text-white"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <X size={32} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};
