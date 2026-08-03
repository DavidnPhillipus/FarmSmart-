import React, { useContext, useEffect, useMemo, useState } from 'react';
import {
  FaBars,
  FaChartLine,
  FaClipboardList,
  FaSeedling,
  FaSignOutAlt,
  FaTimes,
  FaUserCircle,
  FaUsers,
  FaWarehouse,
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import './AdminDashboard.css';

type Tab = 'overview' | 'users' | 'content' | 'reports';

const AdminDashboard: React.FC = () => {
  const { token, name, userId, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('overview');
  const [overview, setOverview] = useState<any>(null);
  const [reports, setReports] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [content, setContent] = useState<any[]>([]);
  const [contentType, setContentType] = useState('listings');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [reportDays, setReportDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [newAdmin, setNewAdmin] = useState({ name: '', email: '', password: '' });

  const authHeaders = useMemo(
    () => ({ Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }),
    [token]
  );

  useEffect(() => {
    document.body.classList.toggle('sidebar-open', sidebarOpen);
    return () => document.body.classList.remove('sidebar-open');
  }, [sidebarOpen]);

  const loadOverview = async () => {
    const res = await fetch('/api/admin/overview', { headers: authHeaders });
    if (!res.ok) throw new Error('Failed to load overview');
    setOverview(await res.json());
  };

  const loadUsers = async () => {
    const params = new URLSearchParams();
    if (roleFilter !== 'ALL') params.set('role', roleFilter);
    if (search.trim()) params.set('search', search.trim());
    const res = await fetch(`/api/admin/users?${params}`, { headers: authHeaders });
    if (!res.ok) throw new Error('Failed to load users');
    setUsers(await res.json());
  };

  const loadContent = async () => {
    const res = await fetch(`/api/admin/content?type=${contentType}`, { headers: authHeaders });
    if (!res.ok) throw new Error('Failed to load content');
    setContent(await res.json());
  };

  const loadReports = async () => {
    const res = await fetch(`/api/admin/reports?days=${reportDays}`, { headers: authHeaders });
    if (!res.ok) throw new Error('Failed to load reports');
    setReports(await res.json());
  };

  const refresh = async () => {
    setLoading(true);
    setError(null);
    try {
      if (tab === 'overview') await loadOverview();
      if (tab === 'users') await loadUsers();
      if (tab === 'content') await loadContent();
      if (tab === 'reports') await loadReports();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, [tab, contentType, roleFilter, reportDays]);

  useEffect(() => {
    if (tab !== 'users') return;
    const t = window.setTimeout(() => {
      loadUsers().catch((err) => setError(err.message));
    }, 300);
    return () => window.clearTimeout(t);
  }, [search]);

  const updateUserRole = async (id: number, role: string) => {
    setError(null);
    setSuccess(null);
    const res = await fetch(`/api/admin/users/${id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ role }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.message || 'Failed to update user');
      return;
    }
    setSuccess('User updated');
    loadUsers();
  };

  const removeUser = async (id: number) => {
    if (!window.confirm('Delete this user and their related content?')) return;
    const res = await fetch(`/api/admin/users/${id}`, { method: 'DELETE', headers: authHeaders });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.message || 'Failed to delete user');
      return;
    }
    setSuccess('User deleted');
    loadUsers();
    if (overview) loadOverview();
  };

  const createAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(newAdmin),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.message || 'Failed to create admin');
      return;
    }
    setNewAdmin({ name: '', email: '', password: '' });
    setSuccess('Admin user created');
    loadUsers();
  };

  const deleteContentItem = async (kind: string, id: number) => {
    if (!window.confirm(`Delete this ${kind}?`)) return;
    const path =
      kind === 'listing'
        ? `/api/admin/listings/${id}`
        : kind === 'crop'
          ? `/api/admin/crops/${id}`
          : `/api/admin/livestock/${id}`;
    const res = await fetch(path, { method: 'DELETE', headers: authHeaders });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.message || 'Delete failed');
      return;
    }
    setSuccess(`${kind} deleted`);
    loadContent();
  };

  const patchOrder = async (id: number, status: string) => {
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.message || 'Failed to update order');
      return;
    }
    setSuccess('Order updated');
    loadContent();
  };

  const maxSignup = reports
    ? Math.max(1, ...Object.values(reports.signupsByDay as Record<string, number>))
    : 1;
  const maxOrders = reports
    ? Math.max(1, ...Object.values(reports.ordersByDay as Record<string, number>))
    : 1;

  const goTab = (next: Tab) => {
    setSidebarOpen(false);
    setTab(next);
    setSuccess(null);
    setError(null);
  };

  return (
    <div className="admin-page dashboard-wrapper">
      <div className="mobile-header">
        <button
          className="hamburger-btn"
          type="button"
          aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'}
          onClick={() => setSidebarOpen((v) => !v)}
        >
          {sidebarOpen ? <FaTimes size={18} /> : <FaBars size={18} />}
        </button>
      </div>

      <div
        className={`mobile-overlay ${sidebarOpen ? 'show' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-top">
          <div className="sidebar-logo">
            <FaSeedling className="logo-icon" />
            <h2>FarmSmart</h2>
          </div>
          <ul className="sidebar-links">
            <li className={tab === 'overview' ? 'active' : ''} onClick={() => goTab('overview')}>
              <FaChartLine /> <span>Overview</span>
            </li>
            <li className={tab === 'users' ? 'active' : ''} onClick={() => goTab('users')}>
              <FaUsers /> <span>Users</span>
            </li>
            <li className={tab === 'content' ? 'active' : ''} onClick={() => goTab('content')}>
              <FaWarehouse /> <span>Content</span>
            </li>
            <li className={tab === 'reports' ? 'active' : ''} onClick={() => goTab('reports')}>
              <FaClipboardList /> <span>Reports</span>
            </li>
          </ul>
        </div>
        <div className="sidebar-footer">
          <FaUserCircle className="profile-icon" />
          <p className="profile-name">{name || 'Admin'}</p>
          <button className="logout-btn" type="button" onClick={logout}>
            <FaSignOutAlt /> Logout
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="header">
          <h1>Admin Console</h1>
          <p>Manage users, marketplace content, and platform reports.</p>
        </header>

        <div className="admin-tabs">
          {([
            ['overview', 'Overview'],
            ['users', 'Users'],
            ['content', 'Content'],
            ['reports', 'Reports'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`admin-tab ${tab === key ? 'active' : ''}`}
              onClick={() => goTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {error && <small className="error">{error}</small>}
        {success && <div className="success-message">{success}</div>}
        {loading && <p className="muted">Loading...</p>}

        {!loading && tab === 'overview' && overview && (
          <>
            <section className="admin-stats">
              {Object.entries(overview.totals).map(([key, value]) => (
                <div className="admin-stat" key={key}>
                  <span>{key}</span>
                  <strong>{String(value)}</strong>
                </div>
              ))}
            </section>

            <div className="admin-grid-2">
              <section className="admin-panel">
                <h2>Recent users</h2>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.recentUsers.map((u: any) => (
                        <tr key={u.id}>
                          <td>{u.name}</td>
                          <td>{u.email}</td>
                          <td>{u.role}</td>
                          <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="admin-panel">
                <h2>Recent orders</h2>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Buyer</th>
                        <th>Item</th>
                        <th>Qty</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.recentOrders.map((o: any) => (
                        <tr key={o.id}>
                          <td>{o.user?.name}</td>
                          <td>{o.listing?.name}</td>
                          <td>{o.quantity}</td>
                          <td>{o.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </>
        )}

        {!loading && tab === 'users' && (
          <>
            <section className="admin-panel">
              <h2>Create admin</h2>
              <form className="admin-form" onSubmit={createAdmin}>
                <input
                  placeholder="Name"
                  value={newAdmin.name}
                  onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
                  required
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={newAdmin.email}
                  onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                  required
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={newAdmin.password}
                  onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                  required
                  minLength={6}
                />
                <button className="admin-btn primary" type="submit">
                  Add admin
                </button>
              </form>
            </section>

            <section className="admin-panel">
              <h2>All users</h2>
              <div className="admin-toolbar">
                <input
                  placeholder="Search name or email"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                  <option value="ALL">All roles</option>
                  <option value="FARMER">Farmers</option>
                  <option value="BUYER">Buyers</option>
                  <option value="ADMIN">Admins</option>
                </select>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Listings</th>
                      <th>Orders</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td>{u.name}</td>
                        <td>{u.email}</td>
                        <td>
                          <select
                            value={u.role}
                            disabled={u.id === userId}
                            onChange={(e) => updateUserRole(u.id, e.target.value)}
                          >
                            <option value="FARMER">FARMER</option>
                            <option value="BUYER">BUYER</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        </td>
                        <td>{u._count?.listings ?? 0}</td>
                        <td>{u._count?.orders ?? 0}</td>
                        <td>
                          <div className="admin-actions">
                            <button
                              type="button"
                              className="admin-btn danger"
                              disabled={u.id === userId}
                              onClick={() => removeUser(u.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {!loading && tab === 'content' && (
          <section className="admin-panel">
            <h2>Content moderation</h2>
            <div className="admin-toolbar">
              <select value={contentType} onChange={(e) => setContentType(e.target.value)}>
                <option value="listings">Listings</option>
                <option value="orders">Orders</option>
                <option value="crops">Crops</option>
                <option value="livestock">Livestock</option>
              </select>
              <button type="button" className="admin-btn ghost" onClick={refresh}>
                Refresh
              </button>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  {contentType === 'listings' && (
                    <tr>
                      <th>Name</th>
                      <th>Category</th>
                      <th>Farmer</th>
                      <th>Price</th>
                      <th>Orders</th>
                      <th>Actions</th>
                    </tr>
                  )}
                  {contentType === 'orders' && (
                    <tr>
                      <th>ID</th>
                      <th>Buyer</th>
                      <th>Item</th>
                      <th>Qty</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  )}
                  {(contentType === 'crops' || contentType === 'livestock') && (
                    <tr>
                      <th>Name</th>
                      <th>Owner</th>
                      <th>Qty</th>
                      <th>Listed</th>
                      <th>Actions</th>
                    </tr>
                  )}
                </thead>
                <tbody>
                  {contentType === 'listings' &&
                    content.map((item) => (
                      <tr key={item.id}>
                        <td>{item.name}</td>
                        <td>{item.category}</td>
                        <td>{item.user?.name}</td>
                        <td>{item.price}</td>
                        <td>{item._count?.orders ?? 0}</td>
                        <td>
                          <button
                            type="button"
                            className="admin-btn danger"
                            onClick={() => deleteContentItem('listing', item.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}

                  {contentType === 'orders' &&
                    content.map((item) => (
                      <tr key={item.id}>
                        <td>#{item.id}</td>
                        <td>{item.user?.name}</td>
                        <td>{item.listing?.name}</td>
                        <td>{item.quantity}</td>
                        <td>{item.status}</td>
                        <td>
                          <div className="admin-actions">
                            <button
                              type="button"
                              className="admin-btn ghost"
                              onClick={() => patchOrder(item.id, 'pending')}
                            >
                              Pending
                            </button>
                            <button
                              type="button"
                              className="admin-btn primary"
                              onClick={() => patchOrder(item.id, 'delivered')}
                            >
                              Delivered
                            </button>
                            <button
                              type="button"
                              className="admin-btn danger"
                              onClick={() => patchOrder(item.id, 'cancelled')}
                            >
                              Cancel
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                  {contentType === 'crops' &&
                    content.map((item) => (
                      <tr key={item.id}>
                        <td>{item.cropName}</td>
                        <td>{item.user?.name}</td>
                        <td>
                          {item.quantity} {item.unit}
                        </td>
                        <td>{item.listing ? 'Yes' : 'No'}</td>
                        <td>
                          <button
                            type="button"
                            className="admin-btn danger"
                            onClick={() => deleteContentItem('crop', item.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}

                  {contentType === 'livestock' &&
                    content.map((item) => (
                      <tr key={item.id}>
                        <td>{item.animalType}</td>
                        <td>{item.user?.name}</td>
                        <td>{item.quantity}</td>
                        <td>{item.listing ? 'Yes' : 'No'}</td>
                        <td>
                          <button
                            type="button"
                            className="admin-btn danger"
                            onClick={() => deleteContentItem('livestock', item.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {!loading && tab === 'reports' && reports && (
          <>
            <div className="admin-toolbar">
              <select value={reportDays} onChange={(e) => setReportDays(Number(e.target.value))}>
                <option value={7}>Last 7 days</option>
                <option value={30}>Last 30 days</option>
                <option value={90}>Last 90 days</option>
              </select>
              <button
                type="button"
                className="admin-btn primary"
                onClick={() => {
                  const blob = new Blob([JSON.stringify(reports, null, 2)], {
                    type: 'application/json',
                  });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `farmsmart-report-${reportDays}d.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                Export JSON
              </button>
            </div>

            <section className="admin-stats">
              <div className="admin-stat">
                <span>New users</span>
                <strong>{reports.newUsersInPeriod}</strong>
              </div>
              <div className="admin-stat">
                <span>New orders</span>
                <strong>{reports.newOrdersInPeriod}</strong>
              </div>
              <div className="admin-stat">
                <span>Est. revenue</span>
                <strong>${Number(reports.estimatedRevenue || 0).toFixed(2)}</strong>
              </div>
              <div className="admin-stat">
                <span>Pending orders</span>
                <strong>{reports.ordersByStatus?.pending ?? 0}</strong>
              </div>
            </section>

            <div className="admin-grid-2">
              <section className="admin-panel">
                <h2>Signups by day</h2>
                <div className="report-bars">
                  {Object.entries(reports.signupsByDay as Record<string, number>).map(
                    ([day, count]) => (
                      <div className="report-row" key={day}>
                        <span>{day.slice(5)}</span>
                        <div className="report-bar-track">
                          <div
                            className="report-bar-fill"
                            style={{ width: `${(Number(count) / maxSignup) * 100}%` }}
                          />
                        </div>
                        <span>{count}</span>
                      </div>
                    )
                  )}
                </div>
              </section>

              <section className="admin-panel">
                <h2>Orders by day</h2>
                <div className="report-bars">
                  {Object.entries(reports.ordersByDay as Record<string, number>).map(
                    ([day, count]) => (
                      <div className="report-row" key={day}>
                        <span>{day.slice(5)}</span>
                        <div className="report-bar-track">
                          <div
                            className="report-bar-fill"
                            style={{ width: `${(Number(count) / maxOrders) * 100}%` }}
                          />
                        </div>
                        <span>{count}</span>
                      </div>
                    )
                  )}
                </div>
              </section>
            </div>

            <section className="admin-panel">
              <h2>Top listings</h2>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Listing</th>
                      <th>Farmer</th>
                      <th>Category</th>
                      <th>Orders</th>
                      <th>Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.topListings.map((l: any) => (
                      <tr key={l.id}>
                        <td>{l.name}</td>
                        <td>{l.farmer}</td>
                        <td>{l.category}</td>
                        <td>{l.orderCount}</td>
                        <td>{l.price}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {!loading && tab === 'overview' && (
          <p className="muted" style={{ marginTop: '0.5rem' }}>
            Tip: use Content to moderate listings/orders, and Reports for trends.
          </p>
        )}

        <button
          type="button"
          className="admin-btn ghost"
          style={{ marginTop: '0.5rem' }}
          onClick={() => navigate('/')}
        >
          Back to site
        </button>
      </main>
    </div>
  );
};

export default AdminDashboard;
