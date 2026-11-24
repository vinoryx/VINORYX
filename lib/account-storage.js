/* Hosted-only adapter. The standalone owner build keeps its established storage.
 * The prefix matches earlier account-scoped hosted saves. No unscoped data is
 * copied into a signed-in account, including during legacy backup migration.
 */
const vxMemberAccount = '__VINORYX_ACCOUNT_NAMESPACE__';
const localStorage = (() => {
  'use strict';
  const valid = /^[a-f0-9]{64}$/.test(vxMemberAccount);
  const prefix = 'vinoryx.member.' + vxMemberAccount + '.';
  const storage = () => {
    if (!valid) throw new Error('Sign in again before saving or recalling account data.');
    return globalThis.localStorage;
  };
  const keys = () => {
    const source = storage(), result = [];
    for (let i = 0; i < source.length; i++) {
      const key = source.key(i);
      if (typeof key === 'string' && key.startsWith(prefix)) result.push(key.slice(prefix.length));
    }
    return result;
  };
  return Object.freeze({
    getItem(key) { return storage().getItem(prefix + String(key)); },
    setItem(key, value) { storage().setItem(prefix + String(key), String(value)); },
    removeItem(key) { storage().removeItem(prefix + String(key)); },
    clear() { for (const key of keys()) storage().removeItem(prefix + key); },
    key(index) { return keys()[Number(index)] ?? null; },
    get length() { return keys().length; },
  });
})();
