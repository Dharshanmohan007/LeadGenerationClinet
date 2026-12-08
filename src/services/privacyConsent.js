import {
  setMetaAdvertisingConsent,
  withdrawMetaAdvertisingConsent,
} from './metaPixel';

export const PRIVACY_POLICY_VERSION = '2026-12-02-v1';

const DB_NAME = 'muktiva_privacy_preferences';
const DB_VERSION = 1;
const STORE_NAME = 'preferences';
const CONSENT_RECORD_KEY = 'meta_advertising_consent';
const ANALYTICS_OPT_OUT_KEY = 'ga_analytics_opt_out';
const GA_MEASUREMENT_ID = 'G-QJ0G2K0TYP';

const VALID_DECISIONS = new Set(['accepted', 'rejected', 'withdrawn']);

let fallbackMemoryRecord = null;
let fallbackAnalyticsOptOut = false;
const subscribers = new Set();

const SERVER_SNAPSHOT = Object.freeze({
  hasLoaded: false,
  decision: null,
  updatedAt: null,
  policyVersion: PRIVACY_POLICY_VERSION,
  isAccepted: false,
  isRejected: false,
  isWithdrawn: false,
  analyticsEnabled: true,
  isPreferencesOpen: false,
});

let currentSnapshot = Object.freeze({
  ...SERVER_SNAPSHOT,
});

function syncGaDisableFlag(analyticsEnabled) {
  if (typeof window !== 'undefined') {
    window[`ga-disable-${GA_MEASUREMENT_ID}`] = analyticsEnabled === false;
  }
}

function buildSnapshot(
  record,
  { hasLoaded, isPreferencesOpen, analyticsEnabled = !fallbackAnalyticsOptOut }
) {
  const validRecord = validateConsentRecord(record);
  const decision = validRecord ? validRecord.decision : null;

  return Object.freeze({
    hasLoaded: Boolean(hasLoaded),
    decision,
    updatedAt: validRecord ? validRecord.updatedAt : null,
    policyVersion: validRecord ? validRecord.policyVersion : PRIVACY_POLICY_VERSION,
    isAccepted: decision === 'accepted',
    isRejected: decision === 'rejected',
    isWithdrawn: decision === 'withdrawn',
    analyticsEnabled: Boolean(analyticsEnabled),
    isPreferencesOpen: Boolean(isPreferencesOpen),
  });
}

function emitChange(nextSnapshot) {
  currentSnapshot = nextSnapshot;
  subscribers.forEach((listener) => {
    try {
      listener();
    } catch {
      // Keep store emission resilient across listeners.
    }
  });
}

/**
 * Validates a persisted consent preference record.
 * Fails closed: mismatched policy versions or malformed payloads return null.
 */
export function validateConsentRecord(rawRecord) {
  if (!rawRecord || typeof rawRecord !== 'object') {
    return null;
  }

  const { decision, updatedAt, policyVersion } = rawRecord;
  if (!VALID_DECISIONS.has(decision)) {
    return null;
  }
  if (typeof policyVersion !== 'string' || policyVersion !== PRIVACY_POLICY_VERSION) {
    return null;
  }
  if (typeof updatedAt !== 'string' || Number.isNaN(Date.parse(updatedAt))) {
    return null;
  }

  return {
    decision,
    updatedAt,
    policyVersion,
  };
}

function getIndexedDbFactory() {
  if (typeof window !== 'undefined' && window.indexedDB) {
    return window.indexedDB;
  }
  if (typeof globalThis !== 'undefined' && globalThis.indexedDB) {
    return globalThis.indexedDB;
  }
  return null;
}

