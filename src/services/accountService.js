import * as SecureStore from 'expo-secure-store';
import { requestApi } from './apiClient';
const SESSION_KEY = 'jivanupchar.session';

const accountRoutes = {
  user: {
    login: '/user/userLogin',
    register: '/user/userRegister',
    accountKey: 'user',
  },
  doctor: {
    login: '/doctor/login',
    register: '/doctor/register',
    accountKey: 'doctor',
  },
  laboratory: {
    login: '/laboratory/login',
    register: '/laboratory/register',
    accountKey: 'lab',
  },
  pharmacy: {
    login: '/pharmacy/login',
    register: '/pharmacy/register',
    accountKey: 'pharmacy',
  },
};

export async function signInToAccount(role, credentials) {
  const config = accountRoutes[role];
  if (!config) {
    throw new Error('Choose a supported account type.');
  }

  const result = await requestApi(config.login, { data: credentials });
  const account = result[config.accountKey];
  if (!result.token || !account) {
    throw new Error(result.message || 'The account service returned incomplete login details.');
  }

  const session = { token: result.token, user: account, role };
  await saveSession(session);
  return session;
}

export function saveSession(session) {
  return SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
}

export async function updateAccountProfile(role, user, updates, token) {
  const id = user?.id || user?._id;
  if (role !== 'pharmacy' && !id) throw new Error('Your account ID is missing. Sign in again and retry.');

  const paths = {
    user: `/user/updateUserProfile/${id}`,
    doctor: `/doctor/updateProfile/${id}`,
    laboratory: `/laboratory/updateProfile/${id}`,
    pharmacy: '/pharmacy/profile',
  };
  if (!paths[role]) throw new Error('This account type cannot edit profile details.');

  const result = await requestApi(paths[role], { method: 'PUT', data: updates, token });
  return result.user || result.doctor || result.lab || result.laboratory || result.pharmacy || updates;
}

export async function updatePatientProfileImage(user, image, token) {
  const id = user?.id || user?._id;
  if (!id) throw new Error('Your account ID is missing. Sign in again and retry.');
  if (!image?.uri) throw new Error('Choose an image before uploading.');

  const extension = image.uri.split('.').pop()?.split('?')[0] || 'jpg';
  const data = new FormData();
  data.append('profileImage', {
    uri: image.uri,
    name: image.fileName || `patient-profile.${extension}`,
    type: image.mimeType || `image/${extension === 'jpg' ? 'jpeg' : extension}`,
  });
  const result = await requestApi(`/user/updateUserProfile/${id}`, { method: 'PUT', data, token });
  if (!result.user?.profileImage) throw new Error(result.message || 'The profile photo could not be saved.');
  return result.user;
}

export async function registerAccount(role, values) {
  const config = accountRoutes[role];
  if (!config) {
    throw new Error('Choose a supported account type.');
  }

  let data = values;
  if (role === 'doctor') {
    const addressInner = JSON.stringify({
      street: values.street || '',
      city: values.city || '',
      state: values.state || '',
      country: 'India',
      pincode: values.pincode || '',
    }).slice(1, -1);
    const defaultDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const image = values.profileImage;

    if (image?.uri) {
      const formData = new FormData();
      Object.entries(values).forEach(([key, value]) => {
        if (key !== 'profileImage' && value !== undefined && value !== null && value !== '') {
          formData.append(key, String(value));
        }
      });
      const rawUri = String(image.uri);
      const rawExt = (rawUri.split('.').pop()?.split('?')[0] || 'jpg').toLowerCase();
      const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(rawExt) ? rawExt : 'jpeg';
      const safeMime = image.mimeType && image.mimeType.includes('/')
        ? image.mimeType.replace('image/jpg', 'image/jpeg')
        : `image/${safeExt === 'jpg' ? 'jpeg' : safeExt}`;
      const safeName = String(image.fileName || `doctor-profile.${safeExt}`).replace(/[^a-zA-Z0-9._-]/g, '_');

      formData.append('profileImage', {
        uri: rawUri,
        name: safeName,
        type: safeMime,
      });
      formData.append('address', addressInner);
      formData.append('availableDays', JSON.stringify(defaultDays));
      data = formData;
    } else {
      const { profileImage: _unused, ...rest } = values;
      data = {
        ...rest,
        address: addressInner,
        availableDays: defaultDays,
      };
    }
  }

  return requestApi(config.register, { data });
}

export function verifyRegistrationOtp(role, email, otp) {
  const routes = {
    user: { path: '/user/verifyOtp', data: { email, otp } },
    doctor: { path: '/doctor/verify-otp', data: { email, otp, role } },
    laboratory: { path: '/laboratory/verify-otp', data: { email, otp } },
    pharmacy: { path: '/pharmacy/verify-otp', data: { email, otp } },
  };
  const verification = routes[role];
  if (!verification) {
    throw new Error('Choose a supported account type.');
  }
  return requestApi(verification.path, { data: verification.data });
}

export function resendRegistrationOtp(role, email) {
  if (!accountRoutes[role]) {
    throw new Error('Choose a supported account type.');
  }
  return requestApi('/common/resend-otp', { data: { email, role } });
}

export function requestPasswordReset(role, email) {
  if (!accountRoutes[role]) {
    throw new Error('Choose a supported account type.');
  }
  return requestApi('/common/forgot-password', { data: { email, role } });
}

export function resetAccountPassword(role, email, otp, newPassword) {
  if (!accountRoutes[role]) {
    throw new Error('Choose a supported account type.');
  }
  return requestApi('/common/reset-password', {
    data: { email, role, otp, newPassword },
  });
}

export function bookDoctorAppointment(data, token) {
  return requestApi('/doctor/bookDoctorAppointment', { data, token });
}

export async function restoreSession() {
  const storedSession = await SecureStore.getItemAsync(SESSION_KEY);
  if (!storedSession) {
    return null;
  }

  try {
    const session = JSON.parse(storedSession);
    if (!session?.token || !session?.user || !accountRoutes[session.role]) {
      await SecureStore.deleteItemAsync(SESSION_KEY);
      return null;
    }
    return session;
  } catch (error) {
    await SecureStore.deleteItemAsync(SESSION_KEY);
    throw new Error(`Unable to restore the saved account session: ${error.message}`);
  }
}

export function signOutFromAccount() {
  return SecureStore.deleteItemAsync(SESSION_KEY);
}
