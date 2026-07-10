export const validatePhone = (value) => {
  if (!value) return '';
  const cleaned = value.replace(/\D/g, '');
  if (cleaned.length > 0 && cleaned.length < 10) return 'Phone must be exactly 10 digits';
  if (cleaned.length > 10) return 'Phone cannot exceed 10 digits';
  return '';
};

export const validateEmail = (value) => {
  if (!value) return '';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(value)) return 'Enter a valid email address';
  return '';
};

export const validateRequired = (value, fieldName = 'This field') => {
  if (!value || (typeof value === 'string' && !value.trim())) return `${fieldName} is required`;
  return '';
};

export const validateGST = (value) => {
  if (!value) return '';
  const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  if (!gstRegex.test(value)) return 'Enter a valid 15-digit GSTIN';
  return '';
};

export const formatPhone = (value) => {
  return value.replace(/\D/g, '').slice(0, 10);
};

export const validateField = (name, value) => {
  switch (name) {
    case 'phone':
    case 'mobile':
    case 'whatsapp':
      return validatePhone(value);
    case 'email':
      return validateEmail(value);
    case 'gstin':
      return validateGST(value);
    default:
      return '';
  }
};