function openPreferencesDatabase() {
  const idb = getIndexedDbFactory();
  if (!idb || typeof idb.open !== 'function') {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = idb.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        try {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'key' });
          }
        } catch {
          // Handled safely via onerror / fallback.
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readRecordFromIndexedDb() {
  const db = await openPreferencesDatabase();
  if (!db) {
    return fallbackMemoryRecord;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(CONSENT_RECORD_KEY);

      req.onsuccess = () => {
        const result = req.result ?? null;
        if (result) {
          fallbackMemoryRecord = validateConsentRecord(result);
        }
        resolve(result);
      };
      req.onerror = () => resolve(fallbackMemoryRecord);
      tx.oncomplete = () => {
        try {
          db.close?.();
        } catch {
          // Ignore close errors.
        }
      };
    } catch {
      try {
        db.close?.();
      } catch {
        // Ignore close errors.
      }
      resolve(fallbackMemoryRecord);
    }
  });
}

async function writeRecordToIndexedDb(record) {
  fallbackMemoryRecord = record;

  const db = await openPreferencesDatabase();
  if (!db) {
    return true;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put({
        key: CONSENT_RECORD_KEY,
        ...record,
      });

      tx.oncomplete = () => {
        try {
          db.close?.();
        } catch {
          // Ignore close errors.
        }
        resolve(true);
      };
      tx.onerror = () => {
        try {
          db.close?.();
        } catch {
          // Ignore close errors.
        }
        resolve(false);
      };
    } catch {
      try {
        db.close?.();
      } catch {
        // Ignore close errors.
      }
      resolve(false);
    }
  });
}

async function readAnalyticsOptOutFromIndexedDb() {
  const db = await openPreferencesDatabase();
  if (!db) {
    return fallbackAnalyticsOptOut;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(ANALYTICS_OPT_OUT_KEY);
      req.onsuccess = () => {
        const optOut = Boolean(req.result?.optOut === true);
        fallbackAnalyticsOptOut = optOut;
        resolve(optOut);
      };
      req.onerror = () => resolve(fallbackAnalyticsOptOut);
      tx.oncomplete = () => {
        try {
          db.close?.();
        } catch {
          // Ignore close errors.
        }
      };
    } catch {
      try {
        db.close?.();
      } catch {
        // Ignore close errors.
      }
      resolve(fallbackAnalyticsOptOut);
    }
  });
}

async function writeAnalyticsOptOutToIndexedDb(optOut) {
  fallbackAnalyticsOptOut = Boolean(optOut);
  const db = await openPreferencesDatabase();
  if (!db) return true;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put({
        key: ANALYTICS_OPT_OUT_KEY,
        optOut: Boolean(optOut),
        updatedAt: new Date().toISOString(),
      });
      tx.oncomplete = () => {
        try {
          db.close?.();
        } catch {
          // Ignore close errors.
        }
        resolve(true);
      };
      tx.onerror = () => {
        try {
          db.close?.();
        } catch {
          // Ignore close errors.
        }
        resolve(false);
      };
    } catch {
      try {
        db.close?.();
      } catch {
        // Ignore close errors.
      }
      resolve(false);
    }
  });
}

const defaultStorageAdapter = {
  read: readRecordFromIndexedDb,
  write: writeRecordToIndexedDb,
  readAnalyticsOptOut: readAnalyticsOptOutFromIndexedDb,
  writeAnalyticsOptOut: writeAnalyticsOptOutToIndexedDb,
};

function syncMetaPixelConsentForDecision(decision, { loadedSession = false } = {}) {
  if (decision === 'accepted') {
    setMetaAdvertisingConsent(true);
    return;
  }

  if (loadedSession && decision === 'withdrawn') {
    withdrawMetaAdvertisingConsent();
    return;
  }

  // Missing, rejected, or withdrawn records always keep Meta Pixel disabled.
  withdrawMetaAdvertisingConsent();
}

/**
 * Hydrates advertising consent preferences on app startup.
 * Always keeps Meta Pixel disabled if consent is missing, rejected, withdrawn, or stale.
 */
