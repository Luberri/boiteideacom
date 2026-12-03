import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-titre"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#283D90]/45 backdrop-blur-[2px] p-4 font-sans"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidthClass} rounded-2xl border-[1.5px] border-brand-primary bg-[#FFFFFF] text-brand-primary shadow-xl overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête du modal */}
        <div className="flex items-start justify-between gap-4 border-b border-brand-primary/15 bg-table-bg/50 px-6 py-4">
          <div>
            <h2
              id="modal-titre"
              className="font-title text-2xl sm:text-3xl font-normal text-brand-primary leading-tight"
            >
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-1 text-xs sm:text-sm text-brand-primary/75">
                {subtitle}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre"
            className="rounded-lg p-1.5 text-brand-primary hover:bg-brand-primary/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Corps du modal */}
        <div className="px-6 py-5 max-h-[75vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export default Modal;