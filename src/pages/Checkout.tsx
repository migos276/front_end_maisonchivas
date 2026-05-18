import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ChevronRight, ShieldCheck, Truck, CreditCard, CheckCircle2 } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const Checkout = () => {
  const [step, setStep] = useState(1);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSuccess(true);
  };

  if (isSuccess) {
    return (
      <div className="pt-40 pb-20 min-h-screen flex flex-col items-center justify-center text-center px-6">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', damping: 12 }}
          className="w-24 h-24 bg-gold rounded-full flex items-center justify-center text-deep-black mb-8"
        >
          <CheckCircle2 size={48} />
        </motion.div>
        <h1 className="text-4xl md:text-6xl mb-6 uppercase">COMMANDE CONFIRMÉE !</h1>
        <p className="text-white/40 font-modern uppercase tracking-widest mb-4">Merci pour votre achat, King.</p>
        <p className="text-gold font-modern font-bold mb-12 uppercase tracking-widest">NUMÉRO DE COMMANDE: #CK-884291</p>
        <div className="flex flex-col sm:flex-row gap-4">
          <Link to="/account">
            <Button variant="outline" size="lg">SUIVRE MA COMMANDE</Button>
          </Link>
          <Link to="/">
            <Button variant="gold" size="lg">RETOUR À L'ACCUEIL</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-32 pb-20 min-h-screen">
      <div className="container mx-auto px-6 max-w-6xl">
        <div className="flex items-center gap-2 text-[10px] font-modern uppercase tracking-widest text-white/40 mb-12">
          <Link to="/cart" className="hover:text-gold transition-colors">Panier</Link>
          <ChevronRight size={12} />
          <span className="text-white">Paiement</span>
        </div>

        <h1 className="text-6xl md:text-8xl mb-16">CHECKOUT</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
          {/* Form */}
          <form onSubmit={handleOrder} className="lg:col-span-2 space-y-12">
            {/* Shipping Info */}
            <section>
              <div className="flex items-center gap-4 mb-8">
                <span className="w-8 h-8 rounded-full bg-gold text-deep-black flex items-center justify-center font-bold">1</span>
                <h2 className="text-3xl font-display uppercase tracking-widest">LIVRAISON</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-modern uppercase tracking-widest text-white/40">Prénom</label>
                  <input required type="text" className="w-full bg-concrete border border-white/5 px-4 py-4 text-sm font-modern focus:outline-none focus:border-gold transition-colors" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-modern uppercase tracking-widest text-white/40">Nom</label>
                  <input required type="text" className="w-full bg-concrete border border-white/5 px-4 py-4 text-sm font-modern focus:outline-none focus:border-gold transition-colors" />
                </div>
                <div className="md:col-span-2 space-y-2">
                  <label className="text-[10px] font-modern uppercase tracking-widest text-white/40">Adresse</label>
                  <input required type="text" className="w-full bg-concrete border border-white/5 px-4 py-4 text-sm font-modern focus:outline-none focus:border-gold transition-colors" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-modern uppercase tracking-widest text-white/40">Ville</label>
                  <input required type="text" className="w-full bg-concrete border border-white/5 px-4 py-4 text-sm font-modern focus:outline-none focus:border-gold transition-colors" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-modern uppercase tracking-widest text-white/40">Téléphone</label>
                  <input required type="tel" className="w-full bg-concrete border border-white/5 px-4 py-4 text-sm font-modern focus:outline-none focus:border-gold transition-colors" />
                </div>
              </div>
            </section>

            {/* Payment Method */}
            <section>
              <div className="flex items-center gap-4 mb-8">
                <span className="w-8 h-8 rounded-full bg-gold text-deep-black flex items-center justify-center font-bold">2</span>
                <h2 className="text-3xl font-display uppercase tracking-widest">PAIEMENT</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button type="button" className="p-6 border-2 border-gold bg-white/5 flex flex-col items-center gap-4 group">
                  <CreditCard size={32} className="text-gold" />
                  <span className="font-modern text-xs uppercase tracking-widest font-bold">CARTE BANCAIRE</span>
                </button>
                <button type="button" className="p-6 border border-white/10 hover:border-white/30 flex flex-col items-center gap-4 group transition-all">
                  <img src="https://upload.wikimedia.org/wikipedia/commons/b/b5/PayPal.svg" alt="PayPal" className="h-8 grayscale group-hover:grayscale-0 transition-all" />
                  <span className="font-modern text-xs uppercase tracking-widest text-white/40 group-hover:text-white">PAYPAL</span>
                </button>
              </div>
              
              <div className="mt-8 space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-modern uppercase tracking-widest text-white/40">Numéro de carte</label>
                  <input required type="text" placeholder="0000 0000 0000 0000" className="w-full bg-concrete border border-white/5 px-4 py-4 text-sm font-modern focus:outline-none focus:border-gold transition-colors" />
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-modern uppercase tracking-widest text-white/40">Expiration</label>
                    <input required type="text" placeholder="MM/YY" className="w-full bg-concrete border border-white/5 px-4 py-4 text-sm font-modern focus:outline-none focus:border-gold transition-colors" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-modern uppercase tracking-widest text-white/40">CVV</label>
                    <input required type="text" placeholder="123" className="w-full bg-concrete border border-white/5 px-4 py-4 text-sm font-modern focus:outline-none focus:border-gold transition-colors" />
                  </div>
                </div>
              </div>
            </section>

            <Button type="submit" variant="gold" size="xl" className="w-full" glow>
              CONFIRMER LA COMMANDE
            </Button>
          </form>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-concrete border border-white/5 p-8 sticky top-32">
              <h2 className="text-2xl font-display mb-8 uppercase tracking-widest">MA COMMANDE</h2>
              
              <div className="space-y-6 mb-8 max-h-60 overflow-y-auto pr-2 no-scrollbar">
                {[1, 2].map((i) => (
                  <div key={i} className="flex gap-4">
                    <div className="w-16 h-20 bg-deep-black flex-shrink-0">
                      <img src={`https://picsum.photos/seed/item${i}/100/150`} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex flex-col justify-center">
                      <h4 className="text-xs font-display uppercase tracking-widest">CROWN HOODIE</h4>
                      <span className="text-[10px] text-white/40 font-modern uppercase">TAILLE: L | QTE: 1</span>
                      <span className="text-sm font-modern font-bold text-gold mt-1">145 000 FCFA</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-4 pt-6 border-t border-white/10 mb-8">
                <div className="flex justify-between text-xs font-modern uppercase tracking-widest text-white/60">
                  <span>SOUS-TOTAL</span>
                  <span>290 000 FCFA</span>
                </div>
                <div className="flex justify-between text-xs font-modern uppercase tracking-widest text-white/60">
                  <span>LIVRAISON</span>
                  <span className="text-green-500">GRATUITE</span>
                </div>
                <div className="flex justify-between items-end pt-4">
                  <span className="text-lg font-display uppercase tracking-widest">TOTAL</span>
                  <span className="text-2xl font-modern font-bold text-gold">290 000 FCFA</span>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-3 text-white/40 text-[10px] font-modern uppercase tracking-widest">
                  <ShieldCheck size={16} className="text-gold" />
                  PAIEMENT 100% SÉCURISÉ
                </div>
                <div className="flex items-center gap-3 text-white/40 text-[10px] font-modern uppercase tracking-widest">
                  <Truck size={16} className="text-gold" />
                  LIVRAISON EXPRESS GARANTIE
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
