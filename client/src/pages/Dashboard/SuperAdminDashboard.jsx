import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppState } from '../../context/AppContext';
import WelcomeBanner from '../../components/dashboard/WelcomeBanner';
import CampusZonePulse from '../../components/dashboard/CampusZonePulse';
import DashboardAnalytics from '../../components/dashboard/DashboardAnalytics';
import AiAssistantWidget from '../../components/dashboard/AiAssistantWidget';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';

const KPI_CARDS = [
  {
    title: 'Total Assets',
    value: '1,250',
    icon: 'inventory_2',
    iconTone: 'primary',
    metaText: '+4.2% mo',
    metaIcon: 'trending_up',
    metaTone: 'success',
    path: '/assets',
  },
  {
    title: 'Available Assets',
    value: '780',
    icon: 'check_circle',
    iconTone: 'success',
    metaText: '62.4% ready',
    metaTone: 'on-success',
    path: '/assets',
  },
  {
    title: 'Assigned Assets',
    value: '420',
    icon: 'assignment_turned_in',
    iconTone: 'info',
    metaText: '33.6% active',
    metaTone: 'muted',
    path: '/assignments',
  },
  {
    title: 'Under Maintenance',
    value: '35',
    icon: 'build',
    iconTone: 'warning',
    metaText: '-8.1% mo',
    metaIcon: 'trending_down',
    metaTone: 'on-warning',
    path: '/maintenance',
  },
  {
    title: 'Damaged Assets',
    value: '15',
    icon: 'report_problem',
    iconTone: 'error',
    metaText: '1.2% total',
    metaTone: 'error',
    path: '/assets',
  },
  {
    title: 'Total Users',
    value: '850',
    icon: 'groups',
    iconTone: 'neutral',
    metaText: '18 this term',
    metaIcon: 'add',
    metaTone: 'success',
    path: '/users',
  },
];

const MAINTENANCE_ROWS = [
  {
    id: 'MNT-409',
    assetName: 'Epson EB-X51 Projector',
    department: 'CSE',
    issue: 'Lamp flicker in LH-3',
    priority: 'High',
    status: 'In Progress',
    reportedDate: 'Nov 23, 2026',
    technician: 'R. Karthik',
    notes: 'Replacement projector lamp ordered; temporary brightness calibration applied.',
  },
  {
    id: 'MNT-408',
    assetName: 'Tektronix TBS1052C Scope',
    department: 'ECE',
    issue: 'Channel 2 calibration',
    priority: 'Medium',
    status: 'Scheduled',
    reportedDate: 'Nov 22, 2026',
    technician: 'S. Nair',
    notes: 'Scheduled for Electronics Instrumentation Lab bench check on Nov 26.',
  },
  {
    id: 'MNT-407',
    assetName: 'Daikin Split AC 2.0T',
    department: 'MECH',
    issue: 'Coolant refill required',
    priority: 'Low',
    status: 'Resolved',
    reportedDate: 'Nov 20, 2026',
    technician: 'A. Sharma',
    notes: 'Refrigerant pressure restored and CAD Lab cooling verified.',
  },
  {
    id: 'MNT-406',
    assetName: 'Cisco Catalyst 2960 Switch',
    department: 'IT Cell',
    issue: 'Port 14 link drop',
    priority: 'High',
    status: 'Pending',
    reportedDate: 'Nov 24, 2026',
    technician: 'Unassigned',
    notes: 'Intermittent packet loss reported from Server Rack B.',
  },
];

const RECENT_NOTICES = [
  {
    id: 'NTC-101',
    title: 'End-Semester Lab Asset Audit',
    badge: 'Urgent',
    badgeTone: 'error',
    summary: 'All department lab coordinators must verify QR asset tags before Nov 30.',
    published: 'Nov 22, 2026',
    expires: 'Nov 30, 2026',
    audience: 'Department Admins & Lab Coordinators',
  },
  {
    id: 'NTC-102',
    title: 'Annual Tech Symposium 2026',
    badge: 'Event',
    badgeTone: 'info',
    summary: 'Main Auditorium & CSE Seminar Hall reserved for B.Tech project expo.',
    published: 'Nov 20, 2026',
    expires: 'Dec 05, 2026',
    audience: 'All Campus (Faculty & Students)',
  },
  {
    id: 'NTC-103',
    title: 'Campus Wi-Fi Firmware Upgrade',
    badge: 'High',
    badgeTone: 'warning',
    summary: 'Scheduled downtime in Block B on Sunday from 02:00 AM to 04:00 AM.',
    published: 'Nov 23, 2026',
    expires: 'Nov 29, 2026',
    audience: 'Block B Departments & Hostels',
  },
];

