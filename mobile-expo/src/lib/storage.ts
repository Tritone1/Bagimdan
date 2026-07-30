import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const webStorage = {
  get: (key: string) => {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(key);
  },
  set: (key: string, value: string) => {
    if (typeof window !== 'undefined') window.localStorage.setItem(key, value);
  },
  remove: (key: string) => {
    if (typeof window !== 'undefined') window.localStorage.removeItem(key);
  },
};

export const storage = {
  get: async (key: string) =>
    Platform.OS === 'web' ? webStorage.get(key) : SecureStore.getItemAsync(key),
  set: async (key: string, value: string) => {
    if (Platform.OS === 'web') webStorage.set(key, value);
    else await SecureStore.setItemAsync(key, value);
  },
  remove: async (key: string) => {
    if (Platform.OS === 'web') webStorage.remove(key);
    else await SecureStore.deleteItemAsync(key);
  },
};
