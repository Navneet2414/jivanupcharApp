import { requestApi, resolveApiAsset } from './apiClient';

function requireList(value, label) {
  if (!Array.isArray(value)) {
    throw new Error(`The service returned an invalid ${label} list.`);
  }
  return value;
}

export async function fetchLabTests() {
  const result = await requestApi('/laboratory/tests', { method: 'GET' });
  return requireList(result.tests, 'lab test');
}

export async function fetchLabPackages() {
  const result = await requestApi('/laboratory/packages', { method: 'GET' });
  return requireList(result.packages, 'lab package');
}

export async function fetchLaboratories() {
  const result = await requestApi('/laboratory/all', { method: 'GET' });
  return requireList(result.laboratories, 'laboratory');
}

export async function bookLabTest(data) {
  return requestApi('/laboratory/book-test', { data });
}

export async function fetchMedicines() {
  const result = await requestApi('/common/medicines', { method: 'GET' });
  return requireList(result.medicines, 'medicine').map((medicine) => ({
    ...medicine,
    image: resolveApiAsset(medicine.image),
  }));
}

export async function fetchHealthArticles(category) {
  const query = category && category !== 'All'
    ? `?category=${encodeURIComponent(category)}`
    : '';
  const result = await requestApi(`/healthtips/all${query}`, { method: 'GET' });
  const articles = result.data || result.tips;
  return requireList(articles, 'health article').map((article) => ({
    ...article,
    image: resolveApiAsset(article.image),
  }));
}

export async function fetchHealthArticle(slug) {
  const result = await requestApi(`/healthtips/slug/${encodeURIComponent(slug)}`, { method: 'GET' });
  if (!result.data) {
    throw new Error(result.message || 'The article service returned an invalid article.');
  }
  return { ...result.data, image: resolveApiAsset(result.data.image) };
}

export async function uploadMedicinePrescription(asset) {
  const extension = asset.uri.split('.').pop()?.split('?')[0] || 'jpg';
  const formData = new FormData();
  formData.append('prescription', {
    uri: asset.uri,
    name: asset.fileName || `prescription.${extension}`,
    type: asset.mimeType || `image/${extension === 'jpg' ? 'jpeg' : extension}`,
  });
  const result = await requestApi('/pharmacy/upload-prescription', { data: formData });
  if (!result.prescriptionUrl) {
    throw new Error(result.message || 'The prescription upload returned no file URL.');
  }
  return result.prescriptionUrl;
}

export async function createMedicineOrder(data) {
  return requestApi('/pharmacy/create-order', { data });
}

export async function fetchPatientActivity(user) {
  const userId = user?.id || user?._id;
  if (!userId) {
    throw new Error('Your account ID is missing. Sign in again to load patient activity.');
  }

  const labQuery = user.email ? `?email=${encodeURIComponent(user.email)}` : '';
  const orderQuery = new URLSearchParams({ userId });
  if (user.email) orderQuery.set('email', user.email);
  if (user.phone) orderQuery.set('phone', user.phone);
  const [appointmentResult, labResult, orderResult, paymentResult] = await Promise.all([
    requestApi(`/user/userBookingList/${userId}`, { method: 'GET' }),
    requestApi(`/laboratory/user-bookings/${userId}${labQuery}`, { method: 'GET' }),
    requestApi(`/pharmacy/user-orders?${orderQuery.toString()}`, { method: 'GET' }),
    requestApi(`/payment/history/${userId}`, { method: 'GET' }),
  ]);

  const appointmentGroups = appointmentResult.bookings || {};
  const appointments = [
    ...(appointmentGroups.today || []),
    ...(appointmentGroups.upcoming || []),
    ...(appointmentGroups.past || []),
  ];

  return {
    appointments,
    labBookings: requireList(labResult.bookings, 'lab booking'),
    medicineOrders: requireList(orderResult.orders, 'medicine order'),
    payments: requireList(paymentResult.payments, 'payment'),
  };
}

export function cancelMedicineOrder(id, reason = 'Cancelled by customer') {
  return requestApi(`/pharmacy/cancel-order/${id}`, {
    method: 'PUT',
    data: { reason },
  });
}

export async function fetchMedicineCart(userId) {
  if (!userId) return [];
  const result = await requestApi(`/pharmacy/cart/${encodeURIComponent(userId)}`, { method: 'GET' });
  return Array.isArray(result.items) ? result.items : [];
}

export async function saveMedicineCartToDb(userId, items) {
  if (!userId) return [];
  const result = await requestApi(`/pharmacy/cart/${encodeURIComponent(userId)}`, {
    method: 'PUT',
    data: { items },
  });
  return Array.isArray(result.items) ? result.items : items;
}

export async function clearMedicineCartInDb(userId) {
  if (!userId) return;
  await requestApi(`/pharmacy/cart/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
  });
}

