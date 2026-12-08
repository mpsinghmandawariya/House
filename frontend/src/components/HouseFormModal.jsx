import { useEffect, useState } from 'react';
import { Home, Upload, X } from 'lucide-react';
import { resolveAssetUrl } from '../api/client.js';

export default function HouseFormModal({ open, house, onClose, onSave }) {
  const isEditing = Boolean(house);
  const [houseNo, setHouseNo] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [tenantPhone, setTenantPhone] = useState('');
  const [monthlyRent, setMonthlyRent] = useState('');
  const [collectionDay, setCollectionDay] = useState('5');
  const [notes, setNotes] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setSaving(false);
    setPhotoFile(null);
    setRemovePhoto(false);

    if (house) {
      setHouseNo(house.house_no || '');
      setTenantName(house.tenant_name || '');
      setTenantPhone(house.tenant_phone || '');
      setMonthlyRent(String(house.monthly_rent ?? ''));
      setCollectionDay(String(house.collection_day ?? 5));
      setNotes(house.notes || '');
      setPreviewUrl(house.photo_url ? resolveAssetUrl(house.photo_url) : '');
    } else {
      setHouseNo('');
      setTenantName('');
      setTenantPhone('');
      setMonthlyRent('');
      setCollectionDay('5');
      setNotes('');
      setPreviewUrl('');
    }
  }, [open, house]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  if (!open) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPhotoFile(file);
    setRemovePhoto(false);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleClearPhoto = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPhotoFile(null);
    setPreviewUrl('');
    setRemovePhoto(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!houseNo.trim() || !tenantName.trim()) {
      setError('House No and Resident Name are required.');
      return;
    }

    const formData = new FormData();
    formData.append('house_no', houseNo.trim());
    formData.append('tenant_name', tenantName.trim());
    formData.append('tenant_phone', tenantPhone.trim());
    formData.append('monthly_rent', monthlyRent === '' ? '0' : monthlyRent);
    formData.append('collection_day', collectionDay || '5');
    formData.append('notes', notes.trim());

    if (photoFile) {
      formData.append('photo', photoFile);
    } else if (removePhoto) {
      formData.append('remove_photo', 'true');
    }

    setSaving(true);
    try {
      await onSave(formData, house?.id);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save house');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2>{isEditing ? `Edit House ${house.house_no}` : 'Add New House'}</h2>
            <p className="modal-subtitle">
              Manage property details, resident info, photo, and rent collection schedule.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="alert-error">{error}</div>}

          <div className="photo-upload-row">
            <div className="photo-preview-box">
              {previewUrl ? (
                <img src={previewUrl} alt="House preview" className="photo-preview-img" />
              ) : (
                <div className="photo-preview-empty">
                  <Home size={28} />
                  <span>No photo</span>
                </div>
              )}
            </div>
            <div className="photo-upload-controls">
              <label className="btn btn-secondary btn-sm file-upload-btn">
                <Upload size={14} />
                <span>{previewUrl ? 'Change House Photo' : 'Upload House Photo'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  hidden
                />
              </label>
              {previewUrl && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleClearPhoto}
                >
                  Remove Photo
                </button>
              )}
              <span className="helper-text">JPG, PNG, WebP or GIF up to 5 MB.</span>
            </div>
          </div>

          <div className="form-grid-2">
            <label className="form-field">
              <span>House No *</span>
              <input
                type="text"
                placeholder="e.g. H-104"
                value={houseNo}
                onChange={(e) => setHouseNo(e.target.value)}
                required
                maxLength={50}
              />
            </label>

            <label className="form-field">
              <span>Resident Name *</span>
              <input
                type="text"
                placeholder="Person living in the house"
                value={tenantName}
                onChange={(e) => setTenantName(e.target.value)}
                required
                maxLength={120}
              />
            </label>

            <label className="form-field">
              <span>Phone Number</span>
              <input
                type="text"
                placeholder="e.g. +91 98765 43210"
                value={tenantPhone}
                onChange={(e) => setTenantPhone(e.target.value)}
                maxLength={30}
              />
            </label>

            <label className="form-field">
              <span>Monthly Rent (₹) *</span>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="18500"
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(e.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span>Collection Day of Month *</span>
              <input
                type="number"
                min="1"
                max="31"
                value={collectionDay}
                onChange={(e) => setCollectionDay(e.target.value)}
                required
              />
            </label>
          </div>

          <label className="form-field">
            <span>Notes</span>
            <textarea
              rows={2}
              placeholder="Optional lease details, unit type, or remarks..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add House'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
