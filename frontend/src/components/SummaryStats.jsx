import { Building2, CheckCircle2, AlertCircle, CalendarClock } from 'lucide-react';
import { formatCurrency } from '../utils/formatters.js';

export default function SummaryStats({ summary, currentMonthLabel }) {
  const safeSummary = summary || {
    totalHouses: 0,
    paidThisMonth: 0,
    pendingThisMonth: 0,
    overdueThisMonth: 0,
    partialThisMonth: 0,
    housesWithPastOverdue: 0,
    totalExpectedRent: 0,
    totalCollectedRent: 0,
  };

  const attentionCount = safeSummary.pendingThisMonth + safeSummary.overdueThisMonth + safeSummary.partialThisMonth;
  const collectionRate =
    safeSummary.totalExpectedRent > 0
      ? Math.round((safeSummary.totalCollectedRent / safeSummary.totalExpectedRent) * 100)
      : 0;

  return (
    <section className="stats-grid" aria-label="Rent summary metrics">
      <article className="stat-card">
        <div className="stat-icon stat-icon-blue">
          <Building2 size={20} />
        </div>
        <div className="stat-body">
          <span className="stat-label">Total Houses</span>
          <strong className="stat-value">{safeSummary.totalHouses}</strong>
          <span className="stat-sub">Expected {formatCurrency(safeSummary.totalExpectedRent)}/mo</span>
        </div>
      </article>

      <article className="stat-card">
        <div className="stat-icon stat-icon-green">
          <CheckCircle2 size={20} />
        </div>
        <div className="stat-body">
          <span className="stat-label">Collected ({currentMonthLabel || 'This Month'})</span>
          <strong className="stat-value">{formatCurrency(safeSummary.totalCollectedRent)}</strong>
          <span className="stat-sub">
            {safeSummary.paidThisMonth} of {safeSummary.totalHouses} paid ({collectionRate}%)
          </span>
        </div>
      </article>

      <article className="stat-card">
        <div className="stat-icon stat-icon-amber">
          <CalendarClock size={20} />
        </div>
        <div className="stat-body">
          <span className="stat-label">Awaiting This Month</span>
          <strong className="stat-value">{attentionCount}</strong>
          <span className="stat-sub">
            {safeSummary.overdueThisMonth} overdue · {safeSummary.pendingThisMonth} pending
          </span>
        </div>
      </article>

      <article className="stat-card">
        <div className="stat-icon stat-icon-red">
          <AlertCircle size={20} />
        </div>
        <div className="stat-body">
          <span className="stat-label">Past 6M Overdue</span>
          <strong className="stat-value">{safeSummary.housesWithPastOverdue}</strong>
          <span className="stat-sub">Houses with overdue history</span>
        </div>
      </article>
    </section>
  );
}
