import { requestApi, resolveApiAsset } from './apiClient';

function mapDoctor(doctor) {
  const experience = Number(doctor.experience);
  const consultationFee = Number(doctor.consultationFee);
  const rating = Number(doctor.rating);
  const reviewCount = Number(doctor.reviewCount);
  const location = doctor.city || doctor.address?.city || '';

  return {
    ...doctor,
    id: doctor._id || doctor.id,
    degree: [doctor.degree, doctor.qualification, doctor.education]
      .find((value) => typeof value === 'string' && value.trim())?.trim() || '',
    experience: doctor.experience !== undefined
      && doctor.experience !== null
      && String(doctor.experience).trim() !== ''
      && Number.isFinite(experience)
      ? `${experience}+ years`
      : '',
    fee: Number.isFinite(consultationFee) ? consultationFee : 0,
    rating: Number.isFinite(rating) ? rating : 0,
    reviews: Number.isFinite(reviewCount) ? reviewCount : 0,
    location,
    hospital: doctor.clinic || '',
    image: resolveApiAsset(doctor.profileImage),
    portfolioImages: Array.isArray(doctor.portfolioImages)
      ? doctor.portfolioImages.map(resolveApiAsset)
      : [],
  };
}

export async function fetchPublicDoctors() {
  const result = await requestApi('/doctor/public', { method: 'GET' });
  if (!Array.isArray(result.doctors)) {
    throw new Error('The doctor service returned an invalid doctor list.');
  }

  return result.doctors.map(mapDoctor);
}

export async function fetchDoctorDetails(doctorId) {
  if (!doctorId) {
    throw new Error('A doctor ID is required to load this profile.');
  }

  const result = await requestApi(`/doctor/getDoctorById/${doctorId}`, { method: 'GET' });
  if (!result.doctor) {
    throw new Error(result.message || 'The doctor service returned an invalid profile.');
  }

  return mapDoctor(result.doctor);
}

export function updateDoctorQualification(doctorId, degree, token) {
  if (!doctorId) {
    throw new Error('Your doctor account ID is missing. Sign in again and retry.');
  }
  return requestApi(`/doctor/updateProfile/${doctorId}`, {
    method: 'PUT',
    data: { degree },
    token,
  });
}
