import React from 'react';
import { motion } from 'motion/react';

export const Marquee = () => {
  const text = "LIVRAISON GRATUITE SUR TOUTE LA FRANCE — ÉDITION LIMITÉE DISPONIBLE — REJOIGNEZ LA ROYAUTÉ — ";

  return (
    <div className="bg-[#7B2FFF] text-white py-2 overflow-hidden whitespace-nowrap border-b border-black/20">
      <motion.div
        animate={{ x: [0, -1000] }}
        transition={{ repeat: Infinity, duration: 30, ease: "linear" }}
        className="inline-block"
      >
        <span className="font-sans font-bold text-[11px] tracking-[0.2em] uppercase px-4">{text}</span>
        <span className="font-sans font-bold text-[11px] tracking-[0.2em] uppercase px-4">{text}</span>
        <span className="font-sans font-bold text-[11px] tracking-[0.2em] uppercase px-4">{text}</span>
        <span className="font-sans font-bold text-[11px] tracking-[0.2em] uppercase px-4">{text}</span>
      </motion.div>
    </div>
  );
};
