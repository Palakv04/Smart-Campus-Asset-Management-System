import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const STATUS_CHART_DATA = [
  { name: 'Available', value: 780, legendText: '780 (62%)', color: '#15803D', dotClass: 'bg-success' },
  { name: 'Assigned', value: 420, legendText: '420 (34%)', color: '#1D4ED8', dotClass: 'bg-light-primary' },
  { name: 'Maint.', value: 35, legendText: '35 (2.8%)', color: '#B45309', dotClass: 'bg-warning' },
  { name: 'Damaged', value: 15, legendText: '15 (1.2%)', color: '#B91C1C', dotClass: 'bg-light-error' },
];

const DEPT_CHART_DATA = [
  { dept: 'CSE', count: 340, opacity: 1 },
  { dept: 'ECE', count: 245, opacity: 0.85 },
  { dept: 'MECH', count: 210, opacity: 0.75 },
  { dept: 'EEE', count: 185, opacity: 0.65 },
  { dept: 'CIVIL', count: 140, opacity: 0.55 },
  { dept: 'Admin', count: 130, opacity: 0.45 },
];

const EXPENDITURE_DATA = [
  { month: 'Jun', spend: 29000, shortLabel: '₹29k' },
  { month: 'Jul', spend: 37000, shortLabel: '₹37k' },
  { month: 'Aug', spend: 24000, shortLabel: '₹24k' },
  { month: 'Sep', spend: 48000, shortLabel: '₹48k' },
  { month: 'Oct', spend: 35000, shortLabel: '₹35k' },
  { month: 'Nov', spend: 43200, shortLabel: '₹43.2k' },
];

const TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #E2E8F0',
  borderRadius: '8px',
  fontSize: '12px',
  color: '#0F172A',
  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
};

/**
 * Three-column analytics visualizations matching the Super Admin Dashboard Stitch design.
 */
export default function DashboardAnalytics() {
  return (
    <section aria-label="Asset Analytics">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-stretch">
        {/* Chart 1: Donut Chart - Asset Distribution by Status */}
        <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant/90 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200 ease-out flex flex-col justify-between gap-4">
          <header className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-title text-title-lg text-light-on-surface">
                Asset Status Distribution
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                1,250 total tracked campus assets
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-success-container/70 text-on-success-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                donut_large
              </span>
            </div>
          </header>

          <div className="flex items-center justify-center py-2">
            <div className="relative w-44 h-44">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={STATUS_CHART_DATA}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={76}
                    startAngle={90}
                    endAngle={-270}
                    strokeWidth={0}
                    isAnimationActive={false}
                  >
                    {STATUS_CHART_DATA.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(val, name) => [`${val} assets`, name]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                  1,250
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Assets
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-3 border-t border-light-outline-variant">
            {STATUS_CHART_DATA.map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-1.5 min-w-0">
                <span className="flex items-center gap-1.5 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${item.dotClass}`} />
                  <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                    {item.name}
                  </span>
                </span>
                <span className="font-label text-label-sm text-light-on-surface tabular-nums whitespace-nowrap">
                  {item.legendText}
                </span>
              </div>
            ))}
          </div>
        </article>

        {/* Chart 2: Bar Chart - Assets by Department */}
        <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant/90 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200 ease-out flex flex-col justify-between gap-4">
          <header className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-title text-title-lg text-light-on-surface">
                Assets by Department
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Distribution across academic blocks
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-light-primary-container/70 text-light-on-primary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                bar_chart
              </span>
            </div>
          </header>

          <div className="flex-1 flex flex-col justify-end pt-2 h-44 min-h-[176px]">
            <ResponsiveContainer width="100%" height={176}>
              <BarChart data={DEPT_CHART_DATA} margin={{ top: 18, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="dept"
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                  tick={{ fill: '#475569', fontSize: 10, fontWeight: 500 }}
                />
                <YAxis
                  domain={[0, 360]}
                  ticks={[0, 120, 240, 360]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 10 }}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(val) => [`${val} assets`, 'Allocated']}
                />
                <Bar dataKey="count" radius={[4, 4, 4, 4]} barSize={26} isAnimationActive={false}>
                  {DEPT_CHART_DATA.map((entry) => (
                    <Cell key={entry.dept} fill="#1D4ED8" fillOpacity={entry.opacity} />
                  ))}
                  <LabelList
                    dataKey="count"
                    position="top"
                    fill="#0F172A"
                    fontSize={10}
                    fontWeight={500}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between text-light-on-surface-variant">
            <span className="font-body text-body-sm">Highest allocation: CSE Labs</span>
            <span className="font-label text-label-md text-light-primary tabular-nums">27.2%</span>
          </div>
        </article>

        {/* Chart 3: Area/Line Chart - Monthly Maintenance Expenditure */}
        <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant/90 rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200 ease-out flex flex-col justify-between gap-4">
          <header className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-title text-title-lg text-light-on-surface">
                Maintenance Expenditure
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Monthly spend (Jun – Nov 2026)
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-info-container/70 text-on-info-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                show_chart
              </span>
            </div>
          </header>

          <div className="flex-1 flex flex-col justify-end pt-2 h-44 min-h-[176px]">
            <ResponsiveContainer width="100%" height={176}>
              <AreaChart data={EXPENDITURE_DATA} margin={{ top: 18, right: 12, left: -14, bottom: 0 }}>
                <defs>
                  <linearGradient id="maintSpendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1D4ED8" stopOpacity={0.14} />
                    <stop offset="100%" stopColor="#1D4ED8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="month"
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                  tick={{ fill: '#475569', fontSize: 10, fontWeight: 500 }}
                />
                <YAxis
                  domain={[0, 60000]}
                  ticks={[0, 20000, 40000, 60000]}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v === 0 ? '₹0' : `₹${v / 1000}k`)}
                  tick={{ fill: '#64748B', fontSize: 10 }}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Expenditure']}
                />
                <Area
                  type="linear"
                  dataKey="spend"
                  stroke="#1D4ED8"
                  strokeWidth={2.5}
                  fill="url(#maintSpendGrad)"
                  isAnimationActive={false}
                  dot={(props) => {
                    if (props.cx == null || props.cy == null) return null;
                    const isNov = props.payload?.month === 'Nov';
                    return (
                      <circle
                        key={props.payload?.month || props.index}
                        cx={props.cx}
                        cy={props.cy}
                        r={4}
                        fill={isNov ? '#1D4ED8' : '#FFFFFF'}
                        stroke={isNov ? '#FFFFFF' : '#1D4ED8'}
                        strokeWidth={2}
                      />
                    );
                  }}
                >
                  <LabelList
                    dataKey="shortLabel"
                    position="top"
                    offset={8}
                    fill="#475569"
                    fontSize={9}
                    fontWeight={500}
                  />
                </Area>
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between text-light-on-surface-variant">
            <span className="font-body text-body-sm">Nov total spend</span>
            <span className="font-label text-label-md text-light-on-surface tabular-nums">₹43,200</span>
          </div>
        </article>
      </div>
    </section>
  );
}
