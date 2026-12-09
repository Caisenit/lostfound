import { useEffect, useState } from 'react';
import './App.css';

const API = 'http://localhost/lostfound/lostfound-api/api.php';
const EMPTY = { item_name: '', description: '', location: '', status: 'Found' };
const same = (a, b) => String(a) === String(b);

export default function App() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function loadItems() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(API);
      if (!res.ok) throw new Error(`Server responded ${res.status}`);
      setItems(await res.json());
    } catch (e) {
      setError(`Couldn't load items. Check that Apache and MySQL are running. (${e.message})`);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { loadItems(); }, []);

  function update(field, value) {
    setForm({ ...form, [field]: value });
  }

  async function handleSave() {
    setSaving(true);
    setError('');
    try {
      const res = await fetch(editingId ? `${API}?id=${editingId}` : API, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.errors?.join(' ') || 'Save failed.');
      setItems(prev => editingId ? prev.map(i => same(i.id, data.id) ? data : i) : [data, ...prev]);
      cancelEdit();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  function startEdit(item) {
    setEditingId(item.id);
    setForm({
      item_name: item.item_name,
      description: item.description ?? '',
      location: item.location,
      status: item.status,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY);
  }

    async function handleDelete(id) {
    if (!window.confirm('Delete this item? This cannot be undone.')) return;
    setError('');
    try {
      const res = await fetch(`${API}?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.errors?.join(' ') || 'Delete failed.');
      setItems(prev => prev.filter(i => !same(i.id, id)));
      if (same(editingId, id)) cancelEdit();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <main className="page">
      <header>
        <h1>Lost &amp; Found</h1>
        <p>St. Rita's College of Balingasag campus board</p>
      </header>

      {error && <div className="error" role="alert">{error}</div>}

      <section className="panel">
        <h2>{editingId ? 'Edit item' : 'Report an item'}</h2>
        <div className="grid">
          <label>Item name
            <input value={form.item_name} onChange={e => update('item_name', e.target.value)} />
          </label>
          <label>Location
            <input value={form.location} onChange={e => update('location', e.target.value)} />
          </label>
          <label className="wide">Description
            <input value={form.description} onChange={e => update('description', e.target.value)} />
          </label>
          <label>Status
            <select value={form.status} onChange={e => update('status', e.target.value)}>
              <option>Found</option>
              <option>Lost</option>
              <option>Claimed</option>
            </select>
          </label>
        </div>
        <div className="actions">
          <button className="primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add item'}
          </button>
          {editingId && <button onClick={cancelEdit}>Cancel</button>}
        </div>
      </section>

      <section>
        <h2>Items ({items.length})</h2>
        {loading ? (
          <p className="muted">Loading items…</p>
        ) : error && items.length === 0 ? null : items.length === 0 ? (
          <p className="muted">No items yet. Report one above.</p>
        ) : (
          <ul className="list">
            {items.map(item => (
              <li key={item.id} className={same(editingId, item.id) ? 'editing' : ''}>
                <span className={`tag ${item.status.toLowerCase()}`}>{item.status}</span>
                <div className="info">
                  <strong>{item.item_name}</strong>
                  <span className="muted">{item.location}{item.description ? `, ${item.description}` : ''}</span>
                </div>
                <div className="row-actions">
                  <button onClick={() => startEdit(item)}>Edit</button><button className="danger" onClick={() => handleDelete(item.id)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}