const RECENT_ASSETS = [
  {
    id: 'AST-1250',
    name: 'Dell Latitude 5540 Laptop',
    category: 'Computing',
    department: 'CSE',
    location: 'AI & ML Lab, 304',
    status: 'Available',
    brandModel: 'Dell Latitude 5540 (i7 / 16GB / 512GB SSD)',
    condition: 'Excellent',
  },
  {
    id: 'AST-1249',
    name: 'Samsung 65" Smart Signage',
    category: 'Display Screen',
    department: 'Admin Block',
    location: 'Main Foyer Lobby',
    status: 'Assigned',
    brandModel: 'Samsung QM65C UHD Digital Signage',
    condition: 'Good',
  },
  {
    id: 'AST-1248',
    name: 'Keysight Digital Multimeter',
    category: 'Lab Instrument',
    department: 'EEE',
    location: 'Power Systems Lab',
    status: 'Available',
    brandModel: 'Keysight 34461A Truevolt 6.5-Digit',
    condition: 'Excellent',
  },
  {
    id: 'AST-1247',
    name: 'HP LaserJet Enterprise M406',
    category: 'Peripheral',
    department: 'ECE',
    location: 'Faculty Room 202',
    status: 'Maintenance',
    brandModel: 'HP LaserJet M406dn Network Printer',
    condition: 'Fair',
  },
];

/**
 * Super Admin Dashboard accurately recreating the Stitch design with interactive views.
 */
