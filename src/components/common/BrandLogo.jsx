import muktivaMarkPng from '../../assets/muktiva-mark-80.png';
import muktivaMarkWebp from '../../assets/muktiva-mark-80.webp';
import muktivaWordmarkPng from '../../assets/muktiva-wordmark-256.png';
import muktivaWordmarkWebp from '../../assets/muktiva-wordmark-256.webp';

/**
 * Renders the MUKTIVA soaring-bird emblem paired with the custom MUKTIVA
 * wordmark and crisp HTML tagline sized cleanly for light/dark header and footer lockups.
 */
export default function BrandLogo({
  size = 'md',
  lazy = false,
  surface = 'dark',
  showTagline = true,
}) {
  const isCompact = size === 'sm';
  const markDim = isCompact ? 36 : 40;
  const wordmarkWidth = isCompact ? 111 : 122;
  const wordmarkHeight = isCompact ? 20 : 22;
  const loadingAttr = lazy ? 'lazy' : 'eager';
  const decodingAttr = lazy ? 'async' : 'sync';
  const fetchPriorityAttr = lazy ? 'low' : 'high';
  const isLightSurface = surface === 'light';

  return (
    <div className="inline-flex items-center gap-2 sm:gap-2.5">
      <picture className="shrink-0">
        <source srcSet={muktivaMarkWebp} type="image/webp" />
        <img
          src={muktivaMarkPng}
          alt=""
          aria-hidden="true"
          width={markDim}
          height={markDim}
          loading={loadingAttr}
          decoding={decodingAttr}
          fetchPriority={fetchPriorityAttr}
          className={
            isCompact
              ? 'h-8 w-8 shrink-0 object-contain sm:h-9 sm:w-9'
              : 'h-9 w-9 shrink-0 object-contain sm:h-10 sm:w-10'
          }
        />
      </picture>
      <div className="flex min-w-0 flex-col">
        {isLightSurface ? (
          <span
            className={
              isCompact
                ? 'text-lg font-extrabold leading-none tracking-[-0.02em] text-[#123E9A] sm:text-[19px]'
                : 'text-xl font-extrabold leading-none tracking-[-0.02em] text-[#123E9A] sm:text-[22px]'
            }
          >
            MUKTIVA
          </span>
        ) : (
          <picture>
            <source srcSet={muktivaWordmarkWebp} type="image/webp" />
            <img
              src={muktivaWordmarkPng}
              alt="MUKTIVA"
              width={wordmarkWidth}
              height={wordmarkHeight}
              loading={loadingAttr}
              decoding={decodingAttr}
              fetchPriority={fetchPriorityAttr}
              className={
                isCompact
                  ? 'h-4 w-auto self-start object-contain sm:h-5'
                  : 'h-5 w-auto self-start object-contain sm:h-5.5'
              }
            />
          </picture>
        )}
        {showTagline && (
          <span
            className={`mt-0.5 text-xs font-bold leading-tight tracking-normal ${
              isLightSurface
                ? 'hidden text-[#536789] min-[420px]:block'
                : 'block text-[#FFD12F]'
            }`}
          >
            Freedom Begins With Financial Clarity
          </span>
        )}
      </div>
    </div>
  );
}
