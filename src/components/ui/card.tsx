import { cn } from '@/lib/utils';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export function Card({ children, className, onClick }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl bg-white p-4 shadow-sm border border-slate-100',
        onClick && 'cursor-pointer hover:shadow-md hover:border-slate-200 active:scale-[0.99] transition-all',
        className,
      )}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
