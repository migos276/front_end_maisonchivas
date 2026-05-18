import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ProductUI } from '../../types';
import { cn } from '../../lib/utils';

const getImageUrl = (image: unknown): string => {
  if (typeof image === 'string') return image;
  if (image && typeof image === 'object') {
    const img = image as Record<string, unknown>;
    return (img.url || img.image || img.src || img.file || '') as string;
  }
  return '';
};

export const ProductCard: React.FC<{ product: ProductUI }> = ({ product }) => {
  const hasImages = product.images && product.images.length > 0;
  const productPath = `/product/${product.slug || product.id}`;
  const imageUrl = hasImages ? getImageUrl(product.images[0]) : '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="group"
    >
      <Link to={productPath} className="block">
        {(!product.slug || product.slug === '') &&
          console.warn(`Missing slug for product: ${product.name} (id: ${product.id})`)}

        <div className="relative aspect-[4/5] bg-[#1a1a1a] overflow-hidden mb-4">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900 flex items-center justify-center group-hover:scale-110 transition-transform duration-700">
              <div className="text-white/20 text-4xl font-display uppercase tracking-widest rotate-[-15deg]">
                {product.name.split(' ')[0]}
              </div>
            </div>
          )}

          <div className="absolute top-4 left-4 flex flex-col gap-2">
            {product.badges.map((badge) => (
              <span
                key={badge}
                className={cn(
                  "px-3 py-1 text-[9px] font-bold uppercase tracking-widest",
                  badge === 'NEW DROP' ? "bg-[#7B2FFF] text-white" :
                  badge === '-30%' ? "bg-red-600 text-white" :
                  badge === 'TRENDING' ? "bg-blue-600 text-white" :
                  "bg-gold text-black"
                )}
              >
                {badge}
              </span>
            ))}
            {product.isNew && !product.badges.includes('NEW DROP') && (
              <span className="bg-[#7B2FFF] text-white text-[9px] font-bold px-3 py-1 uppercase tracking-widest">
                NEW DROP
              </span>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-sans text-[13px] font-bold uppercase tracking-[0.1em] text-white group-hover:text-gold transition-colors">
            {product.name}
          </h3>
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest">
            <span className="text-white/40">
              {product.colors[0]?.name || 'ORIGINAL'}
            </span>
            <span className="text-gold">
              {product.price.toLocaleString()} FCFA
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
};