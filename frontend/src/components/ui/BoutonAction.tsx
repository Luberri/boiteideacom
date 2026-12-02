import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface BoutonActionProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function BoutonAction({
  children,
  className = '',
  type = 'button',
  ...props
}: BoutonActionProps) {
  return (
    <button
      type={type}
      className={`
        inline-flex items-center justify-center
        rounded-2xl px-8 py-4
        bg-brand-primary text-white
        hover:bg-brand-hover hover:text-black
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary
        disabled:opacity-50 disabled:pointer-events-none
        transition-colors duration-200 cursor-pointer
        font-sans text-xl font-medium leading-none select-none
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
}