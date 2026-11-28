import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { validateAuditFilterInputs } from '../../config/super-admin/auditConfig';

/**
 * Pure query-state reader so filter extraction stays uniform across Audit Logs
 * and Login History views and can be verified deterministically in tests.
 */
export function readAuditQueryState(searchParams, { allowCategory = true } = {}) {
  const get = (key, fallback = '') => {
    const val = searchParams?.get?.(key);
    return typeof val === 'string' && val.trim() ? val.trim() : fallback;
  };

  const parsedPage = Number(get('page', '1'));
  const parsedLimit = Number(get('limit', '20'));

  const state = {
    eventType: get('eventType', 'all'),
    outcome: get('outcome', 'all'),
    actorUserId: get('actorUserId', ''),
    targetUserId: get('targetUserId', ''),
    dateFrom: get('dateFrom', ''),
    dateTo: get('dateTo', ''),
    sortOrder: get('sortOrder', 'desc') === 'asc' ? 'asc' : 'desc',
    page:
      Number.isInteger(parsedPage) && parsedPage >= 1 && parsedPage <= 10000
        ? parsedPage
        : 1,
    limit:
      Number.isInteger(parsedLimit) && [10, 20, 50].includes(parsedLimit)
        ? parsedLimit
        : 20,
  };

  if (allowCategory) {
    state.category = get('category', 'all');
  }

  return state;
}

/**
 * Computes URLSearchParams updates for filter/sort/pagination changes while
 * deleting default values and resetting to page 1 on non-page mutations.
 */
export function buildUpdatedSearchParams(
  prevParams,
  patch,
  { resetPage = true } = {}
) {
  const next = new URLSearchParams(prevParams);
  Object.entries(patch).forEach(([key, rawVal]) => {
    const val = typeof rawVal === 'string' ? rawVal.trim() : rawVal;
    const isDefault =
      val === '' ||
      val === null ||
      val === undefined ||
      val === 'all' ||
      (key === 'sortOrder' && val === 'desc') ||
      (key === 'limit' && Number(val) === 20) ||
      (key === 'page' && Number(val) === 1);

    if (isDefault) {
      next.delete(key);
    } else {
      next.set(key, String(val));
    }
  });

  if (resetPage && patch.page === undefined) {
    next.delete('page');
  }

  return next;
}

/**
 * Shared stateful resource hook managing URL-synchronized filters, validated ID/date
 * drafts, request cancellation, loading/empty/error states, and server pagination.
 */
export function useAuditQueryResource({
  fetcher,
  allowCategory = true,
  initialState = null,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryState = useMemo(
    () => readAuditQueryState(searchParams, { allowCategory }),
    [searchParams, allowCategory]
  );

  const [draftInputs, setDraftInputs] = useState({
    actorUserId: queryState.actorUserId,
    targetUserId: queryState.targetUserId,
    dateFrom: queryState.dateFrom,
    dateTo: queryState.dateTo,
  });
  const [validationErrors, setValidationErrors] = useState({});

  const [data, setData] = useState(initialState?.data ?? null);
  const [isLoading, setIsLoading] = useState(
    initialState?.isLoading !== undefined ? initialState.isLoading : !initialState?.data && !initialState?.error
  );
  const [error, setError] = useState(initialState?.error ?? null);

  const requestSeqRef = useRef(0);
  const abortRef = useRef(null);

  useEffect(() => {
    setDraftInputs({
      actorUserId: queryState.actorUserId,
      targetUserId: queryState.targetUserId,
      dateFrom: queryState.dateFrom,
      dateTo: queryState.dateTo,
    });
  }, [
    queryState.actorUserId,
    queryState.targetUserId,
    queryState.dateFrom,
    queryState.dateTo,
  ]);

  const loadRecords = useCallback(async () => {
    if (initialState) return;

    const validation = validateAuditFilterInputs(queryState);
    if (!validation.isValid) {
      setValidationErrors(validation.errors);
      setIsLoading(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const seq = ++requestSeqRef.current;

    setIsLoading(true);
    setError(null);

    try {
      const result = await fetcher(queryState, { signal: controller.signal });
      if (seq !== requestSeqRef.current) return;
      setData(result);
    } catch (err) {
      if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') {
        return;
      }
      if (seq !== requestSeqRef.current) return;
      setError(err);
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [fetcher, queryState, initialState]);

  useEffect(() => {
    loadRecords();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadRecords]);

  const updateParams = useCallback(
    (patch, options = { resetPage: true }) => {
      setSearchParams(
        (prev) => buildUpdatedSearchParams(prev, patch, options),
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const applyDraftFilters = useCallback(
    (event) => {
      event?.preventDefault?.();
      const validation = validateAuditFilterInputs(draftInputs);
      setValidationErrors(validation.errors);
      if (!validation.isValid) {
        return false;
      }
      updateParams({
        actorUserId: draftInputs.actorUserId.trim(),
        targetUserId: draftInputs.targetUserId.trim(),
        dateFrom: draftInputs.dateFrom,
        dateTo: draftInputs.dateTo,
      });
      return true;
    },
    [draftInputs, updateParams]
  );

  const clearAllFilters = useCallback(() => {
    setDraftInputs({
      actorUserId: '',
      targetUserId: '',
      dateFrom: '',
      dateTo: '',
    });
    setValidationErrors({});
    setSearchParams(new URLSearchParams(), { replace: true });
  }, [setSearchParams]);

  const hasActiveFilters = Boolean(
    (allowCategory && queryState.category !== 'all') ||
      queryState.eventType !== 'all' ||
      queryState.outcome !== 'all' ||
      queryState.actorUserId ||
      queryState.targetUserId ||
      queryState.dateFrom ||
      queryState.dateTo
  );

  return {
    queryState,
    draftInputs,
    setDraftInputs,
    validationErrors,
    setValidationErrors,
    data,
    isLoading,
    error,
    hasActiveFilters,
    loadRecords,
    updateParams,
    applyDraftFilters,
    clearAllFilters,
  };
}
