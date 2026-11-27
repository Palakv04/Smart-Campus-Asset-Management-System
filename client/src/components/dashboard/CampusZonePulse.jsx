import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const CAMPUS_ZONES = [
  {
    code: 'CSE',
    name: 'Computer Science & AI',
    assets: 340,
    utilization: 88,
    status: '1 Ticket',
    healthy: false,
    highlight: 'AI & ML Lab 304',
  },
  {
    code: 'ECE',
    name: 'Electronics & Comm.',
    assets: 245,
    utilization: 79,
    status: '1 Ticket',
    healthy: false,
    highlight: 'VLSI Bench 102',
  },
  {
    code: 'MECH',
    name: 'Mechanical & CAD',
    assets: 210,
    utilization: 74,
    status: 'Optimal',
    healthy: true,
    highlight: 'CAD Studio 2',
  },
  {
    code: 'EEE',
    name: 'Electrical & Power',
    assets: 185,
    utilization: 81,
    status: 'Optimal',
    healthy: true,
    highlight: 'Power Systems Lab',
  },
  {
    code: 'CIVIL',
    name: 'Civil & Structural',
    assets: 140,
    utilization: 69,
    status: 'Optimal',
    healthy: true,
    highlight: 'Survey Lab',
  },
  {
    code: 'ADMIN',
    name: 'Admin & IT Cell',
    assets: 130,
    utilization: 92,
    status: '1 Ticket',
    healthy: false,
    highlight: 'Server Rack B',
  },
];

/**
 * Interactive Smart Campus zone telemetry strip showing live block utilization and health.
 */
export default function CampusZonePulse() {
  const navigate = useNavigate();
  const [selectedCode, setSelectedCode] = useState('CSE');

  const activeZone = CAMPUS_ZONES.find((z) => z.code === selectedCode) || CAMPUS_ZONES[0];

  return (
    <section
      aria-label="Campus Block Telemetry"
      className="bg-light-surface-container-lowest border border-light-outline-variant/90 rounded-xl p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600/15 to-indigo-600/15 text-light-primary ring-1 ring-light-primary/20 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              hub
            </span>
          </div>
          <div>
            <h3 className="font-title text-title-lg text-light-on-surface">
              Campus Zone Telemetry
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Live block-wise asset utilization &amp; operational health
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant font-label text-label-sm text-light-on-surface-variant">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Focus: <strong className="text-light-on-surface">{activeZone.highlight}</strong>
          </span>
          <button
            type="button"
            onClick={() => navigate('/departments')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-light-outline-variant text-light-primary hover:bg-light-primary-container/30 transition-colors font-label text-label-md"
          >
            <span>Departments</span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {CAMPUS_ZONES.map((zone) => {
          const isSelected = zone.code === selectedCode;
          return (
            <button
              key={zone.code}
              type="button"
              onClick={() => setSelectedCode(zone.code)}
              className={`text-left p-3.5 rounded-xl border transition-all duration-200 flex flex-col gap-2.5 ${
                isSelected
                  ? 'bg-gradient-to-br from-blue-50 to-indigo-50/70 border-light-primary shadow-sm ring-1 ring-light-primary/20'
                  : 'bg-light-surface-container-low/70 border-light-outline-variant hover:border-light-primary/40 hover:bg-light-surface-container-lowest'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-sidebar text-on-sidebar">
                  {zone.code}
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-label text-[11px] ${
                    zone.healthy ? 'text-success' : 'text-warning'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      zone.healthy ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
                    }`}
                  />
                  {zone.status}
                </span>
              </div>

              <div>
                <p className="font-title text-title-sm text-light-on-surface truncate">
                  {zone.name}
                </p>
                <p className="font-body text-[11px] text-light-on-surface-variant mt-0.5">
                  {zone.assets} tracked assets
                </p>
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-light-outline">Utilization</span>
                  <span className="font-label font-semibold text-light-on-surface tabular-nums">
                    {zone.utilization}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-light-surface-container-high overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isSelected
                        ? 'bg-gradient-to-r from-blue-600 to-indigo-600'
                        : 'bg-light-primary/75'
                    }`}
                    style={{ width: `${zone.utilization}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
