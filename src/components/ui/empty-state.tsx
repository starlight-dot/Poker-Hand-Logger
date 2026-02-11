interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
}

export function EmptyState({ icon, title, description, children }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl bg-white border border-slate-100">
      {icon && <span className="mb-4 text-4xl opacity-60">{icon}</span>}
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      {description && (
        <p className="mt-1.5 text-xs text-slate-400 max-w-[200px]">{description}</p>
      )}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}
