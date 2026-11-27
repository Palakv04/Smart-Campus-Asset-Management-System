import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import campusBanner from '../../assets/campus-banner.jpg';

const QUICK_ACTIONS = [
  { label: 'Add New Asset', icon: 'add_circle', path: '/assets', primary: true },
  { label: 'Add User', icon: 'person_add', path: '/users', primary: false },
  { label: 'Create Notice', icon: 'edit_notifications', path: '/notices', primary: false },
  { label: 'View Reports', icon: 'assessment', path: '/analytics', primary: false },
];

/**
 * Top welcome banner with formatted date, campus quick actions, and architectural image.
 */
export default function WelcomeBanner() {
  const navigate = useNavigate();
  const [bannerError, setBannerError] = useState(false);

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  return (
    <section
      aria-label="Welcome and Campus Overview"
      className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-sm overflow-hidden"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2 text-light-on-surface-variant">
              <span className="material-symbols-outlined text-[16px] text-light-primary" aria-hidden="true">
                calendar_today
              </span>
              <span className="font-label text-label-md">{formattedDate}</span>
            </div>
            <h2 className="font-headline text-headline-lg text-light-on-surface text-balance">
              Welcome Back, Super Admin!
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty max-w-prose">
              Here&apos;s what&apos;s happening across your campus today.
            </p>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-2.5">
            {QUICK_ACTIONS.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={() => navigate(action.path)}
                className={
                  action.primary
                    ? 'inline-flex items-center justify-center gap-gutter-sm px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change'
                    : 'inline-flex items-center justify-center gap-gutter-sm px-3.5 py-2.5 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change ease-state-change'
                }
              >
                <span
                  className={`material-symbols-outlined text-[18px] ${
                    action.primary ? '' : 'text-light-primary'
                  }`}
                  aria-hidden="true"
                >
                  {action.icon}
                </span>
                <span className="font-label text-label-lg">{action.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[180px] lg:min-h-[210px] bg-light-surface-container overflow-hidden">
          {!bannerError ? (
            <img
              src={campusBanner}
              alt="Smart Campus main engineering building and courtyard"
              onError={() => setBannerError(true)}
              className="w-full h-48 sm:h-56 lg:h-full lg:absolute lg:inset-0 object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-light-primary-container to-light-surface-container text-light-on-primary-container p-6">
              <span className="material-symbols-outlined text-[48px]" aria-hidden="true">
                domain
              </span>
              <span className="font-title text-title-md mt-2">Smart Campus Engineering Block</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
