import * as SecureStore from 'expo-secure-store';

const BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://192.168.29.20:5000/api';
const TOKEN_KEY = 'userToken';

const readJsonResponse = async (response) => {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { status: 'error', message: 'Invalid JSON response from server.' };
  }
};

const getToken = async () => {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  if (!token) {
    throw new Error('No authentication token found. Please login again.');
  }
  return token;
};

const createSyncMeta = (sync = {}) => ({
  clientMutationId: sync.clientMutationId,
  deviceId: sync.deviceId,
  baseVersion: sync.baseVersion || null,
  changedFields: Array.isArray(sync.changedFields) ? sync.changedFields : [],
  changedAtClientTs: sync.changedAtClientTs || new Date().toISOString()
});

export const normalizePhoneNumberInput = (phone) => {
  if (!phone || typeof phone !== 'string') return null;

  const digitsOnly = phone.trim().replace(/\D/g, '');
  if (digitsOnly.length < 7 || digitsOnly.length > 15) {
    return null;
  }

  return digitsOnly;
};

// --- LOGIN API ---
export const loginUserApi = async (phone_number, password) => {
  try {
    const response = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone_number, password }),
    });

    const data = await readJsonResponse(response);
    if (!response.ok || data.status !== 'success') {
      throw new Error(data.message || 'Login failed.');
    }
    return data;
  } catch (error) {
    console.error('Login Network Error:', error);
    throw error;
  }
};

export const fetchMeApi = async () => {
  try {
    const token = await getToken();
    const response = await fetch(`${BASE_URL}/auth/me`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await readJsonResponse(response);
    if (!response.ok || data.status !== 'success') {
      throw new Error(data.message || 'Failed to fetch profile.');
    }

    return data.data;
  } catch (error) {
    console.error('Auth Me Error:', error);
    throw error;
  }
};

export const fetchReporterSummaryApi = async (phone) => {
  const normalizedPhone = normalizePhoneNumberInput(phone);
  if (!normalizedPhone) {
    throw new Error('A valid reporter phone number is required.');
  }

  try {
    const token = await getToken();
    const response = await fetch(`${BASE_URL}/encounters/reporter-summary?phone=${encodeURIComponent(normalizedPhone)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await readJsonResponse(response);
    if (!response.ok || data.status !== 'success') {
      throw new Error(data.message || 'Failed to fetch reporter summary.');
    }

    return data.data;
  } catch (error) {
    console.error('Reporter Summary Error:', error);
    throw error;
  }
};

export const getAppSettingsApi = async () => {
  try {
    const token = await getToken();
    const response = await fetch(`${BASE_URL}/settings`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await readJsonResponse(response);
    if (!response.ok || data.status !== 'success') {
      throw new Error(data.message || 'Failed to fetch app settings.');
    }

    return data.data;
  } catch (error) {
    console.error('App Settings Error:', error);
    throw error;
  }
};

export const uploadMediaToCloud = async (fileUri, mediaType) => {
  try {
    const token = await getToken();
    const formData = new FormData();

    const isRemoteUrl = typeof fileUri === 'string' && /^https?:\/\//i.test(fileUri);
    if (isRemoteUrl) {
      return fileUri;
    }

    formData.append('media', {
      uri: fileUri,
      name: `rescue_media.${mediaType === 'audio' ? 'm4a' : mediaType === 'video' ? 'mp4' : 'jpg'}`,
      type: mediaType === 'audio' ? 'audio/m4a' : mediaType === 'video' ? 'video/mp4' : 'image/jpeg',
    });

    const response = await fetch(`${BASE_URL}/upload`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    const data = await readJsonResponse(response);
    if (!response.ok || data.status !== 'success') {
      throw new Error(data.message || 'Upload failed.');
    }

    return data.data.media_url;

  } catch (error) {
    console.error('Network Error in uploadMediaToCloud:', error);
    throw error;
  }
};

export const createEncounterInDatabase = async (payload) => {
  try {
    const token = await getToken();
    const sync = createSyncMeta(payload.sync);
    const normalizedReporterPhone = normalizePhoneNumberInput(payload.reporter_phone);
    const mediaType = payload.initial_media_is_video ? 'video' : 'image';

    const cloudMediaUrl = await uploadMediaToCloud(payload.initial_media_url, mediaType);
    const cloudAudioUrl = payload.initial_audio_url ? await uploadMediaToCloud(payload.initial_audio_url, 'audio') : null;

    const response = await fetch(`${BASE_URL}/encounters`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        ...sync,
        initial_media_url: cloudMediaUrl,
        initial_media_is_video: !!payload.initial_media_is_video,
        initial_audio_url: cloudAudioUrl,
        pickup_lat: payload.pickup_lat,
        pickup_lon: payload.pickup_lon,
        pickup_accuracy_m: payload.pickup_accuracy_m ?? null,
        pickup_captured_at: payload.pickup_captured_at || null,
        reporter_name: payload.reporter_name || null,
        reporter_phone: normalizedReporterPhone,
        reporter_is_anonymous: payload.reporter_is_anonymous !== false,
        qr_code_id: payload.qr_code_id || null
      }),
    });

    const data = await readJsonResponse(response);
    if (!response.ok || data.status !== 'success') {
      throw new Error(data.message || 'Failed to save encounter.');
    }

    return data;
  } catch (error) {
    console.error('Database Sync Error:', error);
    throw error;
  }
};