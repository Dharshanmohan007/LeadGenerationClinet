import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

/**
 * Accessible custom dropdown styled to match MUKTIVA form inputs.
 * Supports keyboard navigation, outside-click dismissal, error state styling,
 * and string or { value, label } option entries.
 */
function CustomSelect({
  id,
  name,
  value = '',
  options = [],
  placeholder = 'Select an option',
  hasError = false,
  ariaDescribedBy,
  disabled = false,
  onChange,
  onBlur,
}) {
  const generatedId = useId();
  const baseId = id || generatedId;
  const listboxId = `${baseId}-listbox`;

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);

  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const normalizedOptions = useMemo(
    () =>
      options.map((option) =>
        typeof option === 'object' && option !== null
          ? { value: String(option.value ?? ''), label: String(option.label ?? option.value ?? '') }
          : { value: String(option), label: String(option) }
      ),
    [options]
  );

  const selectedIndex = useMemo(
    () => normalizedOptions.findIndex((option) => option.value === value),
    [normalizedOptions, value]
  );

  const selectedOption = selectedIndex >= 0 ? normalizedOptions[selectedIndex] : null;

  useEffect(() => {
    if (!isOpen) return undefined;

    function handleOutsidePointerDown(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        onBlur?.();
      }
    }

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [isOpen, onBlur]);

  useEffect(() => {
    if (!isOpen || activeIndex < 0) return;
    const activeEl = optionRefs.current[activeIndex];
    if (typeof activeEl?.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [isOpen, activeIndex]);

  function openMenu(initialIndex) {
    if (disabled || normalizedOptions.length === 0) return;
    const fallbackIndex = selectedIndex >= 0 ? selectedIndex : 0;
    setActiveIndex(typeof initialIndex === 'number' ? initialIndex : fallbackIndex);
    setIsOpen(true);
  }

  function closeMenu({ shouldBlur = false } = {}) {
    setIsOpen(false);
    if (shouldBlur) {
      onBlur?.();
    }
  }

  function handleSelect(optionValue) {
    setIsOpen(false);
    onChange?.(optionValue);
    triggerRef.current?.focus();
  }

  function handleTriggerBlur(event) {
    if (containerRef.current && containerRef.current.contains(event.relatedTarget)) {
      return;
    }
    closeMenu({ shouldBlur: true });
  }

  function handleKeyDown(event) {
    if (disabled || normalizedOptions.length === 0) return;

    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault();
        if (!isOpen) {
          openMenu(selectedIndex >= 0 ? selectedIndex : 0);
        } else {
          setActiveIndex((prev) =>
            prev < 0 ? 0 : (prev + 1) % normalizedOptions.length
          );
        }
        break;
      }
      case 'ArrowUp': {
        event.preventDefault();
        if (!isOpen) {
          openMenu(selectedIndex >= 0 ? selectedIndex : normalizedOptions.length - 1);
        } else {
          setActiveIndex((prev) =>
            prev <= 0 ? normalizedOptions.length - 1 : prev - 1
          );
        }
        break;
      }
      case 'Home': {
        if (!isOpen) return;
        event.preventDefault();
        setActiveIndex(0);
        break;
      }
      case 'End': {
        if (!isOpen) return;
        event.preventDefault();
        setActiveIndex(normalizedOptions.length - 1);
        break;
      }
      case 'Enter':
      case ' ': {
        event.preventDefault();
        if (!isOpen) {
          openMenu();
        } else if (activeIndex >= 0 && normalizedOptions[activeIndex]) {
          handleSelect(normalizedOptions[activeIndex].value);
        } else {
          closeMenu();
        }
        break;
      }
      case 'Escape': {
        if (!isOpen) return;
        event.preventDefault();
        closeMenu();
        triggerRef.current?.focus();
        break;
      }
      case 'Tab': {
        if (isOpen) {
          closeMenu({ shouldBlur: true });
        }
        break;
      }
      default:
        break;
    }
  }

  const triggerBorderClasses = hasError
    ? 'border-[#b42318] focus:border-[#b42318] focus:ring-rose-200'
    : isOpen
      ? 'border-lf-green ring-3 ring-lf-green/15'
      : 'border-[#d8e0e8] focus:border-lf-green focus:ring-lf-green/15';

  return (
    <div ref={containerRef} className="relative">
      {name ? <input type="hidden" name={name} value={value} /> : null}

      <button
        ref={triggerRef}
        id={baseId}
        type="button"
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-activedescendant={
          isOpen && activeIndex >= 0 ? `${baseId}-option-${activeIndex}` : undefined
        }
        aria-invalid={hasError}
        aria-describedby={ariaDescribedBy}
        disabled={disabled}
        onClick={() => (isOpen ? closeMenu() : openMenu())}
        onKeyDown={handleKeyDown}
        onBlur={handleTriggerBlur}
        className={`flex w-full items-center justify-between gap-2 rounded-[9px] border bg-white px-3.5 py-3 text-left text-sm transition-colors focus:outline-none focus:ring-3 disabled:cursor-not-allowed disabled:bg-lf-bg/70 disabled:text-lf-muted ${triggerBorderClasses}`}
      >
        <span className={selectedOption ? 'truncate text-lf-ink' : 'truncate text-lf-muted'}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-lf-green-dark' : 'text-lf-muted'
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen ? (
        <ul
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={baseId}
          className="absolute left-0 right-0 z-30 mt-1.5 max-h-60 overflow-y-auto rounded-[11px] border border-lf-line bg-white p-1.5 shadow-[0_14px_34px_rgba(16,37,65,0.14)] focus:outline-none"
        >
          {normalizedOptions.map((option, index) => {
            const isSelected = option.value === value;
            const isActive = index === activeIndex;

            return (
              <li
                key={option.value}
                ref={(el) => {
                  optionRefs.current[index] = el;
                }}
                id={`${baseId}-option-${index}`}
                role="option"
                aria-selected={isSelected}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => handleSelect(option.value)}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  isSelected
                    ? 'bg-lf-green-soft font-bold text-lf-green-dark'
                    : isActive
                      ? 'bg-lf-bg font-medium text-lf-navy'
                      : 'text-lf-ink hover:bg-lf-bg hover:text-lf-navy'
                }`}
              >
                <span className="truncate">{option.label}</span>
                {isSelected ? (
                  <Check className="h-4 w-4 shrink-0 text-lf-green-dark" aria-hidden="true" />
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

export default CustomSelect;
