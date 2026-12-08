export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatOrdinalDay(day) {
  const n = Number(day);
  if (!n) return '—';
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function formatDisplayDate(isoDate) {
  if (!isoDate) return 'Not collected';
  const parts = String(isoDate).slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  const date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export const STATUS_META = {
  paid: {
    label: 'Paid',
    short: 'Paid',
    className: 'status-paid',
  },
  pending: {
    label: 'Pending',
    short: 'Due',
    className: 'status-pending',
  },
  overdue: {
    label: 'Overdue',
    short: 'Late',
    className: 'status-overdue',
  },
  partial: {
    label: 'Partial',
    short: 'Part',
    className: 'status-partial',
  },
};
