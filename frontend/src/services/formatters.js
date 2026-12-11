export const formatEventDate = (dateStr, options = {}) => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
    ...options,
  });
};

export const formatLongDate = (dateStr) => {
  return formatEventDate(dateStr, {
    weekday: 'long',
    month: 'long',
  });
};

export const formatTimestamp = (dateStr) => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatPrice = (price) => {
  if (Number(price) === 0) return 'Free';
  return `$${Number(price || 0).toFixed(2)}`;
};
