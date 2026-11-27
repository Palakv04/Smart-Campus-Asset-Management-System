import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { Html5Qrcode } from 'html5-qrcode';
import { useAppState } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { ASSET_DEPARTMENTS, INITIAL_ASSETS } from '../../utils/assetHelpers';
import StatCard from '../../components/common/StatCard';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import DataTable from '../../components/tables/DataTable';

const PAGE_SIZE = 6;

const INITIAL_QR_OVERRIDES = {
  'AST-2041': {
    generatedDate: '2026-11-10',
    lastScanned: 'Today, 10:12 AM',
    qrStatus: 'Generated',
    version: 1,
    history: [
      'Today, 10:12 AM — Verified by Dr. Ananya Kulkarni (Lab 302)',
      '2026-11-18, 02:45 PM — Quarterly audit scan by IT Cell',
    ],
  },
  'AST-2040': {
    generatedDate: '2026-10-22',
    lastScanned: 'Yesterday, 04:10 PM',
    qrStatus: 'Generated',
    version: 1,
    history: [
      'Yesterday, 04:10 PM — Routine check by Admin Desk',
      '2026-10-22, 11:00 AM — Initial QR tag applied',
    ],
  },
  'AST-2039': {
    generatedDate: '2026-09-15',
    lastScanned: '2 days ago',
    qrStatus: 'Generated',
    version: 1,
    history: [
      '2 days ago — Flagged for lamp service by Rajesh Verma',
      '2026-09-15, 09:30 AM — Initial QR tag applied',
    ],
  },
  'AST-2038': {
    generatedDate: '2026-11-02',
    lastScanned: 'Today, 09:05 AM',
    qrStatus: 'Generated',
    version: 1,
    history: ['Today, 09:05 AM — Lab attendance & asset check by Prof. Vikram Nair'],
  },
  'AST-2037': {
    generatedDate: '2026-08-19',
    lastScanned: '5 days ago',
    qrStatus: 'Generated',
    version: 1,
    history: ['5 days ago — Rack inventory scan by IT Cell'],
  },
  'AST-2036': {
    generatedDate: '—',
    lastScanned: 'Never',
    qrStatus: 'Pending',
    version: 1,
    history: ['Awaiting QR label generation or retirement sign-off'],
  },
};

const INITIAL_QR_RECORDS = INITIAL_ASSETS.map((asset) => {
  const override = INITIAL_QR_OVERRIDES[asset.id];
  return {
    id: asset.id,
    name: asset.name,
    dept: asset.dept,
    location: asset.location,
    serial: asset.serial,
    assetStatus: asset.status,
    condition: asset.condition,
    generatedDate: override?.generatedDate || '2026-11-15',
    lastScanned: override?.lastScanned || '3 days ago',
    qrStatus: override?.qrStatus || 'Generated',
    version: override?.version || 1,
    history: override?.history || [`2026-11-15 — QR code generated for ${asset.id}`],
  };
});

function buildQrPayload(record) {
  return JSON.stringify({
    type: 'SMART_CAMPUS_ASSET',
    assetId: record.id,
    serial: record.serial,
    dept: record.dept,
    v: record.version,
  });
}

function parseScannedCode(raw) {
  const text = String(raw || '').trim();
  if (!text) return '';
  try {
    const parsed = JSON.parse(text);
    if (parsed && parsed.assetId) {
      return String(parsed.assetId).trim().toUpperCase();
    }
  } catch {
    // Plain Asset ID text
  }
  return text.toUpperCase();
}

/**
 * QR Code Tracking page recreated from qr_code_tracking.html with real qrcode.react
 * generation/PNG export/print and html5-qrcode camera + manual scanning.
 */