export async function hydrateAdvertisingConsent({
  storage = defaultStorageAdapter,
} = {}) {
  let rawRecord = null;
  let analyticsOptOut = false;
  try {
    rawRecord = await storage.read();
  } catch {
    rawRecord = null;
  }

  try {
    if (typeof storage.readAnalyticsOptOut === 'function') {
      analyticsOptOut = Boolean(await storage.readAnalyticsOptOut());
    }
  } catch {
    analyticsOptOut = false;
  }

  syncGaDisableFlag(!analyticsOptOut);

  const validRecord = validateConsentRecord(rawRecord);
  const decision = validRecord ? validRecord.decision : null;

  if (decision === 'accepted') {
    setMetaAdvertisingConsent(true);
  } else {
    // On cold load/missing/rejected/withdrawn state, keep Meta Pixel completely off
    // without triggering any Meta script calls if none was initialized.
    withdrawMetaAdvertisingConsent({ onlyIfInitialized: true });
  }

  const nextSnapshot = buildSnapshot(validRecord, {
    hasLoaded: true,
    isPreferencesOpen: currentSnapshot.isPreferencesOpen,
    analyticsEnabled: !analyticsOptOut,
  });
  emitChange(nextSnapshot);
  return nextSnapshot;
}

export async function setAnalyticsPreference(
  enabled,
  { storage = defaultStorageAdapter } = {}
) {
  const analyticsEnabled = enabled !== false;
  const optOut = !analyticsEnabled;
  syncGaDisableFlag(analyticsEnabled);

  try {
    if (typeof storage.writeAnalyticsOptOut === 'function') {
      await storage.writeAnalyticsOptOut(optOut);
    }
  } catch {
    // Ignore storage failures.
  }

  emitChange(
    Object.freeze({
      ...currentSnapshot,
      hasLoaded: true,
      analyticsEnabled,
    })
  );
  return analyticsEnabled;
}

async function persistConsentDecision(decision, { storage = defaultStorageAdapter } = {}) {
  const sanitizedDecision = VALID_DECISIONS.has(decision) ? decision : 'rejected';
  const record = {
    decision: sanitizedDecision,
    updatedAt: new Date().toISOString(),
    policyVersion: PRIVACY_POLICY_VERSION,
  };

  syncMetaPixelConsentForDecision(sanitizedDecision, { loadedSession: true });

  try {
    await storage.write(record);
  } catch {
    // Storage failures never break rejection/withdrawal or expose tracking.
  }

  const nextSnapshot = buildSnapshot(record, {
    hasLoaded: true,
    isPreferencesOpen: false,
    analyticsEnabled: currentSnapshot.analyticsEnabled,
  });
  emitChange(nextSnapshot);
  return nextSnapshot;
}

export function acceptAdvertisingConsent(options = {}) {
  return persistConsentDecision('accepted', options);
}

export function rejectAdvertisingConsent(options = {}) {
  return persistConsentDecision('rejected', options);
}

export function withdrawAdvertisingConsent(options = {}) {
  return persistConsentDecision('withdrawn', options);
}

export function openAdvertisingPreferences() {
  if (currentSnapshot.isPreferencesOpen) return;
  emitChange(
    Object.freeze({
      ...currentSnapshot,
      isPreferencesOpen: true,
    })
  );
}

export function closeAdvertisingPreferences() {
  if (!currentSnapshot.isPreferencesOpen) return;
  emitChange(
    Object.freeze({
      ...currentSnapshot,
      isPreferencesOpen: false,
    })
  );
}

export function getAdvertisingConsentSnapshot() {
  return currentSnapshot;
}

export function getServerAdvertisingConsentSnapshot() {
  return typeof window === 'undefined' ? SERVER_SNAPSHOT : currentSnapshot;
}

export function subscribeAdvertisingConsent(listener) {
  subscribers.add(listener);
  return () => {
    subscribers.delete(listener);
  };
}

/**
 * Resets in-memory consent snapshot and subscribers for isolated unit tests.
 */
export function resetAdvertisingConsentForTesting({ clearMemoryRecord = true } = {}) {
  if (clearMemoryRecord) {
    fallbackMemoryRecord = null;
    fallbackAnalyticsOptOut = false;
  }
  syncGaDisableFlag(true);
  currentSnapshot = Object.freeze({
    ...SERVER_SNAPSHOT,
  });
}
