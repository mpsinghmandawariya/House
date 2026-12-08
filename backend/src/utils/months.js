const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatMonthKey(year, monthIndex) {
  const m = String(monthIndex + 1).padStart(2, '0');
  return `${year}-${m}`;
}

export function normalizeMonthInput(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 1970 || year > 2100 || month < 1 || month > 12) {
    return null;
  }

  return `${year}-${String(month).padStart(2, '0')}-01`;
}

export function getMonthInfoFromDate(date) {
  const year = date.getUTCFullYear();
  const monthIndex = date.getUTCMonth();
  const monthKey = formatMonthKey(year, monthIndex);
  return {
    monthKey,
    billingMonth: `${monthKey}-01`,
    shortLabel: SHORT_MONTHS[monthIndex],
    label: `${SHORT_MONTHS[monthIndex]} ${year}`,
    year,
    month: monthIndex + 1,
  };
}

export function getSevenMonthWindow(referenceDate = new Date()) {
  const refYear = referenceDate.getUTCFullYear();
  const refMonth = referenceDate.getUTCMonth();

  const pastSixMonths = [];
  for (let offset = 6; offset >= 1; offset -= 1) {
    const d = new Date(Date.UTC(refYear, refMonth - offset, 1));
    pastSixMonths.push(getMonthInfoFromDate(d));
  }

  const currentMonth = getMonthInfoFromDate(new Date(Date.UTC(refYear, refMonth, 1)));

  return {
    pastSixMonths,
    currentMonth,
    allMonths: [...pastSixMonths, currentMonth],
  };
}

export function getScheduledCollectionDate(billingMonth, collectionDay) {
  const match = /^(\d{4})-(\d{2})/.exec(String(billingMonth));
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const day = Math.min(Math.max(1, Number(collectionDay) || 1), daysInMonth);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function toIsoDateOnly(value) {
  if (!value) return null;
  if (typeof value === 'string') {
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(value);
    if (match) return match[1];
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return null;
}