export default function QRTracking() {
  const { globalSearch, assets, logAssetEvent } = useAppState();
  const toast = useToast();

  const [rawQrRecords, setQrRecords] = useState(INITIAL_QR_RECORDS);
  const qrRecords = useMemo(
    () =>
      rawQrRecords.map((r) => {
        const live = assets.find((a) => a.id === r.id);
        return live
          ? {
              ...r,
              name: live.name,
              dept: live.dept,
              location: live.location,
              assetStatus: live.status,
              condition: live.condition,
            }
          : r;
      }),
    [rawQrRecords, assets]
  );
  const [selectedAssetId, setSelectedAssetId] = useState(INITIAL_QR_RECORDS[0].id);
  const [scannedTodayCount, setScannedTodayCount] = useState(145);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraMessage, setCameraMessage] = useState(
    'Camera scanner idle. Click "Start Camera" or enter an Asset ID below.'
  );
  const [manualInput, setManualInput] = useState('');
  const [scanError, setScanError] = useState('');
  const [scanResult, setScanResult] = useState(null);

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [detailsRecordId, setDetailsRecordId] = useState(null);

  const qrCanvasWrapperRef = useRef(null);
  const qrSvgWrapperRef = useRef(null);
  const html5QrRef = useRef(null);

  const selectedRecord = useMemo(
    () => qrRecords.find((r) => r.id === selectedAssetId) || qrRecords[0],
    [qrRecords, selectedAssetId]
  );

  const detailsRecord = useMemo(
    () => qrRecords.find((r) => r.id === detailsRecordId) || null,
    [qrRecords, detailsRecordId]
  );

  const effectiveQuery = (search || globalSearch).trim().toLowerCase();
  const isFiltered = Boolean(effectiveQuery || deptFilter !== 'all' || statusFilter !== 'all');

  const filteredRecords = useMemo(() => {
    return qrRecords.filter((r) => {
      const matchesQuery =
        !effectiveQuery ||
        r.id.toLowerCase().includes(effectiveQuery) ||
        r.name.toLowerCase().includes(effectiveQuery) ||
        r.location.toLowerCase().includes(effectiveQuery);
      const matchesDept = deptFilter === 'all' || r.dept === deptFilter;
      const matchesStatus = statusFilter === 'all' || r.qrStatus === statusFilter;
      return matchesQuery && matchesDept && matchesStatus;
    });
  }, [qrRecords, effectiveQuery, deptFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedRecords = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRecords.slice(start, start + PAGE_SIZE);
  }, [filteredRecords, safePage]);

  const kpis = useMemo(() => {
    const generatedDelta =
      qrRecords.filter((r) => r.qrStatus === 'Generated').length -
      INITIAL_QR_RECORDS.filter((r) => r.qrStatus === 'Generated').length;
    const total = 2450;
    const generated = 2300 + generatedDelta;
    const pending = Math.max(0, total - generated);
    return {
      total,
      generated,
      generatedPct: ((generated / total) * 100).toFixed(1),
      pending,
      pendingPct: ((pending / total) * 100).toFixed(1),
    };
  }, [qrRecords]);

  useEffect(() => {
    return () => {
      if (html5QrRef.current) {
        html5QrRef.current.stop().catch(() => {});
        html5QrRef.current = null;
      }
    };
  }, []);

  const stopCamera = async () => {
    if (html5QrRef.current) {
      try {
        await html5QrRef.current.stop();
        await html5QrRef.current.clear();
      } catch {
        // Ignore stop errors if stream already closed
      }
      html5QrRef.current = null;
    }
    setCameraActive(false);
    setCameraMessage('Camera scanner stopped. Use manual Asset ID below.');
  };

  const handleToggleCamera = async () => {
    if (cameraActive) {
      await stopCamera();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraMessage('Camera API unavailable in this browser. Enter an Asset ID below to scan.');
      toast.warning('Camera unavailable; use manual Asset ID scan.');
      return;
    }

    try {
      setCameraActive(true);
      setCameraMessage('Initializing camera scanner...');
      const scanner = new Html5Qrcode('qr-reader-region');
      html5QrRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 180, height: 180 } },
        (decodedText) => {
          const assetId = parseScannedCode(decodedText);
          setManualInput(assetId);
          performScan(assetId, 'Camera QR scan');
          stopCamera();
        },
        () => {
          // Ignore per-frame decode misses
        }
      );
      setCameraMessage('Camera active — point at an asset QR label.');
    } catch {
      setCameraActive(false);
      html5QrRef.current = null;
      setCameraMessage('Camera permission denied or unavailable. Use manual Asset ID input below.');
      toast.warning('Camera permission unavailable. Use manual Asset ID entry.');
    }
  };

  const performScan = (rawValue, sourceLabel = 'Manual QR scan') => {
    const assetId = parseScannedCode(rawValue);
    setScanError('');
    setScanResult(null);

    if (!assetId) {
      setScanError('Please enter an Asset ID to scan (e.g., AST-2041).');
      return;
    }

    const found = qrRecords.find((r) => r.id.toUpperCase() === assetId);
    if (!found) {
      setScanError(`Invalid QR code: "${assetId}" was not found in the campus registry.`);
      return;
    }

    const updatedRecord = {
      ...found,
      lastScanned: 'Just now',
      history: [`Just now — ${sourceLabel} verified by Super Admin`, ...found.history],
    };

    setQrRecords((prev) => prev.map((r) => (r.id === found.id ? updatedRecord : r)));
    setScannedTodayCount((c) => c + 1);
    setScanResult(updatedRecord);
    logAssetEvent({
      assetId: found.id,
      assetName: found.name,
      type: 'QR Scanned',
      description: `${sourceLabel} verified at ${found.location}.`,
      prevValue: found.lastScanned,
      newValue: `Verified (${found.location})`,
      dept: found.dept,
    });
    toast.success(`Verified ${found.id} (${found.name}).`);
  };

  const regenerateRecord = (assetId, actionLabel = 'Generated') => {
    const target = qrRecords.find((r) => r.id === assetId);
    if (!target) return;

    const today = new Date().toISOString().slice(0, 10);
    setQrRecords((prev) =>
      prev.map((r) =>
        r.id === assetId
          ? {
              ...r,
              version: r.version + 1,
              qrStatus: 'Generated',
              generatedDate: today,
              history: [`Today — QR code ${actionLabel.toLowerCase()} by Super Admin`, ...r.history],
            }
          : r
      )
    );
    logAssetEvent({
      assetId: target.id,
      assetName: target.name,
      type: 'QR Generated',
      description: `QR label ${actionLabel.toLowerCase()} (v${target.version + 1}).`,
      prevValue: `v${target.version}`,
      newValue: `v${target.version + 1}`,
      dept: target.dept,
      date: today,
    });
    toast.success(`${actionLabel} QR code for ${target.id} (${target.name}).`);
  };

  const handleDownloadPng = (record = selectedRecord) => {
    if (!record) return;
    if (record.id !== selectedAssetId) {
      setSelectedAssetId(record.id);
    }
    requestAnimationFrame(() => {
      const canvas = qrCanvasWrapperRef.current?.querySelector('canvas');
      if (!canvas) {
        toast.error('QR canvas not ready yet. Please try again.');
        return;
      }
      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = url;
      link.download = `${record.id}-qr-label.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success(`Downloaded ${record.id}-qr-label.png.`);
    });
  };

  const handlePrintQr = () => {
    if (!selectedRecord) return;
    const svgMarkup = qrSvgWrapperRef.current?.innerHTML || '';
    const win = window.open('', '_blank', 'width=420,height=520');
    if (!win) {
      toast.info(`Print-ready QR label formatted for ${selectedRecord.id}. Allow popups to print.`);
      return;
    }
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>QR Label - ${selectedRecord.id}</title>
          <style>
            body { font-family: Inter, Arial, sans-serif; display: flex; justify-content: center; padding: 24px; }
            .label { border: 2px solid #0F172A; border-radius: 10px; padding: 20px; text-align: center; width: 280px; }
            h2 { margin: 12px 0 4px; font-size: 18px; color: #0F172A; }
            p { margin: 2px 0; font-size: 12px; color: #475569; }
            .id { font-family: monospace; font-weight: 700; font-size: 14px; color: #1D4ED8; margin-top: 8px; }
          </style>
        </head>
        <body>
          <div class="label">
            ${svgMarkup}
            <h2>${selectedRecord.name}</h2>
            <p class="id">${selectedRecord.id}</p>
            <p>${selectedRecord.dept} · ${selectedRecord.location}</p>
            <p>Serial: ${selectedRecord.serial}</p>
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
    toast.success(`Print preview opened for ${selectedRecord.id}.`);
  };

  const clearFilters = () => {
    setSearch('');
    setDeptFilter('all');
    setStatusFilter('all');
    setCurrentPage(1);
  };

  const columns = [
    {
      key: 'qr',
      label: 'QR Preview',
      render: (r) => (
        <div className="w-10 h-10 p-1 rounded bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-center">
          <QRCodeSVG value={buildQrPayload(r)} size={32} fgColor="#0F172A" bgColor="#FFFFFF" />
        </div>
      ),
    },
    {
      key: 'id',
      label: 'Asset ID',
      render: (r) => <span className="font-mono text-mono-sm text-light-on-surface">{r.id}</span>,
    },
    {
      key: 'name',
      label: 'Asset Name',
      render: (r) => <span className="font-title text-title-sm text-light-on-surface">{r.name}</span>,
    },
    {
      key: 'dept',
      label: 'Department',
      render: (r) => (
        <span className="font-body text-body-sm text-light-on-surface-variant">{r.dept}</span>
      ),
    },
    {
      key: 'generatedDate',
      label: 'Generated Date',
      render: (r) => (
        <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
          {r.generatedDate}
        </span>
      ),
    },
    {
      key: 'lastScanned',
      label: 'Last Scanned',
      render: (r) => (
        <span className="font-body text-body-sm text-light-on-surface-variant">{r.lastScanned}</span>
      ),
    },
    {
      key: 'qrStatus',
      label: 'Status',
      render: (r) => (
        <StatusBadge label={r.qrStatus} tone={r.qrStatus === 'Generated' ? 'success' : 'warning'} />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setDetailsRecordId(r.id)}
            aria-label={`View scan history for ${r.id}`}
            className="p-1.5 rounded border border-light-outline-variant text-light-on-surface-variant hover:text-light-primary hover:bg-light-primary-container/30 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              visibility
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedAssetId(r.id);
              regenerateRecord(r.id, 'Regenerated');
            }}
            aria-label={`Regenerate QR for ${r.id}`}
            className="p-1.5 rounded border border-light-outline-variant text-light-on-surface-variant hover:text-light-primary hover:bg-light-primary-container/30 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              refresh
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleDownloadPng(r)}
            aria-label={`Download PNG for ${r.id}`}
            className="p-1.5 rounded border border-light-outline-variant text-light-on-surface-variant hover:text-light-primary hover:bg-light-primary-container/30 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              download
            </span>
          </button>
        </div>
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
            <span className="font-label text-label-md text-light-primary">QR Tracking</span>
          </nav>
          <h2 className="font-headline text-headline-lg text-light-on-surface">QR Code Tracking</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Generate, scan and manage QR codes for campus assets.
          </p>
        </div>
      </section>

      {/* Overview Cards (4 KPIs) */}
      <section aria-label="QR Tracking Overview">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
          <StatCard
            title="Total QR Codes"
            value={kpis.total.toLocaleString()}
            icon="qr_code_2"
            iconTone="primary"
            metaText="All assets"
            metaTone="muted"
          />
          <StatCard
            title="Generated"
            value={kpis.generated.toLocaleString()}
            icon="verified"
            iconTone="success"
            metaText={`${kpis.generatedPct}% active`}
            metaTone="success"
          />
          <StatCard
            title="Scanned Today"
            value={scannedTodayCount.toLocaleString()}
            icon="qr_code_scanner"
            iconTone="info"
            metaText="+18 vs avg"
            metaIcon="trending_up"
            metaTone="primary"
          />
          <StatCard
            title="Pending QR Codes"
            value={kpis.pending.toLocaleString()}
            icon="pending_actions"
            iconTone="warning"
            metaText={`${kpis.pendingPct}% awaiting`}
            metaTone="on-warning"
          />
        </div>
      </section>

      {/* Main Sections: Generate QR Code & Scan QR Code */}
      <section
        aria-label="QR Generator and Scanner"
        className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch"
      >
        {/* Left: Generate QR Code */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    qr_code_2
                  </span>
                </div>
                <div>
                  <h3 className="font-title text-title-md text-light-on-surface">Generate QR Code</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Select an asset to generate its tracking label.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="qr-asset-select"
                className="block font-label text-label-md text-light-on-surface mb-1.5"
              >
                Select Campus Asset
              </label>
              <select
                id="qr-asset-select"
                value={selectedAssetId}
                onChange={(e) => setSelectedAssetId(e.target.value)}
                className="w-full px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-sm font-body text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
              >
                {qrRecords.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id} — {r.name} ({r.dept})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-md bg-light-surface-container-low border border-light-outline-variant">
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                  Asset ID
                </p>
                <p className="font-mono text-mono-sm text-light-on-surface mt-0.5">
                  {selectedRecord.id}
                </p>
              </div>
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                  Asset Name
                </p>
                <p className="font-body text-body-sm text-light-on-surface mt-0.5 truncate">
                  {selectedRecord.name}
                </p>
              </div>
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                  Department
                </p>
                <p className="font-body text-body-sm text-light-on-surface mt-0.5">
                  {selectedRecord.dept}
                </p>
              </div>
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                  Location
                </p>
                <p className="font-body text-body-sm text-light-on-surface mt-0.5">
                  {selectedRecord.location}
                </p>
              </div>
            </div>

            {/* Generated QR Preview Box */}
            <div className="p-4 rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-col sm:flex-row items-center gap-4">
              <div
                ref={qrCanvasWrapperRef}
                className="w-32 h-32 p-2 rounded bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-center shrink-0"
              >
                <QRCodeCanvas
                  value={buildQrPayload(selectedRecord)}
                  size={108}
                  fgColor="#0F172A"
                  bgColor="#FFFFFF"
                  level="M"
                />
              </div>
              <div ref={qrSvgWrapperRef} className="hidden" aria-hidden="true">
                <QRCodeSVG
                  value={buildQrPayload(selectedRecord)}
                  size={160}
                  fgColor="#0F172A"
                  bgColor="#FFFFFF"
                  level="M"
                />
              </div>
              <div className="flex-1 min-w-0 text-center sm:text-left">
                <p className="font-title text-title-sm text-light-on-surface">
                  {selectedRecord.name}
                </p>
                <p className="font-mono text-mono-sm text-light-on-surface-variant mt-0.5">
                  {selectedRecord.id} · {selectedRecord.dept} · {selectedRecord.location}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-2">
                  Ready for thermal label printing or PNG asset tagging (v{selectedRecord.version}).
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-light-outline-variant">
            <button
              type="button"
              onClick={() => regenerateRecord(selectedRecord.id, 'Generated')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-opacity duration-state-change"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                qr_code_2
              </span>
              <span className="font-label text-label-md">Generate QR Code</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadPng(selectedRecord)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change"
            >
              <span
                className="material-symbols-outlined text-[18px] text-light-on-surface-variant"
                aria-hidden="true"
              >
                download
              </span>
              <span className="font-label text-label-md">Download PNG</span>
            </button>
            <button
              type="button"
              onClick={handlePrintQr}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change"
            >
              <span
                className="material-symbols-outlined text-[18px] text-light-on-surface-variant"
                aria-hidden="true"
              >
                print
              </span>
              <span className="font-label text-label-md">Print QR Code</span>
            </button>
          </div>
        </article>

        {/* Right: Scan QR Code */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded bg-info-container text-on-info-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    qr_code_scanner
                  </span>
                </div>
                <div>
                  <h3 className="font-title text-title-md text-light-on-surface">Scan QR Code</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Use device camera or enter an Asset ID manually.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggleCamera}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change shrink-0 whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {cameraActive ? 'videocam_off' : 'videocam'}
                </span>
                <span className="font-label text-label-sm">
                  {cameraActive ? 'Stop Camera' : 'Start Camera'}
                </span>
              </button>
            </div>

            {/* Camera Scanner Viewport */}
            <div className="relative rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-low p-4 flex flex-col items-center justify-center min-h-[140px] text-center overflow-hidden">
              <div
                id="qr-reader-region"
                className={cameraActive ? 'w-full max-w-[260px] mx-auto' : 'hidden'}
              />
              {!cameraActive ? (
                <div className="flex flex-col items-center gap-1.5">
                  <span
                    className="material-symbols-outlined text-[32px] text-light-primary"
                    aria-hidden="true"
                  >
                    center_focus_strong
                  </span>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {cameraMessage}
                  </p>
                </div>
              ) : null}
            </div>

            {/* Manual Asset ID Scan */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                performScan(manualInput, 'Manual QR scan');
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <div className="flex-1">
                <label htmlFor="scan-asset-input" className="sr-only">
                  Manual Asset ID
                </label>
                <input
                  id="scan-asset-input"
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="Enter Asset ID (e.g., AST-2041)"
                  className="w-full px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-sm font-mono text-light-on-surface placeholder:text-light-outline focus:outline-none focus:ring-2 focus:ring-light-primary"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-opacity duration-state-change shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  qr_code_scanner
                </span>
                <span className="font-label text-label-md">Scan QR Code</span>
              </button>
            </form>

            {scanError ? (
              <div
                role="alert"
                className="flex items-center gap-2.5 p-3 rounded-md bg-light-error-container text-light-on-error-container border border-light-error/20"
              >
                <span
                  className="material-symbols-outlined text-[18px] text-light-error shrink-0"
                  aria-hidden="true"
                >
                  error
                </span>
                <p className="font-body text-body-sm">{scanError}</p>
              </div>
            ) : null}

            {scanResult ? (
              <div className="p-3.5 rounded-md bg-success-container/60 border border-success/25 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="material-symbols-outlined text-[18px] text-success" aria-hidden="true">
                      check_circle
                    </span>
                    <p className="font-title text-title-sm text-light-on-surface truncate">
                      {scanResult.id} · {scanResult.name}
                    </p>
                  </div>
                  <StatusBadge label={scanResult.assetStatus} />
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {scanResult.dept} · {scanResult.location} · Condition: {scanResult.condition}
                </p>
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant text-light-on-surface-variant">
            <span className="font-body text-body-sm">
              Quick test IDs:{' '}
              <button
                type="button"
                onClick={() => {
                  setManualInput('AST-2041');
                  performScan('AST-2041', 'Quick scan');
                }}
                className="font-mono text-light-primary hover:underline"
              >
                AST-2041
              </button>
              ,{' '}
              <button
                type="button"
                onClick={() => {
                  setManualInput('AST-2039');
                  performScan('AST-2039', 'Quick scan');
                }}
                className="font-mono text-light-primary hover:underline"
              >
                AST-2039
              </button>
            </span>
            <span className="font-label text-label-sm shrink-0 whitespace-nowrap">
              Live audit log
            </span>
          </div>
        </article>
      </section>

      {/* QR Code Management Table */}
      <section aria-label="QR Code Management Directory">
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <SearchBar
              id="qr-search"
              value={search}
              onChange={(val) => {
                setSearch(val);
                setCurrentPage(1);
              }}
              ariaLabel="Search QR codes by asset ID or name"
              placeholder="Search by asset ID or asset name..."
              className="flex-1 max-w-md"
            />

            <div className="flex flex-wrap items-center gap-2.5">
              <FilterDropdown
                id="qr-dept-filter"
                value={deptFilter}
                onChange={(val) => {
                  setDeptFilter(val);
                  setCurrentPage(1);
                }}
                allLabel="All Departments"
                options={ASSET_DEPARTMENTS}
              />
              <FilterDropdown
                id="qr-status-filter"
                value={statusFilter}
                onChange={(val) => {
                  setStatusFilter(val);
                  setCurrentPage(1);
                }}
                allLabel="All Status"
                options={['Generated', 'Pending']}
              />
              {isFiltered ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-3 py-2 rounded border border-light-outline-variant text-light-primary hover:bg-light-primary-container/30 transition-colors duration-state-change"
                >
                  <span className="font-label text-label-md">Clear Filters</span>
                </button>
              ) : null}
            </div>
          </div>

          {pagedRecords.length === 0 ? (
            <EmptyState
              icon="qr_code_2"
              title="No QR records match your filters"
              description="Try adjusting your search query or clearing active filters."
              actionLabel="Clear Filters"
              onAction={clearFilters}
            />
          ) : (
            <>
              {/* Mobile Card List (< md) */}
              <div className="md:hidden flex flex-col gap-3">
                {pagedRecords.map((r) => (
                  <div
                    key={r.id}
                    className="p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 p-1 rounded bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-center shrink-0">
                          <QRCodeSVG value={buildQrPayload(r)} size={32} fgColor="#0F172A" bgColor="#FFFFFF" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-title text-title-sm text-light-on-surface truncate">
                            {r.name}
                          </p>
                          <p className="font-mono text-mono-sm text-light-on-surface-variant truncate">
                            {r.id} · {r.dept}
                          </p>
                        </div>
                      </div>
                      <StatusBadge
                        label={r.qrStatus}
                        tone={r.qrStatus === 'Generated' ? 'success' : 'warning'}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-body-sm text-light-on-surface-variant pt-1 border-t border-light-outline-variant">
                      <span>Last scanned: {r.lastScanned}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailsRecordId(r.id)}
                          aria-label={`View scan history for ${r.id}`}
                          className="p-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-primary"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            visibility
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => regenerateRecord(r.id, 'Regenerated')}
                          aria-label={`Regenerate QR for ${r.id}`}
                          className="p-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-primary"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            refresh
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop/Tablet Table (>= md) */}
              <div className="hidden md:block">
                <DataTable
                  columns={columns}
                  rows={pagedRecords}
                  minWidthClass="min-w-[820px]"
                  onRowClick={(r) => setDetailsRecordId(r.id)}
                />
              </div>
            </>
          )}

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredRecords.length}
            pageSize={PAGE_SIZE}
            itemLabel="QR records"
            onPageChange={setCurrentPage}
          />
        </article>
      </section>

      {/* Linked Asset Details & Scan History Modal */}
      <Modal
        isOpen={Boolean(detailsRecord)}
        onClose={() => setDetailsRecordId(null)}
        title="Asset & Scan History"
        subtitle={detailsRecord?.id}
        footer={
          <button
            type="button"
            onClick={() => setDetailsRecordId(null)}
            className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors"
          >
            <span className="font-label text-label-md">Close</span>
          </button>
        }
      >
        {detailsRecord ? (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-md bg-light-surface-container-low border border-light-outline-variant">
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                  Asset Name
                </p>
                <p className="font-title text-title-sm text-light-on-surface mt-0.5">
                  {detailsRecord.name}
                </p>
              </div>
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                  Department &amp; Location
                </p>
                <p className="font-body text-body-sm text-light-on-surface mt-0.5">
                  {detailsRecord.dept} · {detailsRecord.location}
                </p>
              </div>
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                  Asset Status
                </p>
                <div className="mt-1">
                  <StatusBadge label={detailsRecord.assetStatus} />
                </div>
              </div>
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                  QR Generated
                </p>
                <p className="font-body text-body-sm text-light-on-surface tabular-nums mt-0.5">
                  {detailsRecord.generatedDate}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
              <p className="font-title text-title-sm text-light-on-surface mb-2">
                Recent Scan History
              </p>
              <ul className="flex flex-col gap-2">
                {detailsRecord.history.map((h, i) => (
                  <li key={`${detailsRecord.id}-hist-${i}`} className="font-body text-body-sm text-light-on-surface-variant">
                    • {h}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
