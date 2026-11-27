const ICON_BG_TONES = {
  primary: 'bg-light-primary-container text-light-on-primary-container',
  success: 'bg-success-container text-on-success-container',
  info: 'bg-info-container text-on-info-container',
  warning: 'bg-warning-container text-on-warning-container',
  error: 'bg-light-error-container text-light-on-error-container',
  neutral: 'bg-light-secondary-container text-light-on-secondary-container',
};

const SUB_TEXT_TONES = {
  success: 'text-success',
  'on-success': 'text-on-success-container',
  'on-warning': 'text-on-warning-container',
  error: 'text-light-error',
  muted: 'text-light-on-surface-variant',
  primary: 'text-light-primary',
};

/**
 * Reusable KPI StatCard matching the elevated card anatomy across Stitch modules.
 */
export default function StatCard({
  title,
  value,
  icon,
  iconTone = 'primary',
  metaText,
  metaIcon,
  metaTone = 'muted',
  onClick,
  className = '',
}) {
  const iconBox = ICON_BG_TONES[iconTone] || ICON_BG_TONES.primary;
  const metaColor = SUB_TEXT_TONES[metaTone] || SUB_TEXT_TONES.muted;
  const Tag = onClick ? 'button' : 'article';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`h-full w-full text-left bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-4 shadow-sm hover:shadow-md hover:border-light-primary/40 transition-[box-shadow,border-color] duration-state-change ease-state-change flex flex-col justify-between gap-3 ${
        onClick ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary' : ''
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-2 w-full">
        <span className="font-title text-title-sm text-light-on-surface-variant whitespace-nowrap truncate">
          {title}
        </span>
        {icon ? (
          <div className={`w-9 h-9 rounded flex items-center justify-center shrink-0 ${iconBox}`}>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {icon}
            </span>
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-2 w-full">
        <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
          {value}
        </p>
        {metaText ? (
          <div className={`flex items-center gap-1 shrink-0 ${metaColor}`}>
            {metaIcon ? (
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                {metaIcon}
              </span>
            ) : null}
            <span className="font-label text-label-sm tabular-nums whitespace-nowrap">
              {metaText}
            </span>
          </div>
        ) : null}
      </div>
    </Tag>
  );
}
