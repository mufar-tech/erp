export const formatCurrency = (amount, currency = '₹') => {
  if (amount === null || amount === undefined) return `${currency}0.00`;
  return `${currency}${Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const formatDate = (date, format = 'DD/MM/YYYY') => {
  if (!date) return '';
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return format.replace('DD', day).replace('MM', month).replace('YYYY', String(year));
};

export const getStatusColor = (status) => {
  const colors = {
    paid: 'badge-success',
    unpaid: 'badge-danger',
    partial: 'badge-warning',
    completed: 'badge-success',
    pending: 'badge-warning',
    cancelled: 'badge-danger',
    confirmed: 'badge-info',
    draft: 'badge-warning',
    active: 'badge-success',
    inactive: 'badge-danger',
    new: 'badge-info',
    contacted: 'badge-warning',
    qualified: 'badge-info',
    proposal: 'badge-warning',
    negotiation: 'badge-warning',
    won: 'badge-success',
    lost: 'badge-danger',
  };
  return colors[status] || 'badge-info';
};

export const getInitials = (name) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

export const truncate = (str, len = 30) => {
  if (!str) return '';
  return str.length > len ? str.slice(0, len) + '...' : str;
};

export const downloadBlob = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
};

export const parseFormNumbers = (data, numericFields) => {
  const parsed = { ...data };
  for (const field of numericFields) {
    if (parsed[field] === '' || parsed[field] === null || parsed[field] === undefined) {
      if (field === 'creditLimit' || field === 'openingBalance') {
        parsed[field] = 0;
      } else {
        delete parsed[field];
      }
    } else {
      parsed[field] = Number(parsed[field]);
    }
  }
  return parsed;
};

export const getApiErrorMessage = (error) => {
  const errData = error.response?.data;
  if (!errData) return 'Network error. Please check your connection.';
  let msg = errData.message || 'Something went wrong';
  if (errData.errors && errData.errors.length > 0) {
    const details = errData.errors.map(e => `  • ${e.field}: ${e.message}`).join('\n');
    msg += `\n${details}`;
  }
  return msg;
};
