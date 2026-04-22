import * as SecureStore from 'expo-secure-store';

const DEVICE_ID_KEY = 'deviceId';

const randomHex = (len) => {
  const chars = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
};

export const createClientMutationId = () => (
  `${randomHex(8)}-${randomHex(4)}-${randomHex(4)}-${randomHex(4)}-${randomHex(12)}`
);

export const getOrCreateDeviceId = async () => {
  const existing = await SecureStore.getItemAsync(DEVICE_ID_KEY);
  if (existing) return existing;

  const generated = `resq360-${createClientMutationId()}`;
  await SecureStore.setItemAsync(DEVICE_ID_KEY, generated);
  return generated;
};
