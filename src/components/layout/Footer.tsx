import React from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Twitter, Facebook } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="bg-[#080808] border-t border-white/5 pt-24 pb-12">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-16 mb-24">
          {/* Brand */}
          <div className="space-y-8">
            <Link to="/" className="flex flex-col group">
              <span className="font-display text-2xl tracking-tighter text-white uppercase">
                MAISONCHIVAS
              </span>
            </Link>
            <p className="text-white/40 font-sans text-xs leading-relaxed max-w-xs uppercase tracking-widest">
              THE REGAL REBEL. L'excellence du streetwear français pour l'élite urbaine.
            </p>
            <div className="flex items-center space-x-6">
              <a href="#" className="text-white/40 hover:text-gold transition-colors"><Instagram size={18} /></a>
              <a href="#" className="text-white/40 hover:text-gold transition-colors"><Twitter size={18} /></a>
              <a href="#" className="text-white/40 hover:text-gold transition-colors"><Facebook size={18} /></a>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="font-display text-sm text-white mb-10 uppercase tracking-[0.2em]">Navigation</h4>
            <ul className="space-y-5">
              {['Instagram', 'TikTok', 'Facebook', 'WhatsApp'].map((item) => (
                <li key={item}>
                  <Link to="#" className="text-white/40 hover:text-gold transition-colors font-sans text-[11px] uppercase tracking-[0.2em]">
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div>
            <h4 className="font-display text-sm text-white mb-10 uppercase tracking-[0.2em]">Services</h4>
            <ul className="space-y-5">
              {['Livraison', 'Confidentialité', 'Conditions'].map((item) => (
                <li key={item}>
                  <Link to="#" className="text-white/40 hover:text-gold transition-colors font-sans text-[11px] uppercase tracking-[0.2em]">
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Location */}
          <div>
            <h4 className="font-display text-sm text-white mb-10 uppercase tracking-[0.2em]">Adresse</h4>
            <div className="space-y-4 text-white/40 font-sans text-[11px] uppercase tracking-[0.2em]">
              <p>Boutique principale</p>
              <p>32 Rue du Faubourg Saint-Honoré</p>
              <p>75008 Paris, France</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center pt-12 border-t border-white/5">
          <p className="text-white/20 text-[9px] uppercase tracking-[0.3em] font-sans">
            © 2024 MAISONCHIVAS. THE REGAL REBEL. TOUS DROITS RÉSERVÉS.
          </p>
        </div>
      </div>
    </footer>
  );
};
