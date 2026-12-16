export const formatCurrency = (value) =>
  Number(value || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatDate = (dateString) =>
  new Date(`${dateString}T00:00:00`).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });

// Today in the viewer's time zone (toISOString() is UTC, which is "yesterday" before 8 AM in Manila).
export const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split('T')[0];
};

export const peso = (value) => `${value < 0 ? '-' : ''}₱${formatCurrency(Math.abs(value))}`;
