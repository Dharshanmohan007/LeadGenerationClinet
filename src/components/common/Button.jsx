import { Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const VARIANT_CLASSES = {
  primary:
    'bg-[#17852E] text-white shadow-[0_8px_18px_rgba(32,168,58,0.22)] hover:bg-[#136B24] active:brightness-95 disabled:opacity-60',
  blue:
    'bg-[#1558D6] text-white shadow-[0_8px_18px_rgba(21,88,214,0.22)] hover:bg-[#102B68] disabled:opacity-60',
  secondary:
    'bg-[#102B68] text-white shadow-sm hover:bg-[#1558D6] disabled:opacity-60',
  yellow:
    'bg-[#FFD12F] text-[#102B68] shadow-sm hover:brightness-95 disabled:opacity-60',
  outline:
    'border border-[#cbdcf7] bg-white text-[#102B68] shadow-2xs hover:bg-[#EDF6FF] hover:border-[#9ebcf0] disabled:text-lf-muted',
  ghost:
    'bg-transparent text-[#102B68] hover:bg-[#EDF6FF] disabled:text-lf-muted',
  danger:
    'bg-[#b42318] text-white shadow-sm hover:brightness-95 disabled:opacity-60',
};

const SIZE_CLASSES = {
  sm: 'px-4 py-2 text-sm rounded-full',
  md: 'px-5 py-2.5 text-sm font-bold rounded-full',
  lg: 'px-6 py-3.5 text-base font-bold rounded-full',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  to,
  isLoading = false,
  disabled = false,
  fullWidth = false,
  className = '',
  ...rest
}) {
  const baseClasses =
    'inline-flex items-center justify-center gap-2 font-bold transition-all duration-150 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1558D6] focus-visible:ring-offset-2';

  const composedClasses = [
    baseClasses,
    VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
    SIZE_CLASSES[size] || SIZE_CLASSES.md,
    fullWidth ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (to && !disabled && !isLoading) {
    return (
      <Link to={to} className={composedClasses} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={composedClasses}
      {...rest}
    >
      {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
