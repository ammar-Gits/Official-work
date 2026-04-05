import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { LayoutDashboard, Building2, Users, Wrench, UserCheck, Bell, Moon, Sun } from 'lucide-react';
import logo from './logos/logo.png';

const navItems = [
  { to: '/', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { to: '/properties', label: 'Properties', icon: <Building2 size={18} /> },
  { to: '/tenancies', label: 'Tenancies', icon: <Building2 size={18} /> },
  { to: '/contacts', label: 'Owners', icon: <Users size={18} /> },
  { to: '/contractors', label: 'Contractors', icon: <Wrench size={18} /> },
  { to: '/tenants', label: 'Tenants', icon: <UserCheck size={18} /> },
];

export const AppShell: React.FC<{ children: React.ReactNode; pageTitle?: string; headerRight?: React.ReactNode }> = ({
  children, pageTitle, headerRight
}) => {
  const { theme, toggleTheme } = useTheme();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="brand-logo">
            <img
              src={logo}
              alt="House Renting Management"
              className="logo-image"
            />
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="main-content">
        <header className="navbar">
          <div className="navbar-left">
            <div>
              <h1 className="page-title">{pageTitle || 'Dashboard'}</h1>
            </div>
          </div>

          <div className="navbar-right">
            <button className="icon-btn" type="button" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>

            <div style={{ position: 'relative' }}>
              <button
                className="icon-btn"
                type="button"
                aria-label="Notifications"
                onClick={() => { setNotifOpen(o => !o); setProfileOpen(false); }}
              >
                <Bell size={18} />
              </button>
              {notifOpen && (
                <div className="profile-menu" style={{ width: 320, right: 0, left: 'auto', padding: '12px 16px' }}>
                  <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: 10 }}>
                    Notifications
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', color: 'gray' }}>
                    <Bell size={15} style={{ flexShrink: 0, opacity: 0.4 }} />
                    <span style={{ fontSize: 13 }}>No new notifications</span>
                  </div>
                </div>
              )}
            </div>

            <div className="profile-card" role="button" tabIndex={0} onClick={() => { setProfileOpen(open => !open); setNotifOpen(false); }}>
              <div className="profile-avatar">A</div>
              <div className="profile-details">
                <span className="profile-name">Qayum</span>
                <span className="profile-role">Manager</span>
              </div>
              {profileOpen && (
                <div className="profile-menu">
                  <button type="button" className="profile-menu-item">Logout</button>
                </div>
              )}
            </div>
          </div>
        </header>

        {headerRight && <div className="page-toolbar">{headerRight}</div>}

        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
};