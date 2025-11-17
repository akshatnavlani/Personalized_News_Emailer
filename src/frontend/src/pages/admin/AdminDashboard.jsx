import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { adminUserAPI } from '../../services/adminAPI';
import StatisticsCard from '../../components/admin/StatisticsCard';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

/**
 * AdminDashboard Component
 * 
 * Modern admin dashboard matching application UI patterns
 */
const AdminDashboard = () => {
  const navigate = useNavigate();
  const { getAdminToken, adminProfile, logout } = useAdminAuth();
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeSection, setActiveSection] = useState('overview');
  const [allUsers, setAllUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchStatistics();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeSection === 'users') {
      fetchAllUsers();
    } else if (activeSection === 'sources') {
      fetchNewsSources();
    } else if (activeSection === 'audit') {
      fetchAuditLogs();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  const fetchStatistics = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await adminUserAPI.getUserStatistics(getAdminToken);
      console.log('Statistics response:', response); // Debug log
      
      if (response.success) {
        // Backend returns { success: true, statistics: {...} }
        setStatistics(response.statistics || response.data);
      }
    } catch (err) {
      console.error('Error fetching statistics:', err);
      setError(err.message || 'Failed to load dashboard statistics');
    } finally {
      setLoading(false);
    }
  };

  const fetchAllUsers = async () => {
    try {
      setLoadingUsers(true);
      const token = await getAdminToken();
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/admin/users?limit=1000`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      console.log('Users response:', data); // Debug log
      if (data.success && data.data) {
        setAllUsers(data.data);
      } else if (data.success && data.users) {
        // Fallback for old response format
        setAllUsers(data.users);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchNewsSources = async () => {
    try {
      setLoadingSources(true);
      const token = await getAdminToken();
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/admin/sources`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setNewsSources(data.data || []);
      }
    } catch (err) {
      console.error('Error fetching sources:', err);
    } finally {
      setLoadingSources(false);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      setLoadingAudit(true);
      const token = await getAdminToken();
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/admin/audit/logs?limit=100`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        // Audit logs come in data.logs or data.data depending on response structure
        setAuditLogs(data.logs || data.data || []);
      }
    } catch (err) {
      console.error('Error fetching audit logs:', err);
    } finally {
      setLoadingAudit(false);
    }
  };

  const toggleSourceStatus = async (sourceId, currentEnabled) => {
    if (!confirm(`Are you sure you want to ${currentEnabled ? 'disable' : 'enable'} this source?`)) {
      return;
    }

    try {
      const token = await getAdminToken();
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/admin/sources/${sourceId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ enabled: !currentEnabled })
      });
      const data = await response.json();
      if (data.success) {
        fetchNewsSources();
      } else {
        alert(`Failed: ${data.message}`);
      }
    } catch (err) {
      console.error('Error toggling source status:', err);
      alert('Failed to update source status');
    }
  };

  const toggleUserStatus = async (uid, currentDisabled) => {
    if (!confirm(`Are you sure you want to ${currentDisabled ? 'enable' : 'disable'} this user?`)) {
      return;
    }

    try {
      const token = await getAdminToken();
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/admin/users/${uid}/status`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ disabled: !currentDisabled })
      });
      const data = await response.json();
      if (data.success) {
        fetchAllUsers();
      } else {
        alert(`Failed: ${data.message}`);
      }
    } catch (err) {
      console.error('Error toggling user status:', err);
      alert('Failed to update user status');
    }
  };

  const promoteToAdmin = async (uid, email) => {
    if (!confirm(`Promote ${email} to admin? This will grant full administrative privileges.`)) {
      return;
    }

    try {
      const token = await getAdminToken();
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/admin/users/${uid}/promote`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        fetchAllUsers();
        alert('User promoted to admin successfully');
      } else {
        alert(`Failed: ${data.message}`);
      }
    } catch (err) {
      console.error('Error promoting user:', err);
      alert('Failed to promote user');
    }
  };

  const demoteFromAdmin = async (uid, email) => {
    if (!confirm(`Demote ${email} from admin to regular user?`)) {
      return;
    }

    try {
      const token = await getAdminToken();
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/admin/users/${uid}/demote`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        fetchAllUsers();
        alert('Admin demoted to user successfully');
      } else {
        alert(`Failed: ${data.message}`);
      }
    } catch (err) {
      console.error('Error demoting admin:', err);
      alert('Failed to demote admin');
    }
  };

  const deleteUser = async (uid, email) => {
    if (!confirm(`PERMANENTLY DELETE user ${email}? This action cannot be undone!`)) {
      return;
    }

    const confirmation = prompt('Type DELETE to confirm:');
    if (confirmation !== 'DELETE') {
      alert('Deletion cancelled');
      return;
    }

    try {
      const token = await getAdminToken();
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/admin/users/${uid}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        fetchAllUsers();
        alert('User deleted successfully');
      } else {
        alert(`Failed: ${data.message}`);
      }
    } catch (err) {
      console.error('Error deleting user:', err);
      alert('Failed to delete user');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const filteredUsers = searchTerm
    ? allUsers.filter(user => 
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.displayName?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : allUsers;

  const [newsSources, setNewsSources] = useState([]);
  const [loadingSources, setLoadingSources] = useState(false);

  const sections = [
    { id: 'overview', name: 'Overview', icon: '📊' },
    { id: 'users', name: 'User Management', icon: '👥' },
    { id: 'sources', name: 'News Sources', icon: '📰' },
    { id: 'audit', name: 'Audit Logs', icon: '📋' }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header matching other pages */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">🔐 Admin Dashboard</h1>
              <p className="text-sm text-gray-600 mt-1">
                Welcome back, <span className="font-medium">{adminProfile?.displayName || adminProfile?.email}</span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/')}
                className="hidden sm:flex"
              >
                ← Back to App
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchStatistics}
                disabled={loading}
                title="⚠️ Warning: Refreshing uses Firestore quota. Statistics are cached for 5 minutes."
              >
                {loading ? '↻' : '⟳'} Refresh Stats
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={logout}
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Tab Navigation */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8" aria-label="Tabs">
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeSection === section.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{section.icon}</span>
                {section.name}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error Message */}
        {error && (
          <div className="mb-6 rounded-lg bg-red-50 border border-red-200 p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-red-800">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Overview Section */}
        {activeSection === 'overview' && (
          <div className="space-y-6">
            {/* Statistics Cards */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <StatisticsCard
                title="Total Users"
                value={statistics?.totalUsers || 0}
                iconColor="blue"
                loading={loading}
              />

              <StatisticsCard
                title="Admin Users"
                value={statistics?.totalAdmins || 0}
                subtitle={`${statistics?.percentages?.admins || 0}% of total`}
                iconColor="purple"
                loading={loading}
              />

              <StatisticsCard
                title="Subscribed Users"
                value={statistics?.subscribedUsers || 0}
                subtitle={`${statistics?.percentages?.subscribed || 0}% active`}
                iconColor="green"
                loading={loading}
              />

              <StatisticsCard
                title="New Users (7d)"
                value={statistics?.recentUsers?.last7Days || 0}
                iconColor="yellow"
                loading={loading}
              />
            </div>

            {/* System Health Overview */}
            {/* Firestore Warning */}
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-yellow-700">
                    <strong>Firestore Optimization Active:</strong> Statistics cached for 5 minutes, preferences cached for 30 minutes to reduce database usage. Avoid frequent refreshes.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">📈 System Health</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Subscription Rate</span>
                    <span className="text-sm font-semibold text-gray-900">
                      {statistics?.percentages?.subscribed || 0}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-green-500 h-2 rounded-full transition-all"
                      style={{ width: `${statistics?.percentages?.subscribed || 0}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Admin Coverage</span>
                    <span className="text-sm font-semibold text-gray-900">
                      {statistics?.percentages?.admins || 0}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-purple-500 h-2 rounded-full transition-all"
                      style={{ width: `${statistics?.percentages?.admins || 0}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">User Growth</span>
                    <span className="text-sm font-semibold text-green-600">
                      +{statistics?.recentUsers?.last7Days || 0} this week
                    </span>
                  </div>
                  <div className="text-xs text-gray-500">
                    {statistics?.recentUsers?.last7Days > 0 ? 'Growing steadily' : 'Stable userbase'}
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Users - Only show when users tab is accessed */}
            {allUsers.length > 0 && statistics?.recentUsers?.last7Days > 0 && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900">Recent Users (Last 7 Days)</h3>
                  <p className="text-sm text-gray-600 mt-1">{statistics?.recentUsers?.last7Days || 0} new registrations</p>
                </div>
                <div className="divide-y divide-gray-200">
                  {allUsers.filter(u => {
                    const userDate = new Date(u.createdAt);
                    const sevenDaysAgo = new Date();
                    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
                    return userDate >= sevenDaysAgo;
                  }).slice(0, 10).map((user) => (
                    <div key={user.uid} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="flex-shrink-0 h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <span className="text-sm font-semibold text-blue-700">
                              {user.email?.[0]?.toUpperCase() || 'U'}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{user.email}</p>
                            <p className="text-xs text-gray-500">Joined {formatDate(user.createdAt)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {user.isAdmin && (
                            <span className="px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                              🔐 Admin
                            </span>
                          )}
                          {user.emailVerified ? (
                            <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                              ✓ Verified
                            </span>
                          ) : (
                            <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
                              ⚠ Unverified
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Users Section */}
        {activeSection === 'users' && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">👥 User Management</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {filteredUsers.length} {filteredUsers.length === 1 ? 'user' : 'users'} found
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    placeholder="Search users..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={fetchAllUsers}
                    disabled={loadingUsers}
                  >
                    {loadingUsers ? '↻' : '⟳'}
                  </Button>
                </div>
              </div>
            </div>
            
            {/* Content */}
            <div className="p-6">
              {loadingUsers ? (
                <div className="text-center py-12">
                  <LoadingSpinner />
                  <p className="mt-4 text-gray-500">Loading users...</p>
                </div>
              ) : filteredUsers.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Joined</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {filteredUsers.map((user) => (
                        <tr key={user.uid} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                              <span className="text-sm font-semibold text-blue-700">
                                {user.email?.[0]?.toUpperCase() || 'U'}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">{user.email}</div>
                            {user.displayName && user.displayName !== 'N/A' && (
                              <div className="text-xs text-gray-500">{user.displayName}</div>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex flex-col gap-1">
                              {user.emailVerified ? (
                                <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                                  ✓ Verified
                                </span>
                              ) : (
                                <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
                                  ⚠ Unverified
                                </span>
                              )}
                              {user.disabled && (
                                <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                                  🚫 Disabled
                                </span>
                              )}
                              {user.isSubscribed && (
                                <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                                  📧 Subscribed
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {user.isAdmin || user.role === 'admin' ? (
                              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                                🔐 Admin
                              </span>
                            ) : (
                              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                                👤 User
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {formatDate(user.createdAt)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <div className="flex gap-2">
                              <button
                                onClick={() => toggleUserStatus(user.uid, user.disabled)}
                                className={`px-2 py-1 text-xs font-medium rounded ${
                                  user.disabled
                                    ? 'text-green-700 hover:text-green-900 hover:bg-green-50'
                                    : 'text-orange-700 hover:text-orange-900 hover:bg-orange-50'
                                }`}
                                title={user.disabled ? 'Enable User' : 'Disable User'}
                              >
                                {user.disabled ? '✓ Enable' : '✗ Disable'}
                              </button>
                              {user.isAdmin || user.role === 'admin' ? (
                                <button
                                  onClick={() => demoteFromAdmin(user.uid, user.email)}
                                  className="px-2 py-1 text-xs font-medium rounded text-orange-700 hover:text-orange-900 hover:bg-orange-50"
                                  title="Demote from Admin"
                                >
                                  ↓ Demote
                                </button>
                              ) : (
                                <button
                                  onClick={() => promoteToAdmin(user.uid, user.email)}
                                  className="px-2 py-1 text-xs font-medium rounded text-purple-700 hover:text-purple-900 hover:bg-purple-50"
                                  title="Promote to Admin"
                                >
                                  ↑ Promote
                                </button>
                              )}
                              <button
                                onClick={() => deleteUser(user.uid, user.email)}
                                className="px-2 py-1 text-xs font-medium rounded text-red-700 hover:text-red-900 hover:bg-red-50"
                                title="Delete User"
                              >
                                🗑 Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12">
                  <h3 className="text-sm font-medium text-gray-900">No users found</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {searchTerm ? 'Try adjusting your search' : 'Get started by adding your first user'}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* News Sources Section */}
        {activeSection === 'sources' && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">📰 News Sources</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Manage RSS feed sources ({newsSources.length} total)
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchNewsSources}
                  disabled={loadingSources}
                >
                  {loadingSources ? '↻' : '⟳'} Refresh
                </Button>
              </div>
            </div>
            
            {/* Content */}
            <div className="p-6">
              {loadingSources ? (
                <div className="text-center py-12">
                  <LoadingSpinner />
                  <p className="mt-4 text-gray-500">Loading news sources...</p>
                </div>
              ) : newsSources.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {newsSources.map((source) => (
                    <div 
                      key={source.id} 
                      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900 text-sm mb-1">
                            {source.name}
                          </h4>
                          <p className="text-xs text-gray-500 mb-2">
                            {source.source} • {source.category}
                          </p>
                        </div>
                        <button
                          onClick={() => toggleSourceStatus(source.id, source.enabled)}
                          className={`px-2 py-1 text-xs font-medium rounded ${
                            source.enabled
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {source.enabled ? '✓ Enabled' : '✗ Disabled'}
                        </button>
                      </div>
                      <p className="text-xs text-gray-600 truncate mb-2" title={source.url}>
                        {source.url}
                      </p>
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>Updated: {formatDate(source.lastUpdated || source.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <h3 className="text-sm font-medium text-gray-900">No sources found</h3>
                  <p className="mt-1 text-sm text-gray-500">No news sources configured</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Audit Logs Section */}
        {activeSection === 'audit' && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">📋 Audit Logs</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Track admin actions and system events
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchAuditLogs}
                  disabled={loadingAudit}
                >
                  {loadingAudit ? '↻' : '⟳'} Refresh
                </Button>
              </div>
            </div>
            
            {/* Content */}
            <div className="p-6">
              {loadingAudit ? (
                <div className="text-center py-12">
                  <LoadingSpinner />
                  <p className="mt-4 text-gray-500">Loading audit logs...</p>
                </div>
              ) : auditLogs.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date/Time</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Admin</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Target</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Details</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {auditLogs.map((log, index) => (
                        <tr key={log.id || index} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {formatDateTime(log.timestamp || log.createdAt)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {log.adminEmail}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                              {log.action}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {log.targetEmail || log.targetId || 'N/A'}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500 max-w-md truncate">
                            {log.metadata?.details || JSON.stringify(log.changes || {})}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12">
                  <h3 className="text-sm font-medium text-gray-900">No audit logs</h3>
                  <p className="mt-1 text-sm text-gray-500">No admin actions have been logged yet</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
