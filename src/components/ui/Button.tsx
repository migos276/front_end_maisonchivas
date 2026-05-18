import React from 'react';
import { motion } from 'motion/react';
import { cn } from '../../lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'ghost' | 'gold';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  glow?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', glow = false, ...props }, ref) => {
    const variants = {
      primary: 'bg-white text-deep-black hover:bg-white/90',
      outline: 'border border-white/20 text-white hover:bg-white/10',
      ghost: 'text-white hover:bg-white/5',
      gold: 'bg-gold text-deep-black hover:bg-white transition-all duration-300 shadow-[0_0_15px_rgba(255,215,0,0.3)] font-extrabold',
    };

    const sizes = {
      sm: 'px-4 py-2 text-xs',
      md: 'px-6 py-3 text-sm',
      lg: 'px-8 py-4 text-base',
      xl: 'px-10 py-5 text-lg',
    };

    return (
      <motion.button
        ref={ref}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className={cn(
          'relative overflow-hidden font-modern font-bold uppercase tracking-widest transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed',
          variants[variant],
          sizes[size],
          glow && 'hover:shadow-[0_0_25px_rgba(255,215,0,0.5)]',
          className
        )}
        {...props}
      >
        <span className="relative z-10">{props.children}</span>
        <motion.div
          className="absolute inset-0 z-0 bg-white/20 opacity-0"
          whileTap={{ opacity: 1, scale: 2 }}
          transition={{ duration: 0.4 }}
        />
      </motion.button>
    );
  }
);

Button.displayName = 'Button';