export default function SuperAdminDashboard() {
  const navigate = useNavigate();
  const { globalSearch, setGlobalSearch } = useAppState();
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [selectedAsset, setSelectedAsset] = useState(null);

  const normalizedQuery = globalSearch.trim().toLowerCase();

  const filteredMaintenance = useMemo(() => {
    if (!normalizedQuery) return MAINTENANCE_ROWS;
    return MAINTENANCE_ROWS.filter((row) =>
      [row.id, row.assetName, row.department, row.issue, row.priority, row.status]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredAssets = useMemo(() => {
    if (!normalizedQuery) return RECENT_ASSETS;
    return RECENT_ASSETS.filter((row) =>
      [row.id, row.name, row.category, row.department, row.location, row.status]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredNotices = useMemo(() => {
    if (!normalizedQuery) return RECENT_NOTICES;
    return RECENT_NOTICES.filter((n) =>
      [n.title, n.summary, n.badge].join(' ').toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const maintenanceColumns = [
    {
      key: 'id',
      label: 'Request ID',
      render: (row) => (
        <span className="font-mono text-mono-sm text-light-on-surface">{row.id}</span>
      ),
    },
    {
      key: 'assetName',
      label: 'Asset Name',
      render: (row) => (
        <span className="font-title text-title-sm text-light-on-surface">{row.assetName}</span>
      ),
    },
    {
      key: 'department',
      label: 'Department',
      render: (row) => (
        <span className="font-body text-body-sm text-light-on-surface-variant">{row.department}</span>
      ),
    },
    {
      key: 'issue',
      label: 'Issue',
      render: (row) => (
        <span className="font-body text-body-sm text-light-on-surface-variant">{row.issue}</span>
      ),
    },
    {
      key: 'priority',
      label: 'Priority',
      render: (row) => <StatusBadge label={row.priority} />,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge label={row.status} />,
    },
    {
      key: 'action',
      label: 'Action',
      align: 'right',
      render: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedTicket(row);
          }}
          className="inline-flex items-center px-2.5 py-1 rounded border border-light-outline-variant text-light-primary hover:bg-light-primary-container/40 transition-colors duration-state-change ease-state-change"
        >
          <span className="font-label text-label-md">View Details</span>
        </button>
      ),
    },
  ];

  const recentAssetColumns = [
    {
      key: 'id',
      label: 'Asset ID',
      render: (row) => (
        <span className="font-mono text-mono-sm text-light-on-surface">{row.id}</span>
      ),
    },
    {
      key: 'name',
      label: 'Asset Name',
      render: (row) => (
        <span className="font-title text-title-sm text-light-on-surface">{row.name}</span>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (row) => (
        <span className="font-body text-body-sm text-light-on-surface-variant">{row.category}</span>
      ),
    },
    {
      key: 'department',
      label: 'Department',
      render: (row) => (
        <span className="font-body text-body-sm text-light-on-surface-variant">{row.department}</span>
      ),
    },
    {
      key: 'location',
      label: 'Location',
      render: (row) => (
        <span className="font-body text-body-sm text-light-on-surface-variant">{row.location}</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge label={row.status} />,
    },
  ];

  return (
    <>
      <WelcomeBanner />

      {/* Statistics Cards (6 KPIs) */}
      <section aria-label="Campus Key Metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-gutter-md items-stretch">
          {KPI_CARDS.map((card) => (
            <StatCard
              key={card.title}
              title={card.title}
              value={card.value}
              icon={card.icon}
              iconTone={card.iconTone}
              metaText={card.metaText}
              metaIcon={card.metaIcon}
              metaTone={card.metaTone}
              onClick={() => navigate(card.path)}
            />
          ))}
        </div>
      </section>

      <CampusZonePulse />

      <DashboardAnalytics />

      {/* Maintenance Overview (Full Width) */}
      <section aria-label="Maintenance Overview">
        <article className="bg-light-surface-container-lowest border border-light-outline-variant/90 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200 ease-out flex flex-col gap-4">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-warning-container/70 text-on-warning-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  build_circle
                </span>
              </div>
              <div>
                <h3 className="font-title text-title-lg text-light-on-surface">
                  Maintenance Overview
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Recent service tickets and repair requests
                </p>
              </div>
            </div>
            <Link
              to="/maintenance"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-light-outline-variant text-light-primary hover:bg-light-primary-container/30 transition-colors whitespace-nowrap shrink-0"
            >
              <span className="font-label text-label-md">View All</span>
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
          </header>

          <DataTable
            columns={maintenanceColumns}
            rows={filteredMaintenance}
            onRowClick={(row) => setSelectedTicket(row)}
            emptyState={{
              icon: 'build',
              title: 'No matching service requests',
              description: `No maintenance tickets matched "${globalSearch}".`,
              actionLabel: 'Clear Search',
              onAction: () => setGlobalSearch(''),
            }}
          />
        </article>
      </section>

      {/* Notice Board Overview & AI Campus Assistant */}
      <section
        aria-label="Notice Board and AI Assistant"
        className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-stretch"
      >
        <article className="xl:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant/90 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200 ease-out flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-light-primary-container/70 text-light-on-primary-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    campaign
                  </span>
                </div>
                <div>
                  <h3 className="font-title text-title-lg text-light-on-surface">
                    Notice Board Overview
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                    Published notices &amp; upcoming events
                  </p>
                </div>
              </div>
              <Link
                to="/notices"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-light-outline-variant text-light-primary hover:bg-light-primary-container/30 transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
              >
                <span className="font-label text-label-md">View All</span>
              </Link>
            </header>

            <div className="flex flex-col gap-3">
              {filteredNotices.map((notice) => {
                const leftAccent =
                  notice.badgeTone === 'error'
                    ? 'border-l-red-500'
                    : notice.badgeTone === 'warning'
                    ? 'border-l-amber-500'
                    : 'border-l-sky-500';
                return (
                  <button
                    key={notice.id}
                    type="button"
                    onClick={() => setSelectedNotice(notice)}
                    className={`text-left p-3.5 rounded-xl bg-light-surface-container-low/80 border border-light-outline-variant border-l-4 ${leftAccent} hover:border-light-primary/40 hover:bg-light-surface-container-lowest hover:shadow-sm transition-all duration-state-change flex flex-col gap-2`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-title text-title-sm text-light-on-surface">
                        {notice.title}
                      </h4>
                      <StatusBadge label={notice.badge} tone={notice.badgeTone} />
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {notice.summary}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-light-outline pt-1">
                      <span className="font-label text-label-sm">Published: {notice.published}</span>
                      <span className="font-label text-label-sm">Expires: {notice.expires}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </article>

        <AiAssistantWidget />
      </section>

      {/* Recent Assets Table (Full Width) */}
      <section aria-label="Recent Assets">
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 shadow-sm hover:shadow-md transition-shadow duration-state-change ease-state-change flex flex-col gap-4">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-title text-title-lg text-light-on-surface">Recent Assets</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Latest equipment registered into the campus inventory
              </p>
            </div>
            <Link
              to="/assets"
              className="inline-flex items-center gap-1 text-light-primary hover:underline whitespace-nowrap shrink-0"
            >
              <span className="font-label text-label-lg">View Inventory</span>
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
          </header>

          <DataTable
            columns={recentAssetColumns}
            rows={filteredAssets}
            onRowClick={(row) => setSelectedAsset(row)}
            emptyState={{
              icon: 'inventory_2',
              title: 'No matching assets',
              description: `No recently registered assets matched "${globalSearch}".`,
              actionLabel: 'Clear Search',
              onAction: () => setGlobalSearch(''),
            }}
          />
        </article>
      </section>

      {/* Maintenance Ticket Details Modal */}
      <Modal
        isOpen={Boolean(selectedTicket)}
        onClose={() => setSelectedTicket(null)}
        title={selectedTicket ? `${selectedTicket.id} — ${selectedTicket.assetName}` : ''}
        subtitle={selectedTicket ? `Department: ${selectedTicket.department}` : ''}
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelectedTicket(null)}
              className="px-4 py-2 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container transition-colors"
            >
              <span className="font-label text-label-md">Close</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedTicket(null);
                navigate('/maintenance');
              }}
              className="px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary/90 transition-colors"
            >
              <span className="font-label text-label-md">Manage in Maintenance</span>
            </button>
          </>
        }
      >
        {selectedTicket ? (
          <div className="flex flex-col gap-3 text-body-sm">
            <div className="flex items-center gap-2">
              <StatusBadge label={selectedTicket.priority} />
              <StatusBadge label={selectedTicket.status} />
            </div>
            <div className="grid grid-cols-2 gap-3 p-3 rounded bg-light-surface-container-low border border-light-outline-variant">
              <div>
                <p className="font-label text-label-sm text-light-outline">Reported Date</p>
                <p className="font-body text-body-sm text-light-on-surface mt-0.5">
                  {selectedTicket.reportedDate}
                </p>
              </div>
              <div>
                <p className="font-label text-label-sm text-light-outline">Assigned Technician</p>
                <p className="font-body text-body-sm text-light-on-surface mt-0.5">
                  {selectedTicket.technician}
                </p>
              </div>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-outline">Issue Description</p>
              <p className="font-title text-title-sm text-light-on-surface mt-0.5">
                {selectedTicket.issue}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                {selectedTicket.notes}
              </p>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Notice Preview Modal */}
      <Modal
        isOpen={Boolean(selectedNotice)}
        onClose={() => setSelectedNotice(null)}
        title={selectedNotice?.title || ''}
        subtitle={selectedNotice ? `Audience: ${selectedNotice.audience}` : ''}
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelectedNotice(null)}
              className="px-4 py-2 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container"
            >
              <span className="font-label text-label-md">Close</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedNotice(null);
                navigate('/notices');
              }}
              className="px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary/90"
            >
              <span className="font-label text-label-md">Open Notice Management</span>
            </button>
          </>
        }
      >
        {selectedNotice ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <StatusBadge label={selectedNotice.badge} tone={selectedNotice.badgeTone} />
              <span className="font-mono text-mono-sm text-light-outline">{selectedNotice.id}</span>
            </div>
            <p className="font-body text-body-md text-light-on-surface">{selectedNotice.summary}</p>
            <div className="flex items-center justify-between text-label-sm text-light-outline pt-2 border-t border-light-outline-variant">
              <span>Published: {selectedNotice.published}</span>
              <span>Expires: {selectedNotice.expires}</span>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Asset Quick Preview Modal */}
      <Modal
        isOpen={Boolean(selectedAsset)}
        onClose={() => setSelectedAsset(null)}
        title={selectedAsset ? `${selectedAsset.id} — ${selectedAsset.name}` : ''}
        subtitle={selectedAsset?.brandModel}
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelectedAsset(null)}
              className="px-4 py-2 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container"
            >
              <span className="font-label text-label-md">Close</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedAsset(null);
                navigate('/assets');
              }}
              className="px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary/90"
            >
              <span className="font-label text-label-md">View in Asset Inventory</span>
            </button>
          </>
        }
      >
        {selectedAsset ? (
          <div className="grid grid-cols-2 gap-3 text-body-sm">
            <div>
              <p className="font-label text-label-sm text-light-outline">Category</p>
              <p className="font-body text-light-on-surface mt-0.5">{selectedAsset.category}</p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-outline">Department</p>
              <p className="font-body text-light-on-surface mt-0.5">{selectedAsset.department}</p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-outline">Location</p>
              <p className="font-body text-light-on-surface mt-0.5">{selectedAsset.location}</p>
            </div>
            <div>
              <p className="font-label text-label-sm text-light-outline">Status / Condition</p>
              <div className="flex items-center gap-2 mt-1">
                <StatusBadge label={selectedAsset.status} />
                <span className="text-body-sm text-light-on-surface-variant">
                  {selectedAsset.condition}
                </span>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
