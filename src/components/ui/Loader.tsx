import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

export const Loader: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [text, setText] = useState('');
  const fullText = "MAISONCHIVAS";

  useEffect(() => {
    let i = 0;
    const interval = setInterval(() => {
      setText(fullText.slice(0, i + 1));
      i++;
      if (i === fullText.length) {
        clearInterval(interval);
        setTimeout(onComplete, 1500);
      }
    }, 150);
    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <motion.div
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-deep-black flex flex-col items-center justify-center"
    >
      <div className="relative">
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 1.5, type: 'spring' }}
          className="absolute -top-12 left-1/2 -translate-x-1/2 text-4xl"
        >
          👑
        </motion.div>
        <h1 className="text-6xl md:text-8xl font-display tracking-tighter text-white">
          {text}
          <motion.span
            animate={{ opacity: [0, 1, 0] }}
            transition={{ repeat: Infinity, duration: 0.8 }}
            className="inline-block w-2 h-12 md:h-16 bg-gold ml-2"
          />
        </h1>
      </div>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-8 font-modern text-gold tracking-[0.5em] text-sm uppercase"
      >
        Wear Your Kingdom
      </motion.p>
    </motion.div>
  );
};
