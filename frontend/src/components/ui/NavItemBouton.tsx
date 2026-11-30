import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface NavItemBoutonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  icon: ReactNode;
  active?: boolean;
}

export function NavItemBouton({
  label,
  icon,
  active = false,
  className = '',
  type = 'button',
  ...props
}: NavItemBoutonProps) {
  return (
    <button
      type={type}
      aria-current={active ? 'page' : undefined}
      className={`
        w-full flex items-center gap-3.5
        rounded-2xl px-5 py-3.5
        text-white font-sans text-lg font-medium leading-none select-none text-left
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white
        disabled:opacity-50 disabled:pointer-events-none
        transition-colors duration-200 cursor-pointer
        ${
          active
            ? 'bg-brand-accent hover:bg-brand-accent/90'
            : 'bg-transparent hover:bg-white/10'
        }
        ${className}
      `}
      {...props}
    >
      <span className="shrink-0 w-6 h-6 inline-flex items-center justify-center" aria-hidden="true">
        {icon}
      </span>
      <span className="truncate">{label}</span>
    </button>
  );
}