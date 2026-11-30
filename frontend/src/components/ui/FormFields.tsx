import { useState, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const BASE_FIELD_CLASS =
  'w-full rounded-xl border-[1.5px] border-brand-primary bg-white px-4 py-2.5 font-sans text-sm text-brand-primary placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-brand-hover transition-colors';

interface ChampInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export function ChampInput({
  label,
  id,
  type = 'text',
  className = '',
  ...props
}: ChampInputProps) {
  const [afficherMotDePasse, setAfficherMotDePasse] = useState(false);
  const estMotDePasse = type === 'password';
  const typeEffectif = estMotDePasse && afficherMotDePasse ? 'text' : type;

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="font-sans text-lg font-semibold text-brand-primary leading-tight"
      >
        {label}
      </label>

      <div className="relative">
        <input
          id={id}
          type={typeEffectif}
          className={`${BASE_FIELD_CLASS} ${estMotDePasse ? 'pr-11' : ''} ${className}`}
          {...props}
        />

        {estMotDePasse ? (
          <button
            type="button"
            onClick={() => setAfficherMotDePasse((prev) => !prev)}
            aria-label={
              afficherMotDePasse
                ? 'Masquer le mot de passe'
                : 'Afficher le mot de passe'
            }
            aria-pressed={afficherMotDePasse}
            className="
              absolute right-3 top-1/2 -translate-y-1/2
              text-brand-primary hover:opacity-75
              focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary
              cursor-pointer p-1 rounded-md transition-opacity
            "
          >
            {afficherMotDePasse ? (
              <Eye className="h-4 w-4" aria-hidden="true" />
            ) : (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        ) : null}
      </div>
    </div>
  );
}

interface ChampSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: { value: string; label: string }[];
  placeholder?: string;
}

export function ChampSelect({
  label,
  id,
  options,
  placeholder = 'Sélectionner',
  className = '',
  ...props
}: ChampSelectProps) {
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="font-sans text-lg font-semibold text-brand-primary leading-tight"
      >
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          className={`${BASE_FIELD_CLASS} appearance-none pr-10 cursor-pointer ${
            !props.value ? 'text-[#9CA3AF]' : 'text-brand-primary'
          } ${className}`}
          {...props}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              className="text-brand-primary"
            >
              {opt.label}
            </option>
          ))}
        </select>

        <svg
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-primary"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>
    </div>
  );
}

interface ChampTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
}

export function ChampTextarea({
  label,
  id,
  className = '',
  ...props
}: ChampTextareaProps) {
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="font-sans text-lg font-semibold text-brand-primary leading-tight"
      >
        {label}
      </label>
      <textarea
        id={id}
        className={`${BASE_FIELD_CLASS} min-h-[160px] py-3 resize-none ${className}`}
        {...props}
      />
    </div>
  );
}

