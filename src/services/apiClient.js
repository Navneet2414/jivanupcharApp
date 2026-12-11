import { NativeModules } from 'react-native';

function resolveApiBaseUrl() {
  const configured = (
    process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000/api/v1'
  ).replace(/\/+$/, '');

  const scriptURL = NativeModules?.SourceCode?.scriptURL;
  if (typeof scriptURL === 'string') {
    const match = scriptURL.match(/^https?:\/\/([^/:]+)(?::\d+)?/i);
    const metroHost = match?.[1];
    if (
      metroHost &&
      /^\d+\.\d+\.\d+\.\d+$/.test(metroHost) &&
      metroHost !== '127.0.0.1' &&
      /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.\d+\.\d+\.\d+)(:\d+)?/i.test(configured)
    ) {
      return configured.replace(
        /^(https?:\/\/)[^/:]+(:\d+)?/i,
        (_, proto, port) => `${proto}${metroHost}${port || ':4000'}`,
      );
    }
  }

  return configured;
}

export const API_BASE_URL = resolveApiBaseUrl();

export async function requestApi(path, { method = 'POST', data, token } = {}) {
  const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
  const headers = {};

  if (data && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: data ? (isFormData ? data : JSON.stringify(data)) : undefined,
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        `Cannot reach the Jivan Upchar service at ${API_BASE_URL}. For Expo Go, set EXPO_PUBLIC_API_URL to your computer's LAN IP and ensure the backend is running.`,
      );
    }
    throw error;
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error(`The Jivan Upchar service returned an invalid response (${response.status}).`);
  }

  if (!response.ok) {
    throw new Error(result?.message || `Service request failed (${response.status}).`);
  }

  return result;
}

export function resolveApiAsset(uri) {
  if (!uri || /^(https?:|file:|content:|data:)/i.test(uri)) {
    return uri;
  }
  const serverRoot = API_BASE_URL.replace(/\/api\/v1\/?$/, '');
  const assetPath = uri.replace(/^\/+/, '');
  return `${serverRoot}/${assetPath.startsWith('uploads/') ? assetPath : `uploads/${assetPath}`}`;
}
