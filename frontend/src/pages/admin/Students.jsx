import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { userService } from '../../services/userService';
import { assignmentService } from '../../services/assignmentService';
import { useAuth } from '../../context/AuthContext';
import {
  Users,
  Search,
  BookOpen,
  Eye,
  GraduationCap,
  Building,
  Mail,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Info,
  RefreshCw,
  Award,
  Layers,
  Plus,
  Edit3,
  UserCheck,
  UserX,
  AlertCircle,
  Lock
} from 'lucide-react';

const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;
const ID_REGEX = /^[a-zA-Z0-9/_-]+$/;

export const Students = () => {
  const { user: currentUser, isAdmin, isFaculty } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');

  // Details Modal State
  const [selectedUser, setSelectedUser] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [userAssignments, setUserAssignments] = useState([]);
  const [loadingAssignments, setLoadingAssignments] = useState(false);

  // Create User Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createFormData, setCreateFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: isFaculty ? 'STUDENT' : 'STUDENT',
    studentId: '',
    department: isFaculty ? (currentUser?.department || '') : '',
    status: 'ACTIVE'
  });

  // Edit User Modal State
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState('');
  const [editUser, setEditUser] = useState(null);
  const [editFormData, setEditFormData] = useState({
    name: '',
    studentId: '',
    department: '',
    email: ''
  });

  // Status Confirmation Modal State
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [statusTargetUser, setStatusTargetUser] = useState(null);
  const [targetNewStatus, setTargetNewStatus] = useState('INACTIVE');
  const [statusSubmitting, setStatusSubmitting] = useState(false);
  const [statusModalError, setStatusModalError] = useState('');

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await userService.getAllUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load user directory', err);
      setError('Failed to load user directory: ' + (err.response?.data?.message || err.message || 'Network error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // Open Details Modal
  const handleOpenDetails = async (u) => {
    setSelectedUser(u);
    setIsDetailsOpen(true);
    setUserAssignments([]);

    if (u.role === 'STUDENT') {
      setLoadingAssignments(true);
      try {
        const candidateId = u.studentId || u.identifier || u.id;
        const assignments = await assignmentService.getStudentAssignments(candidateId);
        setUserAssignments(Array.isArray(assignments) ? assignments : []);
      } catch (err) {
        console.error('Failed to load student assignments', err);
        setUserAssignments([]);
      } finally {
        setLoadingAssignments(false);
      }
    }
  };

  // Open Create Modal
  const handleOpenCreate = () => {
    setCreateFormData({
      name: '',
      email: '',
      password: '',
      role: isFaculty ? 'STUDENT' : 'STUDENT',
      studentId: '',
      department: isFaculty ? (currentUser?.department || '') : '',
      status: 'ACTIVE'
    });
    setCreateError('');
    setIsCreateOpen(true);
  };

  // Submit Create User
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreateError('');

    const trimmedName = createFormData.name.trim();
    const trimmedEmail = createFormData.email.trim().toLowerCase();
    const trimmedId = createFormData.studentId.trim();
    const trimmedDept = createFormData.department.trim();
    const targetRole = isFaculty ? 'STUDENT' : createFormData.role;

    if (!trimmedName) {
      setCreateError('Name is required');
      return;
    }
    if (!trimmedEmail) {
      setCreateError('Email is required');
      return;
    }
    if (!GMAIL_REGEX.test(trimmedEmail)) {
      setCreateError('Only Gmail addresses ending with @gmail.com are allowed');
      return;
    }
    if (!trimmedId) {
      setCreateError((targetRole === 'FACULTY' ? 'Faculty ID' : 'Student ID') + ' is required');
      return;
    }
    if (!ID_REGEX.test(trimmedId)) {
      setCreateError('Identifier can only contain letters, numbers, hyphens, underscores, and slashes');
      return;
    }
    if (!trimmedDept) {
      setCreateError('Department is required');
      return;
    }
    if (!createFormData.password || createFormData.password.length < 6) {
      setCreateError('Password must be at least 6 characters');
      return;
    }

    try {
      setCreateSubmitting(true);
      await userService.createUser({
        name: trimmedName,
        email: trimmedEmail,
        password: createFormData.password,
        role: targetRole,
        studentId: trimmedId,
        department: trimmedDept,
        status: createFormData.status
      });

      setIsCreateOpen(false);
      setSuccessMessage(`Account for "${trimmedName}" (${targetRole}) created successfully!`);
      setTimeout(() => setSuccessMessage(''), 6000);
      loadUsers();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to create user account';
      setCreateError(msg);
    } finally {
      setCreateSubmitting(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (u) => {
    setEditUser(u);
    setEditFormData({
      name: u.name || '',
      studentId: u.studentId || u.identifier || '',
      department: u.department || '',
      email: u.email || ''
    });
    setEditError('');
    setIsEditOpen(true);
  };

  // Submit Edit User
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editUser) return;
    setEditError('');

    const trimmedName = editFormData.name.trim();
    const trimmedId = editFormData.studentId.trim();
    const trimmedDept = editFormData.department.trim();
    const trimmedEmail = editFormData.email.trim().toLowerCase();

    if (!trimmedName) {
      setEditError('Name cannot be empty');
      return;
    }
    if (!trimmedId) {
      setEditError('ID Number cannot be empty');
      return;
    }
    if (!trimmedDept) {
      setEditError('Department cannot be empty');
      return;
    }
    if (isAdmin && trimmedEmail && !GMAIL_REGEX.test(trimmedEmail)) {
      setEditError('Email must be a valid @gmail.com address');
      return;
    }

    try {
      setEditSubmitting(true);
      const payload = {
        name: trimmedName,
        studentId: trimmedId,
        department: trimmedDept
      };
      if (isAdmin && trimmedEmail) {
        payload.email = trimmedEmail;
      }

      await userService.updateUser(editUser.id, payload);
      setIsEditOpen(false);
      setSuccessMessage(`Account details for "${trimmedName}" updated successfully!`);
      setTimeout(() => setSuccessMessage(''), 6000);
      loadUsers();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to update user details';
      setEditError(msg);
    } finally {
      setEditSubmitting(false);
    }
  };

  // Open Status Confirmation Modal
  const handleOpenStatusModal = (u, desiredStatus) => {
    setStatusTargetUser(u);
    setTargetNewStatus(desiredStatus);
    setStatusModalError('');
    setIsStatusModalOpen(true);
  };

  // Submit Status Change
  const handleConfirmStatusChange = async () => {
    if (!statusTargetUser) return;
    setStatusModalError('');

    try {
      setStatusSubmitting(true);
      await userService.updateUserStatus(statusTargetUser.id, targetNewStatus);
      setIsStatusModalOpen(false);
      const actionLabel = targetNewStatus === 'ACTIVE' ? 'activated' : 'deactivated';
      setSuccessMessage(`Account for "${statusTargetUser.name}" has been ${actionLabel}.`);
      setTimeout(() => setSuccessMessage(''), 6000);
      loadUsers();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to update account status';
      setStatusModalError(msg);
    } finally {
      setStatusSubmitting(false);
    }
  };

  // Derive unique departments
  const uniqueDepartments = Array.from(
    new Set(
      users
        .map((u) => u.department)
        .filter((d) => d && d !== 'Not provided')
    )
  ).sort();

  // Filter users by search term, role, status, and department
  const filteredUsers = users.filter((u) => {
    const term = search.toLowerCase().trim();
    const uid = (u.studentId || u.identifier || '').toLowerCase();
    const uname = (u.name || '').toLowerCase();
    const uemail = (u.email || '').toLowerCase();
    const udept = (u.department || '').toLowerCase();

    const matchesSearch =
      !term ||
      uid.includes(term) ||
      uname.includes(term) ||
      uemail.includes(term) ||
      udept.includes(term);

    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    const matchesStatus = statusFilter === 'ALL' || u.status === statusFilter;
    const matchesDept = departmentFilter === 'ALL' || u.department === departmentFilter;

    return matchesSearch && matchesRole && matchesStatus && matchesDept;
  });

  const totalStudents = users.filter((u) => u.role === 'STUDENT').length;
  const totalFaculty = users.filter((u) => u.role === 'FACULTY').length;
  const totalAdmins = users.filter((u) => u.role === 'ADMIN').length;
  const activeCount = users.filter((u) => u.status === 'ACTIVE').length;
  const inactiveCount = users.filter((u) => u.status === 'INACTIVE').length;

  return (
    <div className="app-layout">
      <Navbar />
      <div className="dashboard-layout">
        <Sidebar />
        <main className="dashboard-content">
          {/* Header */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              marginBottom: '1.75rem'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary)' }}>
                  {isAdmin ? 'Administration Console' : 'Faculty Portal'}
                </span>
                <Badge variant="primary">{isAdmin ? 'Role-Based User Management' : 'Assigned Students'}</Badge>
              </div>
              <h1 className="page-title">{isAdmin ? 'User Account Management' : 'Department Students'}</h1>
              <p className="page-subtitle">
                {isAdmin
                  ? 'Manage system-wide faculty educators, student candidates, roles, permissions, and account activation states.'
                  : `View and manage enrolled students under your department (${currentUser?.department || 'Department'}).`}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Button variant="outline" icon={RefreshCw} onClick={loadUsers} disabled={loading}>
                Refresh
              </Button>
              <Button
                variant="primary"
                icon={Plus}
                onClick={handleOpenCreate}
                id="btn-create-user"
              >
                {isAdmin ? 'Create User Account' : 'Add Student'}
              </Button>
            </div>
          </div>

          {/* Success Banner */}
          {successMessage && (
            <div
              style={{
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid var(--success)',
                color: 'var(--success)',
                borderRadius: 'var(--radius-md)',
                padding: '0.875rem 1.25rem',
                marginBottom: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                fontSize: '0.875rem'
              }}
            >
              <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div
              style={{
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid var(--danger)',
                color: 'var(--danger)',
                borderRadius: 'var(--radius-md)',
                padding: '0.875rem 1.25rem',
                marginBottom: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                fontSize: '0.875rem'
              }}
            >
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {/* KPI Metrics */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1.25rem',
              marginBottom: '2rem'
            }}
          >
            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    {isAdmin ? 'Total Accounts' : 'Department Students'}
                  </div>
                  <div style={{ fontSize: '1.625rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {loading ? '...' : users.length}
                  </div>
                </div>
                <div style={{ width: '40px', height: '40px', borderRadius: 'var(--radius-md)', backgroundColor: '#eff6ff', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Users size={20} />
                </div>
              </div>
            </div>

            {isAdmin && (
              <div className="card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                      Faculty Educators
                    </div>
                    <div style={{ fontSize: '1.625rem', fontWeight: 800, color: '#d97706' }}>
                      {loading ? '...' : totalFaculty}
                    </div>
                  </div>
                  <div style={{ width: '40px', height: '40px', borderRadius: 'var(--radius-md)', backgroundColor: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Layers size={20} />
                  </div>
                </div>
              </div>
            )}

            {isAdmin && (
              <div className="card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                      Student Candidates
                    </div>
                    <div style={{ fontSize: '1.625rem', fontWeight: 800, color: 'var(--primary)' }}>
                      {loading ? '...' : totalStudents}
                    </div>
                  </div>
                  <div style={{ width: '40px', height: '40px', borderRadius: 'var(--radius-md)', backgroundColor: '#eff6ff', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <GraduationCap size={20} />
                  </div>
                </div>
              </div>
            )}

            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Active Accounts
                  </div>
                  <div style={{ fontSize: '1.625rem', fontWeight: 800, color: '#059669' }}>
                    {loading ? '...' : activeCount}
                  </div>
                </div>
                <div style={{ width: '40px', height: '40px', borderRadius: 'var(--radius-md)', backgroundColor: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <UserCheck size={20} />
                </div>
              </div>
            </div>

            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Deactivated Accounts
                  </div>
                  <div style={{ fontSize: '1.625rem', fontWeight: 800, color: '#dc2626' }}>
                    {loading ? '...' : inactiveCount}
                  </div>
                </div>
                <div style={{ width: '40px', height: '40px', borderRadius: 'var(--radius-md)', backgroundColor: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <UserX size={20} />
                </div>
              </div>
            </div>
          </div>

          {/* Search & Filters Card */}
          <div
            className="card"
            style={{
              padding: '1.25rem',
              marginBottom: '1.75rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem'
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
              {/* Keyword Search */}
              <div style={{ position: 'relative', minWidth: '240px', flex: 1, maxWidth: '340px' }}>
                <Search
                  size={16}
                  style={{
                    position: 'absolute',
                    left: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)'
                  }}
                />
                <input
                  type="text"
                  placeholder="Search by ID, name, email, department..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '2.25rem', width: '100%', marginBottom: 0 }}
                />
              </div>

              {/* Role Filter Tabs (Only for Admin) */}
              {isAdmin && (
                <div style={{ display: 'flex', gap: '0.35rem', backgroundColor: 'var(--surface-alt)', padding: '0.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                  {[
                    { id: 'ALL', label: 'All Roles' },
                    { id: 'FACULTY', label: 'Faculty' },
                    { id: 'STUDENT', label: 'Students' }
                  ].map((r) => (
                    <button
                      key={r.id}
                      onClick={() => setRoleFilter(r.id)}
                      style={{
                        border: 'none',
                        backgroundColor: roleFilter === r.id ? 'var(--primary)' : 'transparent',
                        color: roleFilter === r.id ? '#ffffff' : 'var(--text-muted)',
                        padding: '0.35rem 0.75rem',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Status Filter */}
              <div style={{ display: 'flex', gap: '0.35rem', backgroundColor: 'var(--surface-alt)', padding: '0.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                {[
                  { id: 'ALL', label: 'All Status' },
                  { id: 'ACTIVE', label: 'Active' },
                  { id: 'INACTIVE', label: 'Inactive' }
                ].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setStatusFilter(s.id)}
                    style={{
                      border: 'none',
                      backgroundColor: statusFilter === s.id ? (s.id === 'ACTIVE' ? '#059669' : s.id === 'INACTIVE' ? '#dc2626' : 'var(--primary)') : 'transparent',
                      color: statusFilter === s.id ? '#ffffff' : 'var(--text-muted)',
                      padding: '0.35rem 0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {/* Department Filter (Admin only or multi-dept) */}
              {uniqueDepartments.length > 0 && isAdmin && (
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="form-select"
                  style={{ minWidth: '160px', marginBottom: 0 }}
                >
                  <option value="ALL">All Departments</option>
                  {uniqueDepartments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', flexShrink: 0 }}>
              Showing <strong>{filteredUsers.length}</strong> of <strong>{users.length}</strong> accounts
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading user directory...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
              <Users size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                No accounts match your criteria
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
                Try adjusting your search keywords or switching role and status filters.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setRoleFilter('ALL');
                  setStatusFilter('ALL');
                  setDepartmentFilter('ALL');
                }}
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>User Details</th>
                    <th>Identifier / ID</th>
                    <th>Role</th>
                    <th>Email Address</th>
                    <th>Academic Department</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => {
                    const isUserActive = u.status === 'ACTIVE';
                    const isSelf = currentUser && (String(u.id) === String(currentUser.id) || u.email?.toLowerCase() === currentUser.email?.toLowerCase());

                    return (
                      <tr key={u.id} style={{ opacity: isUserActive ? 1 : 0.7 }}>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.9rem' }}>
                            {u.name}
                            {isSelf && (
                              <span style={{ marginLeft: '0.4rem', fontSize: '0.7rem', padding: '0.1rem 0.4rem', backgroundColor: 'rgba(37, 99, 235, 0.1)', color: 'var(--primary)', borderRadius: '4px', fontWeight: 600 }}>
                                You
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            System Record #{u.id}
                          </div>
                        </td>
                        <td>
                          <code style={{ fontSize: '0.8rem', padding: '0.2rem 0.45rem', backgroundColor: 'var(--surface-alt)', borderRadius: 'var(--radius-sm)' }}>
                            {u.studentId || u.identifier}
                          </code>
                        </td>
                        <td>
                          <Badge
                            variant={
                              u.role === 'ADMIN' ? 'success' : u.role === 'FACULTY' ? 'warning' : 'primary'
                            }
                          >
                            {u.role}
                          </Badge>
                        </td>
                        <td style={{ color: 'var(--text-main)', fontSize: '0.875rem' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                            <Mail size={13} style={{ color: 'var(--text-muted)' }} />
                            {u.email}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                            <Building size={13} style={{ color: 'var(--text-muted)' }} />
                            {u.department}
                          </span>
                        </td>
                        <td>
                          <Badge variant={isUserActive ? 'success' : 'danger'}>
                            {isUserActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem' }}>
                            {/* Inspect */}
                            <Button
                              variant="outline"
                              size="sm"
                              icon={Eye}
                              onClick={() => handleOpenDetails(u)}
                              style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem' }}
                              title="Inspect Account Details"
                            >
                              Inspect
                            </Button>

                            {/* Edit (Admin can edit any; Faculty can edit scoped students) */}
                            {(isAdmin || (isFaculty && u.role === 'STUDENT')) && (
                              <Button
                                variant="outline"
                                size="sm"
                                icon={Edit3}
                                onClick={() => handleOpenEdit(u)}
                                style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem' }}
                                title="Edit Account Details"
                              >
                                Edit
                              </Button>
                            )}

                            {/* Activate / Deactivate Toggle */}
                            {(isAdmin || (isFaculty && u.role === 'STUDENT')) && (
                              isSelf ? (
                                <span
                                  style={{
                                    fontSize: '0.75rem',
                                    color: 'var(--text-muted)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    padding: '0.25rem 0.5rem',
                                    border: '1px solid transparent'
                                  }}
                                  title="Self account cannot be deactivated"
                                >
                                  <Lock size={12} style={{ marginRight: '4px' }} /> Self
                                </span>
                              ) : isUserActive ? (
                                <button
                                  type="button"
                                  onClick={() => handleOpenStatusModal(u, 'INACTIVE')}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.25rem',
                                    padding: '0.25rem 0.55rem',
                                    fontSize: '0.75rem',
                                    fontWeight: 600,
                                    borderRadius: 'var(--radius-sm)',
                                    border: '1px solid rgba(220, 38, 38, 0.4)',
                                    backgroundColor: 'transparent',
                                    color: '#dc2626',
                                    cursor: 'pointer'
                                  }}
                                  title="Deactivate account"
                                >
                                  <UserX size={13} /> Deactivate
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleOpenStatusModal(u, 'ACTIVE')}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.25rem',
                                    padding: '0.25rem 0.55rem',
                                    fontSize: '0.75rem',
                                    fontWeight: 600,
                                    borderRadius: 'var(--radius-sm)',
                                    border: '1px solid rgba(5, 150, 105, 0.4)',
                                    backgroundColor: 'transparent',
                                    color: '#059669',
                                    cursor: 'pointer'
                                  }}
                                  title="Activate account"
                                >
                                  <UserCheck size={13} /> Activate
                                </button>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* ================= MODAL 1: CREATE USER ================= */}
          <Modal
            isOpen={isCreateOpen}
            onClose={() => !createSubmitting && setIsCreateOpen(false)}
            title={isAdmin ? 'Create User Account' : 'Enroll New Student'}
            maxWidth="580px"
          >
            <form onSubmit={handleCreateSubmit} noValidate>
              {createError && (
                <div
                  style={{
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid var(--danger)',
                    color: 'var(--danger)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.75rem 1rem',
                    marginBottom: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.8125rem'
                  }}
                >
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                  <span>{createError}</span>
                </div>
              )}

              {/* Role Selection (Admin only) */}
              {isAdmin ? (
                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label className="form-label">Account Role</label>
                  <select
                    className="form-select"
                    value={createFormData.role}
                    onChange={(e) => setCreateFormData({ ...createFormData, role: e.target.value })}
                  >
                    <option value="STUDENT">STUDENT — Examination Participant</option>
                    <option value="FACULTY">FACULTY — Academic Educator</option>
                  </select>
                </div>
              ) : (
                <div
                  style={{
                    padding: '0.5rem 0.75rem',
                    backgroundColor: 'var(--surface-alt)',
                    borderRadius: 'var(--radius-sm)',
                    marginBottom: '1rem',
                    fontSize: '0.8125rem',
                    color: 'var(--text-muted)'
                  }}
                >
                  Role: <strong style={{ color: 'var(--primary)' }}>STUDENT</strong> (scoped to your department: {currentUser?.department})
                </div>
              )}

              {/* Full Name */}
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. John Doe"
                  value={createFormData.name}
                  onChange={(e) => setCreateFormData({ ...createFormData, name: e.target.value })}
                  required
                />
              </div>

              {/* ID Number */}
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">
                  {createFormData.role === 'FACULTY' ? 'Faculty ID Number' : 'Student ID Number'}
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder={createFormData.role === 'FACULTY' ? 'e.g. FAC-2024-001' : 'e.g. 24CS001 or STU-2024-055'}
                  value={createFormData.studentId}
                  onChange={(e) => setCreateFormData({ ...createFormData, studentId: e.target.value })}
                  required
                />
              </div>

              {/* Email Address */}
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Gmail Address</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="e.g. user.name@gmail.com"
                  value={createFormData.email}
                  onChange={(e) => setCreateFormData({ ...createFormData, email: e.target.value })}
                  required
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
                  Must be a valid Gmail address ending with @gmail.com
                </span>
              </div>

              {/* Academic Department */}
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Academic Department</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Computer Science and Engineering"
                  value={createFormData.department}
                  onChange={(e) => setCreateFormData({ ...createFormData, department: e.target.value })}
                  disabled={isFaculty}
                  required
                />
                {isFaculty && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
                    Fixed to faculty's department
                  </span>
                )}
              </div>

              {/* Initial Password */}
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label">Temporary / Initial Password</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="At least 6 characters"
                  value={createFormData.password}
                  onChange={(e) => setCreateFormData({ ...createFormData, password: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateOpen(false)}
                  disabled={createSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={createSubmitting}
                >
                  Create Account
                </Button>
              </div>
            </form>
          </Modal>

          {/* ================= MODAL 2: EDIT USER ================= */}
          <Modal
            isOpen={isEditOpen}
            onClose={() => !editSubmitting && setIsEditOpen(false)}
            title={`Edit Account — ${editUser?.name || 'User'}`}
            maxWidth="540px"
          >
            <form onSubmit={handleEditSubmit} noValidate>
              {editError && (
                <div
                  style={{
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid var(--danger)',
                    color: 'var(--danger)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.75rem 1rem',
                    marginBottom: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.8125rem'
                  }}
                >
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                  <span>{editError}</span>
                </div>
              )}

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Identifier / ID Number</label>
                <input
                  type="text"
                  className="form-input"
                  value={editFormData.studentId}
                  onChange={(e) => setEditFormData({ ...editFormData, studentId: e.target.value })}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Department</label>
                <input
                  type="text"
                  className="form-input"
                  value={editFormData.department}
                  onChange={(e) => setEditFormData({ ...editFormData, department: e.target.value })}
                  required
                />
              </div>

              {isAdmin ? (
                <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                  <label className="form-label">Email Address (Gmail)</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editFormData.email}
                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                    required
                  />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
                    Only administrators are permitted to update account email addresses
                  </span>
                </div>
              ) : (
                <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editFormData.email}
                    disabled
                    style={{ backgroundColor: 'var(--surface-alt)', opacity: 0.8 }}
                  />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
                    Email addresses cannot be changed by faculty
                  </span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditOpen(false)}
                  disabled={editSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={editSubmitting}
                >
                  Save Changes
                </Button>
              </div>
            </form>
          </Modal>

          {/* ================= MODAL 3: STATUS CONFIRMATION ================= */}
          <Modal
            isOpen={isStatusModalOpen}
            onClose={() => !statusSubmitting && setIsStatusModalOpen(false)}
            title={targetNewStatus === 'ACTIVE' ? 'Activate User Account' : 'Deactivate User Account'}
            maxWidth="480px"
          >
            <div>
              {statusModalError && (
                <div
                  style={{
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid var(--danger)',
                    color: 'var(--danger)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.75rem 1rem',
                    marginBottom: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.8125rem'
                  }}
                >
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                  <span>{statusModalError}</span>
                </div>
              )}

              <p style={{ fontSize: '0.875rem', color: 'var(--text-main)', lineHeight: 1.5, marginBottom: '1rem' }}>
                {targetNewStatus === 'ACTIVE' ? (
                  <>
                    Are you sure you want to <strong>activate</strong> the account for{' '}
                    <strong>{statusTargetUser?.name}</strong> ({statusTargetUser?.email})?
                    The user will regain access to sign in and participate.
                  </>
                ) : (
                  <>
                    Are you sure you want to <strong>deactivate</strong> the account for{' '}
                    <strong>{statusTargetUser?.name}</strong> ({statusTargetUser?.email})?
                    The user will immediately be blocked from logging in, and active sessions will be invalidated.
                  </>
                )}
              </p>

              <div
                style={{
                  padding: '0.75rem',
                  backgroundColor: 'var(--surface-alt)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.8rem',
                  color: 'var(--text-muted)',
                  marginBottom: '1.25rem'
                }}
              >
                <div>Role: <strong>{statusTargetUser?.role}</strong></div>
                <div>ID: <strong>{statusTargetUser?.studentId}</strong></div>
                <div>Department: <strong>{statusTargetUser?.department}</strong></div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsStatusModalOpen(false)}
                  disabled={statusSubmitting}
                >
                  Cancel
                </Button>
                <button
                  type="button"
                  onClick={handleConfirmStatusChange}
                  disabled={statusSubmitting}
                  style={{
                    padding: '0.5rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    border: 'none',
                    fontWeight: 600,
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                    color: '#ffffff',
                    backgroundColor: targetNewStatus === 'ACTIVE' ? '#059669' : '#dc2626'
                  }}
                >
                  {statusSubmitting ? 'Updating...' : targetNewStatus === 'ACTIVE' ? 'Confirm Activation' : 'Confirm Deactivation'}
                </button>
              </div>
            </div>
          </Modal>

          {/* ================= MODAL 4: DETAILS INSPECT ================= */}
          <Modal
            isOpen={isDetailsOpen}
            onClose={() => setIsDetailsOpen(false)}
            title={selectedUser ? `${selectedUser.name} — Profile` : 'Account Details'}
            maxWidth="640px"
          >
            {selectedUser && (
              <div>
                <div
                  style={{
                    backgroundColor: 'var(--surface-alt)',
                    padding: '1.25rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border)',
                    marginBottom: '1.5rem',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '1rem'
                  }}
                >
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>
                      Account Name
                    </span>
                    <strong style={{ fontSize: '0.95rem', color: 'var(--text-main)' }}>{selectedUser.name}</strong>
                  </div>

                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>
                      Assigned Role
                    </span>
                    <Badge variant={selectedUser.role === 'ADMIN' ? 'success' : selectedUser.role === 'FACULTY' ? 'warning' : 'primary'}>
                      {selectedUser.role}
                    </Badge>
                  </div>

                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>
                      Account Status
                    </span>
                    <Badge variant={selectedUser.status === 'ACTIVE' ? 'success' : 'danger'}>
                      {selectedUser.status}
                    </Badge>
                  </div>

                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>
                      ID / Identifier
                    </span>
                    <code style={{ fontSize: '0.85rem' }}>{selectedUser.studentId || selectedUser.identifier}</code>
                  </div>

                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>
                      Verified Email
                    </span>
                    <span style={{ fontSize: '0.85rem' }}>{selectedUser.email}</span>
                  </div>

                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>
                      Department
                    </span>
                    <span style={{ fontSize: '0.85rem' }}>{selectedUser.department}</span>
                  </div>

                  {selectedUser.createdAt && (
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>
                        Registration Date
                      </span>
                      <span style={{ fontSize: '0.85rem' }}>{new Date(selectedUser.createdAt).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>

                {/* If STUDENT: Show Exam Assignments */}
                {selectedUser.role === 'STUDENT' && (
                  <div>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <BookOpen size={16} style={{ color: 'var(--primary)' }} />
                      Enrolled Examination Assignments
                    </h4>

                    {loadingAssignments ? (
                      <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        Loading assigned exams...
                      </div>
                    ) : userAssignments.length === 0 ? (
                      <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', backgroundColor: 'var(--surface-alt)', borderRadius: 'var(--radius-md)' }}>
                        No examination assignments found for this candidate.
                      </div>
                    ) : (
                      <div className="table-container" style={{ maxHeight: '250px', overflowY: 'auto' }}>
                        <table className="data-table" style={{ fontSize: '0.8125rem' }}>
                          <thead>
                            <tr>
                              <th>Exam</th>
                              <th>Subject</th>
                              <th>Assigned On</th>
                            </tr>
                          </thead>
                          <tbody>
                            {userAssignments.map((a, idx) => (
                              <tr key={a.id || idx}>
                                <td style={{ fontWeight: 600 }}>{a.examTitle || `Exam #${a.examId}`}</td>
                                <td>{a.subject || 'General'}</td>
                                <td>{a.assignedAt ? new Date(a.assignedAt).toLocaleDateString() : 'N/A'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </Modal>
        </main>
      </div>
    </div>
  );
};
