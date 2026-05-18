import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useCart, useRemoveCartItem, useUpdateCartItem } from '../hooks/useCart';

const ADMIN_WHATSAPP_NUMBER =
  (import.meta.env.VITE_ADMIN_WHATSAPP_NUMBER as string | undefined)?.replace(/\D/g, '') || '237686310161';

const formatMoney = (value: number) => `${value.toLocaleString()} FCFA`;

export const Cart = () => {
  const { data: cart, isLoading, isError } = useCart();
  const updateCartItemMutation = useUpdateCartItem();
  const removeCartItemMutation = useRemoveCartItem();
  const [actionError, setActionError] = useState('');

  const items = cart?.items || [];

  const updateQuantity = async (id: string | number, delta: number) => {
    setActionError('');
    const current = items.find((item) => item.id === id)?.quantity || 1;
    const newQuantity = Math.max(1, current + delta);
    try {
      await updateCartItemMutation.mutateAsync({ itemId: String(id), quantity: newQuantity });
    } catch (error) {
      const message =
        (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Impossible de mettre a jour la quantite.';
      setActionError(message);
    }
  };

  const removeItem = async (id: string | number) => {
    setActionError('');
    try {
      await removeCartItemMutation.mutateAsync(String(id));
    } catch (error) {
      const message =
        (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Impossible de supprimer ce produit du panier.';
      setActionError(message);
    }
  };

  const subtotal = cart?.subtotal || 0;
  const shipping = cart?.shippingCost || 0;
  const total = cart?.total || 0;

  const handleOrderOnWhatsApp = () => {
    setActionError('');

    if (!items.length) {
      setActionError('Votre panier est vide.');
      return;
    }

    if (!ADMIN_WHATSAPP_NUMBER) {
      setActionError('Numero WhatsApp admin non configure. Ajoutez VITE_ADMIN_WHATSAPP_NUMBER dans front_end/.env.');
      return;
    }

    const lines = items.map((item, index) => {
      const lineTotal = item.price * item.quantity;
      return `${index + 1}. ${item.name} | Taille: ${item.selectedSize} | Couleur: ${item.selectedColor} | Qte: ${item.quantity} | Total: ${formatMoney(lineTotal)}`;
    });

    const message = [
      'Nouvelle commande client - MAISONCHIVAS',
      '',
      ...lines,
      '',
      `Sous-total: ${formatMoney(subtotal)}`,
      `Livraison: ${shipping === 0 ? 'Gratuite' : formatMoney(shipping)}`,
      `Total: ${formatMoney(total)}`,
    ].join('\n');

    const whatsappUrl = `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  if (isLoading) {
    return <div className="pt-40 flex justify-center items-center h-64"><div className="text-gold text-xl">Chargement du panier...</div></div>;
  }

  if (isError) {
    return (
      <div className="pt-40 flex justify-center items-center h-64">
        <div className="text-red-300 text-sm font-bold uppercase tracking-widest">
          Impossible de charger le panier.
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="pt-40 pb-20 min-h-screen flex flex-col items-center justify-center text-center px-6">
        <div className="w-24 h-24 bg-concrete rounded-full flex items-center justify-center text-white/20 mb-8">
          <ShoppingBag size={40} />
        </div>
        <h1 className="text-4xl md:text-6xl mb-6">VOTRE PANIER EST VIDE</h1>
        <p className="text-white/40 font-modern uppercase tracking-widest mb-12">Il est temps de remplir votre royaume.</p>
        <Link to="/shop">
          <Button variant="gold" size="lg" glow>DÉCOUVRIR LA BOUTIQUE</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="pt-32 pb-20 min-h-screen">
      <div className="container mx-auto px-6">
        <h1 className="text-6xl md:text-8xl mb-16">VOTRE PANIER</h1>
        {actionError && (
          <p className="mb-8 text-red-300 text-xs font-bold uppercase tracking-widest">{actionError}</p>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
          {/* Items List */}
          <div className="lg:col-span-2 space-y-8">
            <AnimatePresence>
              {items.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="flex flex-col sm:flex-row gap-8 p-6 bg-concrete border border-white/5 group"
                >
                  <Link to={`/product/${item.slug || item.id}`} className="w-full sm:w-32 aspect-[3/4] overflow-hidden bg-deep-black">
                    {(!item.slug || item.slug === '') && console.warn(`Missing slug for cart item: ${item.name}`)}
                    {item.images?.[0] ? (
                      <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full bg-[#1a1a1a] flex items-center justify-center text-white/30 text-[10px] font-bold uppercase tracking-widest">
                        Image
                      </div>
                    )}
                  </Link>
                  
                  <div className="flex-grow flex flex-col justify-between py-2">
                    <div>
                      <div className="flex items-start justify-between mb-2">
                        <Link to={`/product/${item.slug || item.id}`}>
                          <h3 className="text-2xl font-display hover:text-gold transition-colors">{item.name}</h3>
                          {(!item.slug || item.slug === '') && console.warn(`Missing slug for cart item: ${item.name}`)}
                        </Link>
                        <button 
                          onClick={() => removeItem(item.id)}
                          disabled={removeCartItemMutation.isPending}
                          className="text-white/20 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-4 text-[10px] font-modern uppercase tracking-widest text-white/40">
                        <span>TAILLE: <span className="text-white">{item.selectedSize}</span></span>
                        <span>COULEUR: <span className="text-white">{item.selectedColor}</span></span>
                      </div>
                    </div>

                    <div className="flex items-end justify-between mt-8">
                      <div className="flex items-center border border-white/10 h-10">
                        <button 
                          onClick={() => updateQuantity(item.id, -1)}
                          disabled={updateCartItemMutation.isPending}
                          className="w-10 h-full text-white/40 hover:text-white transition-colors"
                        ><Minus size={14} /></button>
                        <span className="w-10 text-center font-modern text-sm">{item.quantity}</span>
                        <button 
                          onClick={() => updateQuantity(item.id, 1)}
                          disabled={updateCartItemMutation.isPending}
                          className="w-10 h-full text-white/40 hover:text-white transition-colors"
                        ><Plus size={14} /></button>
                      </div>
                      <span className="text-xl font-modern font-bold text-gold">
                        {(item.price * item.quantity).toLocaleString()} FCFA
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Summary */}
          <div className="lg:col-span-1">
            <div className="bg-concrete border border-white/5 p-8 sticky top-32">
              <h2 className="text-3xl font-display mb-8 uppercase tracking-widest">RÉSUMÉ</h2>
              
              <div className="space-y-6 mb-8">
                <div className="flex justify-between text-sm font-modern uppercase tracking-widest text-white/60">
                  <span>SOUS-TOTAL</span>
                  <span className="text-white">{subtotal.toLocaleString()} FCFA</span>
                </div>
                <div className="flex justify-between text-sm font-modern uppercase tracking-widest text-white/60">
                  <span>LIVRAISON</span>
                  <span className={shipping === 0 ? 'text-green-500' : 'text-white'}>
                    {shipping === 0 ? 'GRATUITE' : `${shipping.toLocaleString()} FCFA`}
                  </span>
                </div>
                {shipping > 0 && (
                  <p className="text-[10px] text-gold font-modern uppercase tracking-widest">
                    Ajoutez {(25000 - subtotal).toLocaleString()} FCFA pour la livraison gratuite
                  </p>
                )}
              </div>

              <div className="pt-6 border-t border-white/10 mb-10">
                <div className="flex justify-between items-end">
                  <span className="text-lg font-display uppercase tracking-widest">TOTAL</span>
                  <span className="text-3xl font-modern font-bold text-gold">{total.toLocaleString()} FCFA</span>
                </div>
              </div>

              <Button
                variant="gold"
                size="lg"
                className="w-full flex items-center justify-center gap-3"
                glow
                onClick={handleOrderOnWhatsApp}
              >
                COMMANDER VIA WHATSAPP <ArrowRight size={18} />
              </Button>

              <div className="mt-8 space-y-4">
                <p className="text-[10px] text-white/30 font-modern uppercase tracking-widest text-center">
                  PAIEMENT SÉCURISÉ PAR VISA, MASTERCARD, PAYPAL
                </p>
                <div className="flex justify-center gap-4 opacity-30">
                  <img src="https://upload.wikimedia.org/wikipedia/commons/5/5e/Visa_Inc._logo.svg" alt="Visa" className="h-3" />
                  <img src="https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg" alt="Mastercard" className="h-5" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
