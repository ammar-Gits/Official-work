import React, { useEffect, useState } from 'react';

import { AppShell } from '../components/layout/AppShell';
import { Spinner } from '../components/ui';
import { propertiesApi, tenantsApi, contactsApi } from '../services/api';
import { contractorApi } from '../services/contractorApi';
import { tenancyApi } from '../services/tenancyApi';
import type { Property } from '../types';

const fmt = (n?: number) => {
  if (n == null || isNaN(n)) return '—';
  return `£${(Math.round(n * 100) / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};


export const DashboardPage: React.FC = () => {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [tenancyCount, setTenancyCount] = useState<number>(0);
  const [contractorCount, setContractorCount] = useState<number>(0);
  const [tenantCount, setTenantCount] = useState<number>(0);
  const [ownerCount, setOwnerCount] = useState<number>(0);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      propertiesApi.getAll(),
      tenancyApi.getAll(),
      contractorApi.getAll(),
      tenantsApi.getAll(),
      contactsApi.getAll({ contact_type: 'Landlord' })
    ]).then(([props, tenancies, contractors, tenants, owners]) => {
      setProperties(props.data || []);
      setTenancyCount(tenancies.data?.length || 0);
      setContractorCount(contractors.data?.length || 0);
      setTenantCount(tenants.length || tenants.data?.length || 0);
      setOwnerCount(owners.length || owners.data?.length || 0);
      setLoading(false);
    });
  }, []);

  const byStatus = (s: string) => properties.filter(p => p.status === s).length;
  const totalValue = properties
    .filter(p => p.status === 'Available' || p.status === 'UnderOffer')
    .reduce((acc, p) => acc + (Number(p.listed_price) || 0), 0);


  return (
    <AppShell pageTitle="Dashboard">
      {loading ? <Spinner /> : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">📄</div>
              <div className="stat-label">No. of Tenancies</div>
              <div className="stat-value">{tenancyCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🔧</div>
              <div className="stat-label">No. of Contractors</div>
              <div className="stat-value">{contractorCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">👥</div>
              <div className="stat-label">No. of Tenants</div>
              <div className="stat-value">{tenantCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🧑‍💼</div>
              <div className="stat-label">No. of Owners</div>
              <div className="stat-value">{ownerCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🏠</div>
              <div className="stat-label">Total Properties</div>
              <div className="stat-value">{properties.length}</div>
            </div>
            <div className="stat-card" style={{ '--accent': 'var(--green)' } as any}>
            <div className="stat-icon">
              <img src="https://img.icons8.com/color/1200/ok.jpg" alt="Available" style={{ width: '32px', height: '32px', objectFit: 'contain' }} />
            </div>
            <div className="stat-label">Available</div>
            <div className="stat-value" style={{ color: 'var(--green)' }}>{byStatus('Available')}</div>
          </div>
            <div className="stat-card">
              <div className="stat-icon">⏳</div>
              <div className="stat-label">Under Offer</div>
              <div className="stat-value" style={{ color: 'var(--amber)' }}>{byStatus('UnderOffer')}</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🏢</div>
              <div className="stat-label">Let</div>
              <div className="stat-value" style={{ color: 'var(--blue)' }}>{byStatus('Let')}</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">💰</div>
              <div className="stat-label">Sold</div>
              <div className="stat-value" style={{ color: 'var(--red)' }}>{byStatus('Sold')}</div>
            </div>
           <div className="stat-card">
            <div className="stat-icon">
              <img src="https://static.vecteezy.com/system/resources/thumbnails/007/555/972/small/icon-portfolio-suitable-for-art-symbol-blue-eyes-style-simple-design-editable-design-template-simple-illustration-vector.jpg" alt="Total Value" style={{ width: '32px', height: '32px', objectFit: 'contain' }} />
            </div>
            <div className="stat-label">Total Value</div>
            <div className="stat-value" style={{ fontSize: '1.3rem' }}>{fmt(totalValue)}</div>
            <div className="stat-sub">Available + Under Offer</div>
          </div>
          </div>
        </>
      )}
    </AppShell>
  );
};
