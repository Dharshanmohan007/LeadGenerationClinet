import muktivaMarkPng from '../../assets/muktiva-mark-80.png';
import muktivaMarkWebp from '../../assets/muktiva-mark-80.webp';
import muktivaWordmarkPng from '../../assets/muktiva-wordmark-256.png';
import muktivaWordmarkWebp from '../../assets/muktiva-wordmark-256.webp';

/**
 * Renders the MUKTIVA soaring-bird emblem paired with the custom MUKTIVA
 * wordmark and crisp HTML tagline sized cleanly for header and footer lockups.
 */
export default function BrandLogo({ size = 'md', lazy = false }) {
  const isCompact = size === 'sm';
  const markDim = isCompact ? 36 : 40;
  const wordmarkWidth = isCompact ? 111 : 122;
  const wordmarkHeight = isCompact ? 20 : 22;
  const loadingAttr = lazy ? 'lazy' : 'eager';
  const decodingAttr = lazy ? 'async' : 'sync';
  const fetchPriorityAttr = lazy ? 'low' : 'high';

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
        <span className="mt-0.5 block text-xs font-semibold leading-tight tracking-normal text-[#dfd1a7]">
          Freedom Begins With Financial Clarity
        </span>
      </div>
    </div>
  );
}
