import type { ButtonHTMLAttributes, ReactNode } from 'react';

type VarianteBouton = 'transparent' | 'primary';

interface BoutonVarianteProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variante?: VarianteBouton;
}

const STYLES_VARIANTE: Record<VarianteBouton, string> = {
  transparent:
    'bg-transparent text-brand-primary border border-brand-primary hover:bg-brand-primary/10',
  primary:
    'bg-brand-primary text-white border border-brand-primary hover:bg-brand-hover hover:text-black hover:border-brand-hover',
};

export function BoutonVariante({
  children,
  variante = 'transparent',
  className = '',
  type = 'button',
  ...props
}: BoutonVarianteProps) {
  return (
    <button
      type={type}
      className={`
        inline-flex items-center justify-center
        rounded-xl px-6 py-3
        font-sans text-base font-medium leading-none select-none
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary
        disabled:opacity-50 disabled:pointer-events-none
        transition-colors duration-200 cursor-pointer
        ${STYLES_VARIANTE[variante]}
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
}