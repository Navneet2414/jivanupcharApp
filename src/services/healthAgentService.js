import * as FileSystem from 'expo-file-system/legacy';
import { API_BASE_URL } from './apiClient';

const SERVER_ROOT = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

export async function sendHealthAgentMessages(messages) {
  let response;
  try {
    response = await fetch(`${SERVER_ROOT}/api/health-agent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        `Cannot reach Health Assistant at ${SERVER_ROOT}. Check EXPO_PUBLIC_API_URL and ensure the backend is running.`,
      );
    }
    throw error;
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Health Assistant returned an invalid response (${response.status}).`);
  }

  if (!response.ok || typeof data?.reply !== 'string') {
    throw new Error(data?.message || `Health Assistant request failed (${response.status}).`);
  }

  return {
    reply: data.reply,
    urgent: Boolean(data.urgent),
  };
}

export async function sendHealthAgentVoice(messages, audioUri) {
  const encoding = FileSystem.EncodingType?.Base64 || 'base64';
  const audioBase64 = await FileSystem.readAsStringAsync(audioUri, { encoding });

  let response;
  try {
    response = await fetch(`${SERVER_ROOT}/api/health-agent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages,
        audioBase64,
        audioMimeType: 'audio/mp4',
      }),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        `Cannot reach Health Assistant at ${SERVER_ROOT}. Check EXPO_PUBLIC_API_URL and ensure the backend is running.`,
      );
    }
    throw error;
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Health Assistant returned an invalid response (${response.status}).`);
  }

  if (!response.ok || typeof data?.reply !== 'string') {
    throw new Error(data?.message || `Health Assistant voice request failed (${response.status}).`);
  }

  return {
    transcript: data.transcript || 'Voice message',
    reply: data.reply,
    urgent: Boolean(data.urgent),
  };
}
