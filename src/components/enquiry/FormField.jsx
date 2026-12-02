import { AlertCircle } from 'lucide-react';

/**
 * Reusable accessible form field wrapper with label, optional hint, and error feedback.
 */
export default function FormField({
  id,
  label,
  required = false,
  error = '',
  hint = '',
  subgridRow = false,
  children,
}) {
  return (
    <div
      className={
        subgridRow
          ? 'space-y-1.5 sm:grid sm:row-span-3 sm:grid-rows-subgrid sm:gap-y-1.5 sm:space-y-0'
          : 'space-y-1.5'
      }
    >
      <div
        className={`flex justify-between gap-2 ${
          subgridRow ? 'items-baseline sm:items-end' : 'items-baseline'
        }`}
      >
        <label
          htmlFor={id}
          className="block text-xs font-bold text-[#34475d] sm:text-sm"
        >
          {label}
          {required && (
            <span className="ml-1 text-[#b42318]" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {hint && (
          <span className="shrink-0 whitespace-nowrap text-xs text-lf-muted">
            {hint}
          </span>
        )}
      </div>

      {children}

      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="flex items-start gap-1.5 text-xs font-medium text-[#b42318]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : (
        subgridRow && <div className="hidden sm:block" aria-hidden="true" />
      )}
    </div>
  );
}
