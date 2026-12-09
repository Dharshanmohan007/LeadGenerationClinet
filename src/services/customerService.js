import apiClient, { toApiError } from './apiClient';

const ALLOWED_DRAFT_KEYS = [
  'name',
  'email',
  'city',
  'pincode',
  'productType',
  'purpose',
  'employment',
  'company',
  'workLocation',
  'experience',
  'income',
  'emi',
  'amount',
  'hasActiveCreditCards',
  'existingLoanTypes',
];

const SAFE_SERVICE_ERROR_MESSAGES = {
  OTP_PROVIDER_NOT_CONFIGURED:
    'SMS OTP service is not configured on the backend server yet. Real SMS verification requires configuring an approved SMS provider (or controlled local dev verification mode).',
  SMS_PROVIDER_ERROR:
    'Unable to send the verification OTP through the SMS gateway right now. Please try again shortly.',
  STORAGE_NOT_CONFIGURED:
    'Private document storage is not configured on the server yet (STORAGE_NOT_CONFIGURED). Secure uploads remain disabled until configured.',
};

function throwCustomerApiError(error, fallbackMessage) {
  const normalized = toApiError(error, fallbackMessage);
  const errorCode = normalized?.responseData?.errorCode;

  if (errorCode && SAFE_SERVICE_ERROR_MESSAGES[errorCode]) {
    normalized.message = SAFE_SERVICE_ERROR_MESSAGES[errorCode];
    normalized.errorCode = errorCode;
  } else if (errorCode) {
    normalized.errorCode = errorCode;
  }

  if (normalized?.responseData?.retryAfterSeconds !== undefined) {
    normalized.retryAfterSeconds = Number(
      normalized.responseData.retryAfterSeconds
    );
  }

  throw normalized;
}

function sanitizeDraftPayload(raw = {}) {
  const safe = {};
  for (const key of ALLOWED_DRAFT_KEYS) {
    if (raw[key] !== undefined && raw[key] !== null) {
      safe[key] = raw[key];
    }
  }
  return safe;
}

export async function sendCustomerOtp({ mobile, purpose = 'customer_login' }) {
  try {
    const res = await apiClient.post('/customer/auth/otp/send', { mobile, purpose });
    return res.data?.data;
  } catch (error) {
    throwCustomerApiError(error, 'Unable to dispatch OTP right now. Please try again.');
  }
}

export async function verifyCustomerOtp({
  mobile,
  otp,
  purpose = 'customer_login',
}) {
  try {
    const res = await apiClient.post('/customer/auth/otp/verify', {
      mobile,
      otp,
      purpose,
    });
    return res.data?.data?.customer || null;
  } catch (error) {
    throwCustomerApiError(error, 'OTP verification failed. Please check the code and retry.');
  }
}

export async function logoutCustomerSession() {
  try {
    await apiClient.post('/customer/auth/logout');
  } catch (error) {
    throwCustomerApiError(error, 'Unable to sign out right now.');
  }
}

export async function getCustomerSession() {
  try {
    const res = await apiClient.get('/customer/auth/me');
    return res.data?.data?.customer || null;
  } catch (error) {
    throwCustomerApiError(error, 'Customer verification session expired.');
  }
}

export async function getCustomerDraft() {
  try {
    const res = await apiClient.get('/customer/draft');
    return res.data?.data?.draft || null;
  } catch (error) {
    throwCustomerApiError(error, 'Unable to load saved application draft.');
  }
}

export async function saveCustomerDraft({ currentStep, draftData }) {
  try {
    const res = await apiClient.put('/customer/draft', {
      currentStep,
      draftData: sanitizeDraftPayload(draftData),
    });
    return res.data?.data?.draft || null;
  } catch (error) {
    throwCustomerApiError(error, 'Unable to save draft progress.');
  }
}

export async function submitVerifiedCustomerApplication(payload) {
  try {
    const res = await apiClient.post('/customer/enquiries', payload);
    const data = res.data?.data;
    if (!data?.referenceId) {
      throw new Error(
        'Your request reached the server, but no official enquiry reference ID was returned.'
      );
    }
    return {
      ...data,
      message:
        res.data?.message ||
        'Thank you. Your personal loan enquiry has been received by MUKTIVA.',
    };
  } catch (error) {
    throwCustomerApiError(
      error,
      'Unable to submit your application right now. Please try again shortly.'
    );
  }
}

export async function listCustomerApplications() {
  try {
    const res = await apiClient.get('/customer/applications');
    return res.data?.data?.applications || [];
  } catch (error) {
    throwCustomerApiError(error, 'Unable to load your applications.');
  }
}

export async function getCustomerApplicationDetail(enquiryIdOrRef) {
  try {
    const res = await apiClient.get(
      `/customer/applications/${encodeURIComponent(enquiryIdOrRef)}`
    );
    return res.data?.data;
  } catch (error) {
    throwCustomerApiError(error, 'Unable to load application details.');
  }
}

export async function computeFileSha256Hex(file) {
  const buffer = await file.arrayBuffer();
  const digest = await window.crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function readFileMagicBytesHex(file, byteCount = 8) {
  const slice = file.slice(0, byteCount);
  const buffer = await slice.arrayBuffer();
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function initCustomerDocumentUpload(enquiryIdOrRef, payload) {
  try {
    const res = await apiClient.post(
      `/customer/applications/${encodeURIComponent(enquiryIdOrRef)}/documents/upload-init`,
      payload
    );
    return res.data?.data;
  } catch (error) {
    throwCustomerApiError(error, 'Unable to initiate secure document upload.');
  }
}

export async function uploadFileToSignedUrl({
  uploadUrl,
  method = 'PUT',
  file,
  requiredHeaders = {},
}) {
  const headers = {
    ...requiredHeaders,
    'Content-Type': file.type || requiredHeaders['Content-Type'] || 'application/octet-stream',
  };
  const response = await fetch(uploadUrl, {
    method,
    headers,
    body: file,
    credentials: 'omit',
  });
  if (!response.ok) {
    throw new Error(
      `Direct storage upload failed (${response.status}). Ensure private bucket CORS permits PUT requests cleanly.`
    );
  }
}

export async function completeCustomerDocumentUpload(enquiryIdOrRef, docId) {
  try {
    const res = await apiClient.post(
      `/customer/applications/${encodeURIComponent(enquiryIdOrRef)}/documents/${encodeURIComponent(docId)}/complete`
    );
    return res.data?.data;
  } catch (error) {
    throwCustomerApiError(error, 'Unable to finalize uploaded document.');
  }
}

export async function getCustomerDocumentDownloadUrl(enquiryIdOrRef, docId) {
  try {
    const res = await apiClient.get(
      `/customer/applications/${encodeURIComponent(enquiryIdOrRef)}/documents/${encodeURIComponent(docId)}/download-url`
    );
    return res.data?.data;
  } catch (error) {
    throwCustomerApiError(error, 'Unable to prepare secure document link.');
  }
}

export async function listCustomerNotifications() {
  try {
    const res = await apiClient.get('/customer/notifications');
    return res.data?.data;
  } catch (error) {
    throwCustomerApiError(error, 'Unable to load notifications.');
  }
}

export async function markCustomerNotificationRead(notificationId) {
  try {
    const res = await apiClient.patch(
      `/customer/notifications/${encodeURIComponent(notificationId)}/read`
    );
    return res.data?.data;
  } catch (error) {
    throwCustomerApiError(error, 'Unable to mark notification as read.');
  }
}
