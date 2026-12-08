import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  createHouse,
  deleteHouse,
  fetchHealth,
  fetchHouses,
  updateHouse,
  upsertPayment,
} from './api/client.js';
import SummaryStats from './components/SummaryStats.jsx';
import HouseCard from './components/HouseCard.jsx';
import HouseTable from './components/HouseTable.jsx';
import HouseFormModal from './components/HouseFormModal.jsx';
import PaymentHistoryModal from './components/PaymentHistoryModal.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';

const FILTER_OPTIONS = [
  { key: 'all', label: 'All Houses' },
  { key: 'paid', label: 'Paid' },
  { key: 'pending', label: 'Pending' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'partial', label: 'Partial' },
  { key: 'past_overdue', label: 'Past 6M Overdue' },
];

export default function App() {
  const [houses, setHouses] = useState([]);
  const [meta, setMeta] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dbOnline, setDbOnline] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState('cards');

  const [formOpen, setFormOpen] = useState(false);
  const [editingHouse, setEditingHouse] = useState(null);

  const [paymentModalState, setPaymentModalState] = useState({
    open: false,
    houseId: null,
    initialMonthKey: '',
  });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadHouses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [data, health] = await Promise.all([
        fetchHouses({ search, status: statusFilter }),
        fetchHealth().catch(() => ({ database: 'disconnected' })),
      ]);
      setHouses(data.houses || []);
      setMeta(data.meta || null);
      setSummary(data.summary || null);
      setDbOnline(health?.database === 'connected');
    } catch (err) {
      setError(err.message || 'Failed to load houses');
      setDbOnline(false);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadHouses();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadHouses]);

  const activePaymentHouse = useMemo(
    () => houses.find((h) => h.id === paymentModalState.houseId) || null,
    [houses, paymentModalState.houseId]
  );

  const handleSaveHouse = async (formData, houseId) => {
    if (houseId) {
      await updateHouse(houseId, formData);
    } else {
      await createHouse(formData);
    }
    await loadHouses();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteHouse(deleteTarget.id);
      setDeleteTarget(null);
      await loadHouses();
    } catch (err) {
      setError(err.message || 'Failed to delete house');
    } finally {
      setDeleting(false);
    }
  };

  const handleSavePayment = async (houseId, paymentData) => {
    await upsertPayment(houseId, paymentData);
    await loadHouses();
  };

  const handleQuickMarkPaid = async (house, monthKey) => {
    try {
      await upsertPayment(house.id, {
        billing_month: monthKey,
        status: 'paid',
        amount_due: house.monthly_rent,
        amount_paid: house.monthly_rent,
        collection_date: new Date().toISOString().slice(0, 10),
        payment_method: 'Bank Transfer',
        notes: '',
      });
      await loadHouses();
    } catch (err) {
      setError(err.message || 'Failed to record payment');
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-logo">
              <Building2 size={22} />
            </div>
            <div>
              <h1>RentFlow</h1>
              <p>House Rent & 6-Month Collection Tracker</p>
            </div>
          </div>

          <div className="topbar-actions">
            <span className={`db-pill ${dbOnline ? 'db-online' : 'db-offline'}`}>
              <span className="db-dot" />
              PostgreSQL {dbOnline ? 'Connected' : 'Offline'}
            </span>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingHouse(null);
                setFormOpen(true);
              }}
            >
              <Plus size={16} />
              Add House
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <SummaryStats
          summary={summary}
          currentMonthLabel={meta?.currentMonth?.label}
        />

        <section className="toolbar" aria-label="Search and filter properties">
          <div className="search-box">
            <Search size={16} className="search-icon" />
            <input
              type="search"
              placeholder="Search by House No, resident name, or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="toolbar-right">
            <div className="filter-pills" role="tablist" aria-label="Payment status filter">
              {FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === opt.key}
                  className={`filter-pill ${statusFilter === opt.key ? 'is-active' : ''}`}
                  onClick={() => setStatusFilter(opt.key)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="view-toggle" aria-label="View mode">
              <button
                type="button"
                className={`view-btn ${viewMode === 'cards' ? 'is-active' : ''}`}
                title="Card View"
                onClick={() => setViewMode('cards')}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                className={`view-btn ${viewMode === 'table' ? 'is-active' : ''}`}
                title="Table View"
                onClick={() => setViewMode('table')}
              >
                <List size={16} />
              </button>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={loadHouses}
              title="Refresh data"
            >
              <RefreshCw size={14} className={loading ? 'spin' : ''} />
            </button>
          </div>
        </section>

        {error && (
          <div className="alert-error banner-alert">
            <span>{error}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadHouses}>
              Retry
            </button>
          </div>
        )}

        {loading && houses.length === 0 ? (
          <div className="empty-state">
            <RefreshCw size={28} className="spin muted-icon" />
            <h3>Loading houses...</h3>
            <p>Connecting to PostgreSQL database.</p>
          </div>
        ) : houses.length === 0 ? (
          <div className="empty-state">
            <Building2 size={34} className="muted-icon" />
            <h3>No houses match your view</h3>
            <p>
              {search || statusFilter !== 'all'
                ? 'Try clearing your search or status filter.'
                : 'Add your first rental house to start tracking rent and 6-month payment history.'}
            </p>
            {!search && statusFilter === 'all' && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setEditingHouse(null);
                  setFormOpen(true);
                }}
              >
                <Plus size={16} />
                Add First House
              </button>
            )}
          </div>
        ) : viewMode === 'cards' ? (
          <section className="houses-grid" aria-label="Houses list">
            {houses.map((house) => (
              <HouseCard
                key={house.id}
                house={house}
                onEdit={(h) => {
                  setEditingHouse(h);
                  setFormOpen(true);
                }}
                onDelete={(h) => setDeleteTarget(h)}
                onOpenPayments={(h, monthKey = '') =>
                  setPaymentModalState({
                    open: true,
                    houseId: h.id,
                    initialMonthKey: monthKey,
                  })
                }
                onQuickMarkPaid={handleQuickMarkPaid}
              />
            ))}
          </section>
        ) : (
          <HouseTable
            houses={houses}
            pastSixMonthsMeta={meta?.pastSixMonths}
            currentMonthMeta={meta?.currentMonth}
            onEdit={(h) => {
              setEditingHouse(h);
              setFormOpen(true);
            }}
            onDelete={(h) => setDeleteTarget(h)}
            onOpenPayments={(h, monthKey = '') =>
              setPaymentModalState({
                open: true,
                houseId: h.id,
                initialMonthKey: monthKey,
              })
            }
          />
        )}
      </main>

      <HouseFormModal
        open={formOpen}
        house={editingHouse}
        onClose={() => setFormOpen(false)}
        onSave={handleSaveHouse}
      />

      <PaymentHistoryModal
        open={paymentModalState.open}
        house={activePaymentHouse}
        initialMonthKey={paymentModalState.initialMonthKey}
        onClose={() => setPaymentModalState({ open: false, houseId: null, initialMonthKey: '' })}
        onSavePayment={handleSavePayment}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete House ${deleteTarget?.house_no || ''}?`}
        message={`This will permanently remove ${deleteTarget?.house_no} (${deleteTarget?.tenant_name}) and all its rent payment records.`}
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
