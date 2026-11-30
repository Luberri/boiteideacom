import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ApparenceBouton = 'solid' | 'outline';

interface BoutonCouleurProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  couleur?: string;
  apparence?: ApparenceBouton;
}

export function BoutonCouleur({
  children,
  couleur = '#78B72A',
  apparence = 'solid',
  className = '',
  type = 'button',
  style,
  ...props
}: BoutonCouleurProps) {
  const estSolid = apparence === 'solid';

  return (
    <button
      type={type}
      style={{
        backgroundColor: estSolid ? couleur : 'transparent',
        borderColor: couleur,
        color: estSolid ? '#FFFFFF' : couleur,
        ...style,
      }}
      className={`
        inline-flex items-center justify-center
        rounded-xl px-6 py-2.5 border
        font-sans text-lg font-medium leading-none select-none
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary
        disabled:opacity-50 disabled:pointer-events-none
        transition-opacity duration-200 cursor-pointer
        hover:opacity-90
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
}