import { useState } from 'react';
import {
  Calendar,
  CreditCard,
  Home,
  Pencil,
  Phone,
  Trash2,
  User,
} from 'lucide-react';
import { resolveAssetUrl } from '../api/client.js';
import {
  formatCurrency,
  formatDisplayDate,
  formatOrdinalDay,
  STATUS_META,
} from '../utils/formatters.js';

export default function HouseCard({
  house,
  onEdit,
  onDelete,
  onOpenPayments,
  onQuickMarkPaid,
}) {
  const [imgError, setImgError] = useState(false);
  const photoSrc = !imgError ? resolveAssetUrl(house.photo_url) : '';
  const cur = house.current_month_payment;
  const curMeta = STATUS_META[cur?.status] || STATUS_META.pending;

  return (
    <article className="house-card">
      <div className="house-photo-wrap">
        {photoSrc ? (
          <img
            src={photoSrc}
            alt={`House ${house.house_no}`}
            className="house-photo"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="house-photo-placeholder">
            <Home size={36} strokeWidth={1.5} />
            <span>No Photo</span>
          </div>
        )}

        <span className="house-no-badge">{house.house_no}</span>
        <span className={`status-pill overlay-status ${curMeta.className}`}>
          {cur?.short_label}: {curMeta.label}
        </span>
      </div>

      <div className="house-card-body">
        <div className="house-header-row">
          <div>
            <div className="tenant-row">
              <User size={15} className="muted-icon" />
              <h3 className="tenant-name">{house.tenant_name}</h3>
            </div>
            {house.tenant_phone && (
              <div className="tenant-phone">
                <Phone size={13} className="muted-icon" />
                <span>{house.tenant_phone}</span>
              </div>
            )}
          </div>
          <div className="rent-amount-block">
            <span className="rent-amount">{formatCurrency(house.monthly_rent)}</span>
            <span className="rent-period">per month</span>
          </div>
        </div>

        <div className="collection-info-box">
          <div className="collection-info-item">
            <Calendar size={14} className="muted-icon" />
            <div>
              <span className="info-label">Collection Date</span>
              <span className="info-value">
                {cur?.collection_date
                  ? `Collected ${formatDisplayDate(cur.collection_date)}`
                  : `Due ${formatOrdinalDay(house.collection_day)} monthly`}
              </span>
            </div>
          </div>
          {house.last_collection_date && !cur?.collection_date && (
            <div className="last-collected-note">
              Last collected: {formatDisplayDate(house.last_collection_date)}
            </div>
          )}
        </div>

        <div className="six-month-section">
          <div className="six-month-header">
            <span>Past 6 Months Status</span>
            <button
              type="button"
              className="text-link-btn"
              onClick={() => onOpenPayments(house)}
            >
              View / Edit Ledger
            </button>
          </div>
          <div className="six-month-grid">
            {house.past_six_months.map((month) => {
              const meta = STATUS_META[month.status] || STATUS_META.pending;
              return (
                <button
                  key={month.month_key}
                  type="button"
                  className={`month-chip ${meta.className}`}
                  title={`${month.label}: ${meta.label}${
                    month.collection_date ? ` (Collected ${formatDisplayDate(month.collection_date)})` : ''
                  }`}
                  onClick={() => onOpenPayments(house, month.month_key)}
                >
                  <span className="month-chip-label">{month.short_label}</span>
                  <span className="month-chip-status">{meta.short}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="house-card-footer">
        {cur?.status !== 'paid' ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onQuickMarkPaid(house, cur.month_key)}
          >
            <CreditCard size={14} />
            Mark {cur?.short_label} Paid
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onOpenPayments(house)}
          >
            <CreditCard size={14} />
            Payment History
          </button>
        )}

        <div className="card-icon-actions">
          <button
            type="button"
            className="icon-btn"
            aria-label={`Edit ${house.house_no}`}
            title="Edit House"
            onClick={() => onEdit(house)}
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-danger"
            aria-label={`Delete ${house.house_no}`}
            title="Delete House"
            onClick={() => onDelete(house)}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}
