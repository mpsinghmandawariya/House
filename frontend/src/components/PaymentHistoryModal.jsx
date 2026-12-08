import { useEffect, useMemo, useState } from 'react';
import { Calendar, Check, Home, X } from 'lucide-react';
import { resolveAssetUrl } from '../api/client.js';
import {
  formatCurrency,
  formatDisplayDate,
  formatOrdinalDay,
  STATUS_META,
} from '../utils/formatters.js';

export default function PaymentHistoryModal({
  open,
  house,
  initialMonthKey,
  onClose,
  onSavePayment,
}) {
  const allMonths = useMemo(() => {
    if (!house) return [];
    // Show current month first, then past 6 months newest-to-oldest
    return [house.current_month_payment, ...[...house.past_six_months].reverse()];
  }, [house]);

  const [selectedMonthKey, setSelectedMonthKey] = useState('');
  const [status, setStatus] = useState('paid');
  const [amountPaid, setAmountPaid] = useState('');
  const [collectionDate, setCollectionDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!open || !house) return;
    const defaultKey = initialMonthKey || house.current_month_payment?.month_key || '';
    setSelectedMonthKey(defaultKey);
    setError('');
    setFeedback('');
  }, [open, house, initialMonthKey]);

  const selectedEntry = useMemo(
    () => allMonths.find((m) => m.month_key === selectedMonthKey) || allMonths[0],
    [allMonths, selectedMonthKey]
  );

  useEffect(() => {
    if (!selectedEntry) return;
    setStatus(selectedEntry.status || 'pending');
    setAmountPaid(String(selectedEntry.amount_paid ?? 0));
    setCollectionDate(
      selectedEntry.collection_date ||
        (selectedEntry.status === 'paid' ? new Date().toISOString().slice(0, 10) : '')
    );
    setPaymentMethod(selectedEntry.payment_method || '');
    setNotes(selectedEntry.notes || '');
  }, [selectedEntry]);

  if (!open || !house) return null;

  const photoSrc = resolveAssetUrl(house.photo_url);

  const handleStatusChange = (nextStatus) => {
    setStatus(nextStatus);
    if (nextStatus === 'paid') {
      setAmountPaid(String(house.monthly_rent));
      if (!collectionDate) {
        setCollectionDate(new Date().toISOString().slice(0, 10));
      }
    } else if (nextStatus === 'pending' || nextStatus === 'overdue') {
      setAmountPaid('0');
      setCollectionDate('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEntry) return;
    setError('');
    setFeedback('');
    setSaving(true);
    try {
      await onSavePayment(house.id, {
        billing_month: selectedEntry.month_key,
        status,
        amount_due: house.monthly_rent,
        amount_paid: Number(amountPaid || 0),
        collection_date: collectionDate || null,
        payment_method: paymentMethod,
        notes,
      });
      setFeedback(`Saved ${selectedEntry.label} payment record.`);
    } catch (err) {
      setError(err.message || 'Could not update payment');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickMarkPaid = async (entry) => {
    setError('');
    setFeedback('');
    setSaving(true);
    try {
      const today = new Date().toISOString().slice(0, 10);
      await onSavePayment(house.id, {
        billing_month: entry.month_key,
        status: 'paid',
        amount_due: house.monthly_rent,
        amount_paid: house.monthly_rent,
        collection_date: entry.collection_date || today,
        payment_method: entry.payment_method || 'Bank Transfer',
        notes: entry.notes || '',
      });
      setSelectedMonthKey(entry.month_key);
      setFeedback(`Marked ${entry.label} as Paid.`);
    } catch (err) {
      setError(err.message || 'Could not update payment');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card modal-card-lg">
        <div className="modal-header">
          <div className="ledger-house-header">
            {photoSrc ? (
              <img src={photoSrc} alt={house.house_no} className="ledger-thumb" />
            ) : (
              <div className="ledger-thumb ledger-thumb-placeholder">
                <Home size={20} />
              </div>
            )}
            <div>
              <h2>
                {house.house_no} · {house.tenant_name}
              </h2>
              <p className="modal-subtitle">
                Rent: {formatCurrency(house.monthly_rent)}/mo · Scheduled:{' '}
                {formatOrdinalDay(house.collection_day)} of every month
              </p>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="ledger-layout">
          <div className="ledger-months-list">
            <div className="ledger-section-title">Current & Past 6 Months</div>
            {allMonths.map((entry, idx) => {
              const meta = STATUS_META[entry.status] || STATUS_META.pending;
              const isSelected = entry.month_key === selectedEntry?.month_key;
              return (
                <div
                  key={entry.month_key}
                  className={`ledger-month-item ${isSelected ? 'is-selected' : ''}`}
                >
                  <button
                    type="button"
                    className="ledger-month-select"
                    onClick={() => {
                      setSelectedMonthKey(entry.month_key);
                      setFeedback('');
                      setError('');
                    }}
                  >
                    <div>
                      <div className="ledger-month-name">
                        {entry.label}
                        {idx === 0 && <span className="current-tag">Current</span>}
                      </div>
                      <div className="ledger-month-date">
                        <Calendar size={12} />
                        {entry.collection_date
                          ? `Collected ${formatDisplayDate(entry.collection_date)}`
                          : `Due ${formatDisplayDate(entry.scheduled_collection_date)}`}
                      </div>
                    </div>
                    <span className={`status-pill ${meta.className}`}>{meta.label}</span>
                  </button>

                  {entry.status !== 'paid' && (
                    <button
                      type="button"
                      className="quick-paid-btn"
                      title={`Mark ${entry.label} paid`}
                      disabled={saving}
                      onClick={() => handleQuickMarkPaid(entry)}
                    >
                      <Check size={14} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="ledger-editor">
            <div className="ledger-section-title">
              Edit {selectedEntry?.label} Collection
            </div>

            {error && <div className="alert-error">{error}</div>}
            {feedback && <div className="alert-success">{feedback}</div>}

            <div className="form-grid-2">
              <label className="form-field">
                <span>Payment Status</span>
                <select value={status} onChange={(e) => handleStatusChange(e.target.value)}>
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="overdue">Overdue</option>
                  <option value="partial">Partial</option>
                </select>
              </label>

              <label className="form-field">
                <span>Amount Paid (₹)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                />
              </label>

              <label className="form-field">
                <span>Date of Collection</span>
                <input
                  type="date"
                  value={collectionDate}
                  onChange={(e) => setCollectionDate(e.target.value)}
                />
              </label>

              <label className="form-field">
                <span>Payment Method</span>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  <option value="">Select method...</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cash">Cash</option>
                  <option value="Check">Check</option>
                </select>
              </label>
            </div>

            <label className="form-field">
              <span>Payment Notes</span>
              <textarea
                rows={3}
                placeholder="Transaction ID, receipt reference, or partial balance note..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Close
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Payment Record'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
