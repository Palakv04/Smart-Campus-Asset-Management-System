import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { exportToCsv } from '../../utils/exportCsv';
import { INITIAL_USERS } from '../../utils/userHelpers';
import StatCard from '../../components/common/StatCard';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import DataTable from '../../components/tables/DataTable';
import UserFormModal from '../../components/modals/UserFormModal';
import UserDetailsModal from '../../components/modals/UserDetailsModal';

const ROLE_TONES = {
  Admin: 'primary',
  Faculty: 'primary',
  'Lab Staff': 'info',
  Student: 'neutral',
};

const AVATAR_TONES = {
  Admin: 'bg-light-primary text-light-on-primary',
  Faculty: 'bg-light-primary-container text-light-on-primary-container',
  'Lab Staff': 'bg-info-container text-on-info-container',
  Student: 'bg-light-secondary-container text-light-on-secondary-container',
};

function getInitials(name) {
  const parts = String(name || '')
    .replace(/^(Dr\.|Prof\.)\s+/i, '')
    .trim()
    .split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return (parts[0] || 'U').slice(0, 2).toUpperCase();
}

const PAGE_SIZE = 6;

/**
 * User Management module accurately recreated from user_management.html.
 */
export default function UserManagement() {
  const { globalSearch } = useAppState();
  const toast = useToast();

  const [users, setUsers] = useState(INITIAL_USERS);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [detailsUser, setDetailsUser] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const effectiveQuery = (search || globalSearch).trim().toLowerCase();

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesQuery =
        !effectiveQuery ||
        [u.id, u.name, u.email, u.role, u.department, u.status]
          .join(' ')
          .toLowerCase()
          .includes(effectiveQuery);
      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      const matchesDept = deptFilter === 'all' || u.department === deptFilter;
      const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
      return matchesQuery && matchesRole && matchesDept && matchesStatus;
    });
  }, [users, effectiveQuery, roleFilter, deptFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedUsers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredUsers.slice(start, start + PAGE_SIZE);
  }, [filteredUsers, safePage]);

  const stats = useMemo(() => {
    const delta = users.length - INITIAL_USERS.length;
    const totalCount = 850 + delta;
    const activeDelta =
      users.filter((u) => u.status === 'Active').length -
      INITIAL_USERS.filter((u) => u.status === 'Active').length;
    const activeCount = 790 + activeDelta;
    const activePct = totalCount > 0 ? ((activeCount / totalCount) * 100).toFixed(1) : '0.0';
    const facultyDelta =
      users.filter((u) => u.role === 'Faculty').length -
      INITIAL_USERS.filter((u) => u.role === 'Faculty').length;
    const facultyCount = 120 + facultyDelta;
    const studentDelta =
      users.filter((u) => u.role === 'Student').length -
      INITIAL_USERS.filter((u) => u.role === 'Student').length;
    const studentCount = 700 + studentDelta;
    const studentPct = totalCount > 0 ? ((studentCount / totalCount) * 100).toFixed(1) : '0.0';

    return {
      totalCount,
      activeCount,
      activePct,
      facultyCount,
      studentCount,
      studentPct,
    };
  }, [users]);

  const handleOpenCreate = () => {
    setEditingUser(null);
    setFormOpen(true);
  };

  const handleSubmitForm = (formData) => {
    if (editingUser) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === editingUser.id
            ? {
                ...u,
                ...formData,
                initials: getInitials(formData.name),
                roleTone: ROLE_TONES[formData.role] || 'neutral',
                avatarTone: AVATAR_TONES[formData.role] || AVATAR_TONES.Student,
              }
            : u
        )
      );
      toast.success(`Updated user ${formData.name}.`);
    } else {
      const nextNum =
        users.reduce((max, u) => {
          const n = Number(u.id.replace(/\D/g, '')) || 1000;
          return Math.max(max, n);
        }, 1042) + 1;
      const newUser = {
        id: `USR-${nextNum}`,
        initials: getInitials(formData.name),
        avatarTone: AVATAR_TONES[formData.role] || AVATAR_TONES.Student,
        roleTone: ROLE_TONES[formData.role] || 'neutral',
        ...formData,
      };
      setUsers((prev) => [newUser, ...prev]);
      setCurrentPage(1);
      toast.success(`Added user ${newUser.name} (${newUser.id}).`);
    }
    setFormOpen(false);
    setEditingUser(null);
  };

  const handleToggleStatus = (user) => {
    const nextStatus = user.status === 'Active' ? 'Inactive' : 'Active';
    setUsers((prev) =>
      prev.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u))
    );
    setDetailsUser((prev) => (prev && prev.id === user.id ? { ...prev, status: nextStatus } : prev));
    toast.info(`${user.name} marked as ${nextStatus}.`);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
    if (detailsUser?.id === deleteTarget.id) setDetailsUser(null);
    toast.success(`Removed user ${deleteTarget.name} (${deleteTarget.id}).`);
    setDeleteTarget(null);
  };

  const handleExportCsv = () => {
    exportToCsv({
      filename: 'campus-users.csv',
      headers: [
        { key: 'id', label: 'User ID' },
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'role', label: 'Role' },
        { key: 'department', label: 'Department' },
        { key: 'assignedAssets', label: 'Assigned Assets' },
        { key: 'status', label: 'Status' },
      ],
      rows: filteredUsers,
    });
    toast.success(`Exported ${filteredUsers.length} user records to CSV.`);
  };

  const columns = [
    {
      key: 'id',
      label: 'User ID',
      render: (row) => (
        <span className="font-mono text-mono-sm text-light-on-surface">{row.id}</span>
      ),
    },
    {
      key: 'name',
      label: 'Name & Email',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${row.avatarTone}`}
          >
            <span className="font-label text-label-sm">{row.initials}</span>
          </div>
          <div>
            <p className="font-title text-title-sm text-light-on-surface">{row.name}</p>
            <p className="font-body text-body-sm text-light-on-surface-variant">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (row) => <StatusBadge label={row.role} tone={row.roleTone} />,
    },
    {
      key: 'department',
      label: 'Department',
      render: (row) => (
        <span className="font-body text-body-sm text-light-on-surface-variant">
          {row.department}
        </span>
      ),
    },
    {
      key: 'assignedAssets',
      label: 'Assigned Assets',
      render: (row) => (
        <span className="font-body text-body-sm text-light-on-surface tabular-nums">
          {row.assignedAssets} {row.assignedAssets === 1 ? 'asset' : 'assets'}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge label={row.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setDetailsUser(row);
          }}
          className="inline-flex items-center px-2.5 py-1 rounded border border-light-outline-variant text-light-primary hover:bg-light-primary-container/40 transition-colors duration-state-change ease-state-change"
        >
          <span className="font-label text-label-md">Manage</span>
        </button>
      ),
    },
  ];

  return (
    <>
      {/* Page Header */}
      <section
        aria-label="Page Header"
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div className="flex flex-col gap-1">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-light-on-surface-variant">
            <Link to="/" className="hover:text-light-primary transition-colors duration-state-change">
              <span className="font-label text-label-md">Dashboard</span>
            </Link>
            <span className="font-label text-label-md text-light-outline">/</span>
            <span className="font-label text-label-md text-light-primary">User Management</span>
          </nav>
          <h2 className="font-headline text-headline-lg text-light-on-surface">User Management</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Manage and monitor all registered campus users.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-gutter-sm px-4 py-2.5 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change ease-state-change"
          >
            <span
              className="material-symbols-outlined text-[18px] text-light-on-surface-variant"
              aria-hidden="true"
            >
              download
            </span>
            <span className="font-label text-label-lg">Export Users</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center justify-center gap-gutter-sm px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span className="font-label text-label-lg">Add New User</span>
          </button>
        </div>
      </section>

      {/* Statistics Cards (4 KPIs) */}
      <section aria-label="User Statistics">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
          <StatCard
            title="Total Users"
            value={stats.totalCount.toLocaleString()}
            icon="groups"
            iconTone="primary"
            metaText="+18 this term"
            metaIcon="trending_up"
            metaTone="success"
          />
          <StatCard
            title="Active Users"
            value={stats.activeCount.toLocaleString()}
            icon="verified_user"
            iconTone="success"
            metaText={`${stats.activePct}% active`}
            metaTone="on-success"
          />
          <StatCard
            title="Faculty Members"
            value={stats.facultyCount.toLocaleString()}
            icon="badge"
            iconTone="info"
            metaText="4 this year"
            metaIcon="add"
            metaTone="muted"
          />
          <StatCard
            title="Students"
            value={stats.studentCount.toLocaleString()}
            icon="school"
            iconTone="neutral"
            metaText={`${stats.studentPct}% of total`}
            metaTone="muted"
          />
        </div>
      </section>

      {/* User Directory & Role Filters */}
      <section aria-label="Registered Campus Users">
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-4">
          {/* Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <SearchBar
              id="user-search"
              value={search}
              onChange={(val) => {
                setSearch(val);
                setCurrentPage(1);
              }}
              ariaLabel="Filter users by name, ID, or email"
              placeholder="Search by name, email, or user ID..."
              className="flex-1 max-w-md"
            />

            <div className="flex flex-wrap items-center gap-2.5">
              <FilterDropdown
                id="role-filter"
                value={roleFilter}
                onChange={(val) => {
                  setRoleFilter(val);
                  setCurrentPage(1);
                }}
                allLabel="All Roles"
                options={['Admin', 'Faculty', 'Lab Staff', 'Student']}
              />
              <FilterDropdown
                id="dept-filter"
                value={deptFilter}
                onChange={(val) => {
                  setDeptFilter(val);
                  setCurrentPage(1);
                }}
                allLabel="All Departments"
                options={['CSE', 'ECE', 'MECH', 'EEE', 'IT Cell']}
              />
              <FilterDropdown
                id="status-filter"
                value={statusFilter}
                onChange={(val) => {
                  setStatusFilter(val);
                  setCurrentPage(1);
                }}
                allLabel="All Status"
                options={['Active', 'Pending', 'Inactive']}
              />
            </div>
          </div>

          <DataTable
            columns={columns}
            rows={pagedUsers}
            minWidthClass="min-w-[820px]"
            onRowClick={(row) => setDetailsUser(row)}
            emptyState={{
              icon: 'group_off',
              title: 'No matching users',
              description: 'Try clearing your search or filter selections.',
              actionLabel: 'Reset Filters',
              onAction: () => {
                setSearch('');
                setRoleFilter('all');
                setDeptFilter('all');
                setStatusFilter('all');
              },
            }}
          />

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredUsers.length}
            pageSize={PAGE_SIZE}
            itemLabel="registered users"
            onPageChange={setCurrentPage}
          />
        </article>
      </section>

      <UserFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingUser(null);
        }}
        onSubmit={handleSubmitForm}
        initialUser={editingUser}
      />

      <UserDetailsModal
        user={detailsUser}
        onClose={() => setDetailsUser(null)}
        onEdit={(u) => {
          setDetailsUser(null);
          setEditingUser(u);
          setFormOpen(true);
        }}
        onToggleStatus={handleToggleStatus}
        onDelete={(u) => setDeleteTarget(u)}
      />

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete User Account"
        message={
          deleteTarget
            ? `Are you sure you want to remove ${deleteTarget.name} (${deleteTarget.id})?`
            : ''
        }
        confirmLabel="Delete User"
        variant="danger"
      />
    </>
  );
}
