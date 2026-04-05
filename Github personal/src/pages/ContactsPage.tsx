import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Badge, Spinner, EmptyState, ConfirmDialog } from '../components/ui';
import { ContactForm } from '../components/forms/ContactForm';
import { contactsApi } from '../services/api';
import { Trash2 } from 'lucide-react';
import type { Contact } from '../types';

const CONTACT_TYPE_FILTERS = ['All', 'Vendor', 'Buyer', 'Landlord', 'Solicitor'];

export const ContactsPage: React.FC = () => {
  const navigate = useNavigate();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editContact, setEditContact] = useState<Contact | null>(null);
  const [deleteContact, setDeleteContact] = useState<Contact | null>(null);

  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    const params: any = {};
    if (typeFilter !== 'All') params.contact_type = typeFilter;
    if (search.trim()) params.search = search.trim();

    contactsApi.getAll(params)
      .then(r => {
        setContacts(r.data || []);
      })
      .catch(e => {
        setError(e.message || 'Failed to load contacts');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [typeFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (data: Partial<Contact>) => {
    if (editContact) {
      await contactsApi.update(editContact.id, data);
    } else {
      await contactsApi.create(data);
    }
    load();
    setShowForm(false);
    setEditContact(null);
  };

  const handleDelete = async () => {
    if (deleteContact) {
      await contactsApi.remove(deleteContact.id);
      setDeleteContact(null);
      load();
    }
  };

  const formatDate = (date: string) => new Date(date).toLocaleDateString();

  return (
    <AppShell
      pageTitle="Owners"
    
      headerRight={<button className="btn btn-primary" onClick={() => { setShowForm(true); setEditContact(null); }}>+ Add Owner</button>}   
    >
      <div className="page">
        <div className="page-subtitle" style={{ marginBottom: '16px', color: 'var(--text-muted)' }}>
          Manage property owners and relationships
        </div>


        <div className="filter-bar mb-6" style={{ marginBottom: 24 }}>
          {CONTACT_TYPE_FILTERS.map(f => (
            <button
              key={f}
              className={`filter-chip${typeFilter === f ? ' active' : ''}`}
              onClick={() => setTypeFilter(f)}
              type="button"
            >
              {f}
            </button>
          ))}
        </div>
        <div className="search-bar" style={{ marginBottom: 24 }}>
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <button className="btn btn-ghost btn-sm" onClick={load}>Search</button>
        </div>


        {error && <div className="alert alert-error" style={{ marginBottom: '16px' }}>{error}</div>}

        {loading ? <Spinner /> : contacts.length === 0 ? (
          <EmptyState icon="👤" message="No owners found. Add your first owner to get started." />
        ) : (
          <div className="card">
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Type</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {contacts.map(c => (
                    <tr key={c.id} className="clickable-row" onClick={() => navigate(`/contacts/${c.id}`)} style={{ cursor: 'pointer' }}>
                      <td>{c.full_name || c.organization_name}</td>
                      <td>{c.email || '—'}</td>
                      <td>{c.phone || '—'}</td>
                      <td><Badge value={c.contact_type} /></td>
                      <td onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => setEditContact(c)}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => setDeleteContact(c)} aria-label="Delete owner">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(showForm || editContact) && (
          <ContactForm
            initial={editContact || {}}
            onSave={handleSave}
            onClose={() => {
              setShowForm(false);
              setEditContact(null);
            }}
          />
        )}

        {deleteContact && (
          <ConfirmDialog
            message={`Are you sure you want to delete ${deleteContact.full_name}? This action cannot be undone.`}
            onConfirm={handleDelete}
            onCancel={() => setDeleteContact(null)}
          />
        )}
      </div>
    </AppShell>
  );
};