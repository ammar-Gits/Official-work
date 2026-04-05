import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Badge, Spinner, EmptyState, ConfirmDialog } from '../components/ui';
import { ContractorForm } from '../components/forms/ContractorForm';
import { contractorApi } from '../services/contractorApi';
import { Trash2 } from 'lucide-react';
import type { Contractor } from '../types';

export const ContractorsPage: React.FC = () => {
  const navigate = useNavigate();
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editContractor, setEditContractor] = useState<Contractor | null>(null);
  const [deleteContractor, setDeleteContractor] = useState<Contractor | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    const params: any = {};
    if (search.trim()) params.search = search.trim();

    contractorApi.getAll(params)
      .then((r: any) => {
        setContractors(r.data || []);
      })
      .catch((e: any) => {
        setError(e.message || 'Failed to load contractors');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (data: Partial<Contractor>) => {
    if (editContractor) {
      await contractorApi.update(editContractor.id, data);
    } else {
      await contractorApi.create(data);
    }
    load();
  };

  const handleDelete = async () => {
    if (deleteContractor) {
      await contractorApi.remove(deleteContractor.id);
      setDeleteContractor(null);
      load();
    }
  };

  const formatDate = (date: string) => new Date(date).toLocaleDateString();

  return (
    <AppShell
      pageTitle="Contractors"
      headerRight={<button className="btn btn-primary" onClick={() => { setShowForm(true); setEditContractor(null); }}>+ Add Contractor</button>}
    >
      <div className="page">
        <div className="page-subtitle" style={{ marginBottom: '16px', color: 'var(--text-muted)' }}>
          Manage contractors and their details
        </div>


        <div className="search-bar" style={{ marginBottom: 24, display: 'flex', gap: 8 }}>
          <input
            type="text"
            placeholder="Search by name, company, or contact number..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ flex: 1 }}
          />
          <button className="btn btn-ghost btn-sm" onClick={load}>Search</button>
        </div>


        {error && <div className="alert alert-error" style={{ marginBottom: '16px' }}>{error}</div>}

        {loading ? <Spinner /> : contractors.length === 0 ? (
          <EmptyState icon="🛠️" message="No contractors found. Add your first contractor to get started." />
        ) : (
          <div className="card">
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Company</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {contractors.map(c => (
                    <tr key={c.id} className="clickable-row" onClick={() => navigate(`/contractors/${c.id}`)} style={{ cursor: 'pointer' }}>
                      <td>{`${c.first_name} ${c.last_name}`}</td>
                      <td>{c.organization_name || '—'}</td>
                      <td>{c.email || '—'}</td>
                      <td>{c.phone || '—'}</td>
                      <td onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => setEditContractor(c)}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => setDeleteContractor(c)} aria-label="Delete contractor">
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

        {(showForm || editContractor) && (
          <ContractorForm
            initial={editContractor || {}}
            onSave={handleSave}
            onClose={() => {
              setShowForm(false);
              setEditContractor(null);
            }}
          />
        )}

        {deleteContractor && (
          <ConfirmDialog
            message={`Are you sure you want to delete ${deleteContractor.first_name} ${deleteContractor.last_name}? This action cannot be undone.`}
            onConfirm={handleDelete}
            onCancel={() => setDeleteContractor(null)}
          />
        )}
      </div>
    </AppShell>
  );
};