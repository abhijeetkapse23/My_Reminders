import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  items: '@myreminders/items/v1',
  history: '@myreminders/history/v1',
  handledResponses: '@myreminders/handled-responses/v1',
};

async function readJSON(key, fallback) {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    console.warn('[storage] read failed', key, e);
    return fallback;
  }
}

async function writeJSON(key, value) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('[storage] write failed', key, e);
  }
}

export const loadItems = () => readJSON(KEYS.items, []);
export const saveItems = (items) => writeJSON(KEYS.items, items);

export const loadHistory = () => readJSON(KEYS.history, []);
export const saveHistory = (history) => writeJSON(KEYS.history, history);

/** Remembers which notification taps we already processed, so a cold start never re-applies one. */
export const loadHandledResponses = () => readJSON(KEYS.handledResponses, []);
export const saveHandledResponses = (ids) => writeJSON(KEYS.handledResponses, ids.slice(-50));
