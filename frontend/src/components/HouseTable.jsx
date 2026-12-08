import { Calendar, CreditCard, Home, Pencil, Trash2 } from 'lucide-react';
import { resolveAssetUrl } from '../api/client.js';
import {
  formatCurrency,
  formatDisplayDate,
  formatOrdinalDay,
  STATUS_META,
} from '../utils/formatters.js';

export default function HouseTable({
  houses,
  pastSixMonthsMeta,
  currentMonthMeta,
  onEdit,
  onDelete,
  onOpenPayments,
}) {
  return (
    <div className="table-card">
      <div className="table-scroll">
        <table className="houses-table">
          <thead>
            <tr>
              <th>House</th>
              <th>Resident</th>
              <th>Rent</th>
              <th>Date of Collection</th>
              <th>Past 6 Months</th>
              <th>{currentMonthMeta?.shortLabel || 'Current'}</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {houses.map((house) => {
              const cur = house.current_month_payment;
              const curMeta = STATUS_META[cur?.status] || STATUS_META.pending;
              const photoSrc = resolveAssetUrl(house.photo_url);

              return (
                <tr key={house.id}>
                  <td>
                    <div className="table-house-cell">
                      {photoSrc ? (
                        <img
                          src={photoSrc}
                          alt={`House ${house.house_no}`}
                          className="table-thumb"
                        />
                      ) : (
                        <div className="table-thumb table-thumb-placeholder">
                          <Home size={16} />
                        </div>
                      )}
                      <div>
                        <div className="table-house-no">{house.house_no}</div>
                      </div>
                    </div>
                  </td>

                  <td>
                    <div className="table-tenant-name">{house.tenant_name}</div>
                    {house.tenant_phone && (
                      <div className="table-subtext">{house.tenant_phone}</div>
                    )}
                  </td>

                  <td className="table-rent">{formatCurrency(house.monthly_rent)}</td>

                  <td>
                    <div className="table-collection-date">
                      <Calendar size={13} className="muted-icon" />
                      <span>
                        {cur?.collection_date
                          ? formatDisplayDate(cur.collection_date)
                          : `Due ${formatOrdinalDay(house.collection_day)}`}
                      </span>
                    </div>
                    <div className="table-subtext">
                      Schedule: {formatOrdinalDay(house.collection_day)} monthly
                    </div>
                  </td>

                  <td>
                    <div className="table-six-months">
                      {house.past_six_months.map((m, idx) => {
                        const meta = STATUS_META[m.status] || STATUS_META.pending;
                        const label = pastSixMonthsMeta?.[idx]?.shortLabel || m.short_label;
                        return (
                          <button
                            key={m.month_key}
                            type="button"
                            className={`mini-month-pill ${meta.className}`}
                            title={`${m.label}: ${meta.label}`}
                            onClick={() => onOpenPayments(house, m.month_key)}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </td>

                  <td>
                    <button
                      type="button"
                      className={`status-pill ${curMeta.className}`}
                      onClick={() => onOpenPayments(house, cur.month_key)}
                    >
                      {curMeta.label}
                    </button>
                  </td>

                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        title="Manage Payments"
                        onClick={() => onOpenPayments(house)}
                      >
                        <CreditCard size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        title="Edit House"
                        onClick={() => onEdit(house)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        title="Delete House"
                        onClick={() => onDelete(house)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
