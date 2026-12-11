import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Alert, Platform } from 'react-native';
import { resolveApiAsset } from '../services/apiClient';

function documentExtension(uri) {
  const path = String(uri).split(/[?#]/)[0];
  return path.match(/\.([a-z0-9]{2,5})$/i)?.[1]?.toLowerCase() || 'pdf';
}

function mimeTypeFor(extension) {
  if (extension === 'png') return 'image/png';
  if (['jpg', 'jpeg'].includes(extension)) return 'image/jpeg';
  if (extension === 'webp') return 'image/webp';
  return 'application/pdf';
}

export async function openRemoteDocument(uri, title, token) {
  if (!uri) throw new Error('This document is not available yet.');

  const remoteUri = resolveApiAsset(uri);
  const extension = documentExtension(remoteUri);
  const localUri = `${FileSystem.cacheDirectory}healthboost-${Date.now()}.${extension}`;
  let downloadedUri = localUri;

  if (/^data:/i.test(remoteUri)) {
    const base64 = remoteUri.split(',').pop();
    await FileSystem.writeAsStringAsync(localUri, base64, { encoding: FileSystem.EncodingType.Base64 });
  } else {
    const response = await FileSystem.downloadAsync(remoteUri, localUri, token
      ? { headers: { Authorization: `Bearer ${token}` } }
      : undefined);
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`The document could not be downloaded (${response.status}).`);
    }
    downloadedUri = response.uri;
  }

  const mimeType = mimeTypeFor(extension);
  const shareDocument = () => Sharing.shareAsync(downloadedUri, {
    mimeType,
    dialogTitle: title || 'Open document',
    UTI: extension === 'pdf' ? 'com.adobe.pdf' : undefined,
  });

  if (Platform.OS === 'android') {
    try {
      const permission = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (permission.granted) {
        const fileName = `${(title || 'health-report').replace(/[^a-z0-9-_]/gi, '-')}-${Date.now()}.${extension}`;
        const destination = await FileSystem.StorageAccessFramework.createFileAsync(
          permission.directoryUri,
          fileName,
          mimeType,
        );
        const base64 = await FileSystem.readAsStringAsync(downloadedUri, { encoding: FileSystem.EncodingType.Base64 });
        await FileSystem.writeAsStringAsync(destination, base64, { encoding: FileSystem.EncodingType.Base64 });
        Alert.alert('Report downloaded', 'The report was saved to the folder you selected.', [
          { text: 'Done' },
          { text: 'Open or share', onPress: () => shareDocument().catch(() => {}) },
        ]);
        return { uri: destination, saved: true };
      }
    } catch {
      // Fall back to the native share sheet if folder access is unavailable.
    }
  }

  if (!await Sharing.isAvailableAsync()) {
    throw new Error('No compatible app is available to open or share this document.');
  }
  await shareDocument();
}
