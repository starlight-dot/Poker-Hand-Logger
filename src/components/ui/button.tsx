'use client';

import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'destructive' | 'outline' | 'ghost' | 'action';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'md', ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center rounded-xl font-medium transition-all',
          'active:scale-[0.98] shadow-sm',
          'disabled:pointer-events-none disabled:opacity-50',
          // variants
          variant === 'default' && 'bg-indigo-500 text-white hover:bg-indigo-600 shadow-indigo-200',
          variant === 'destructive' && 'bg-rose-500 text-white hover:bg-rose-600 shadow-rose-200',
          variant === 'outline' && 'border-2 border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300',
          variant === 'ghost' && 'bg-transparent text-slate-600 hover:bg-slate-100',
          variant === 'action' && 'bg-slate-100 text-slate-700 hover:bg-slate-200',
          // sizes
          size === 'sm' && 'h-9 px-4 text-sm',
          size === 'md' && 'h-11 px-5 text-sm',
          size === 'lg' && 'h-13 px-6 text-base',
          size === 'icon' && 'h-11 w-11',
          className,
        )}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export { Button };
