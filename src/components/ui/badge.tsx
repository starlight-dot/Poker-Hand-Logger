import { cn } from '@/lib/utils';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'outline' | 'accent';
  className?: string;
}

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-medium',
        variant === 'default' && 'bg-slate-100 text-slate-600',
        variant === 'outline' && 'border border-slate-200 text-slate-500',
        variant === 'accent' && 'bg-indigo-50 text-indigo-600',
        className,
      )}
    >
      {children}
    </span>
  );
}
