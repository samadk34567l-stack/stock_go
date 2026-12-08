const cacheStore = new Map();
const MAX_CACHE_ENTRIES = 500;

let cacheHits = 0;
let cacheMisses = 0;

exports.getCachedValue = (key) => {
  try {
    const item = cacheStore.get(key);
    if (!item) {
      cacheMisses += 1;
      return null;
    }
    if (Date.now() > item.expiresAt) {
      cacheStore.delete(key);
      cacheMisses += 1;
      return null;
    }
    cacheHits += 1;
    return item.payload;
  } catch (err) {
    return null;
  }
};

exports.setCachedValue = (key, payload, ttlSeconds = 20) => {
  try {
    if (cacheStore.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = cacheStore.keys().next().value;
      if (oldestKey) cacheStore.delete(oldestKey);
    }
    cacheStore.set(key, {
      payload,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  } catch (err) {}
};

exports.flushAllCache = () => {
  try {
    cacheStore.clear();
  } catch (err) {}
};

exports.getCacheStats = () => {
  try {
    const total = cacheHits + cacheMisses;
    return {
      activeKeysCount: cacheStore.size,
      maxCapacity: MAX_CACHE_ENTRIES,
      cacheHits,
      cacheMisses,
      hitRatePercent: total > 0 ? Math.round((cacheHits / total) * 100) : 0,
    };
  } catch (err) {
    return { activeKeysCount: 0, cacheHits: 0, cacheMisses: 0, hitRatePercent: 0 };
  }
};

