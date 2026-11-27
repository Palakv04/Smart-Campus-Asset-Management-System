import { isNoticeDisplayable } from './noticeHelpers';

export const SUGGESTED_PROMPTS = [
  'How many assets are available?',
  'Which assets are under maintenance?',
  'Show overdue asset returns.',
  'How many maintenance requests are pending?',
  'Which department has the most assets?',
  'Show recently published notices.',
  'What is the current status of display screens?',
  'Give me a summary of campus assets.',
];

/**
 * Generates dynamic operational answers directly from live AppContext datasets.
 */
export function generateCampusAssistantReply(prompt, data) {
  const q = String(prompt || '').trim().toLowerCase();
  const {
    assets = [],
    assignments = [],
    maintenanceRequests = [],
    notices = [],
    displayScreens = [],
    notifications = [],
  } = data || {};

  if (!q) {
    throw new Error('Prompt cannot be empty.');
  }

  // Simulate recoverable error trigger for testing error/retry UI if explicitly requested
  if (q.includes('__simulate_error__')) {
    throw new Error('Assistant service temporarily unavailable. Please retry.');
  }

  const availableAssets = assets.filter((a) => a.status === 'Available');
  const assignedAssets = assets.filter((a) => a.status === 'Assigned');
  const maintAssets = assets.filter((a) => a.status === 'Under Maintenance');
  const retiredAssets = assets.filter((a) => a.status === 'Retired');

  const overdueAssignments = assignments.filter((a) => a.status === 'Overdue');
  const pendingMaint = maintenanceRequests.filter(
    (r) => r.status === 'Pending' || r.status === 'Approved'
  );
  const inProgressMaint = maintenanceRequests.filter((r) => r.status === 'In Progress');
  const completedMaint = maintenanceRequests.filter((r) => r.status === 'Completed');

  const publishedNotices = notices.filter((n) => isNoticeDisplayable(n));
  const onlineScreens = displayScreens.filter((s) => s.status === 'Online');
  const offlineScreens = displayScreens.filter((s) => s.status === 'Offline');
  const maintScreens = displayScreens.filter((s) => s.status === 'Maintenance');

  // 1. Overdue returns
  if (q.includes('overdue')) {
    if (overdueAssignments.length === 0) {
      return 'Good news: there are currently 0 overdue asset returns across campus.';
    }
    const lines = overdueAssignments.map(
      (a) =>
        `• ${a.id}: ${a.assetName} (${a.assetId}) — Assigned to ${a.assignedTo} (${a.dept}), expected ${a.expectedReturn}`
    );
    return `There are ${overdueAssignments.length} overdue asset return(s) right now:\n${lines.join('\n')}`;
  }

  // 2. Maintenance requests or assets under maintenance
  if (q.includes('maintenance') || q.includes('repair') || q.includes('pending')) {
    if (q.includes('request') || q.includes('pending') || q.includes('ticket')) {
      const activeList = maintenanceRequests
        .filter((r) => ['Pending', 'Approved', 'In Progress'].includes(r.status))
        .map(
          (r) =>
            `• ${r.id}: ${r.assetName} (${r.assetId}) — ${r.status} [${r.priority}] • Tech: ${r.technician}`
        );
      return [
        `Maintenance Queue Summary (${maintenanceRequests.length} total tickets):`,
        `• Pending / Approved: ${pendingMaint.length}`,
        `• In Progress: ${inProgressMaint.length}`,
        `• Completed: ${completedMaint.length}`,
        activeList.length > 0 ? `\nActive Tickets:\n${activeList.join('\n')}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }

    if (maintAssets.length === 0) {
      return 'No assets are currently marked Under Maintenance.';
    }
    const list = maintAssets.map(
      (a) => `• ${a.id}: ${a.name} (${a.dept}, ${a.location}) — Condition: ${a.condition}`
    );
    return `${maintAssets.length} asset(s) are currently Under Maintenance:\n${list.join('\n')}`;
  }

  // 3. Department distribution / which department has the most assets
  if (q.includes('department') || q.includes('dept') || q.includes('distribution') || q.includes('most assets')) {
    const counts = {};
    assets.forEach((a) => {
      counts[a.dept] = (counts[a.dept] || 0) + 1;
    });
    const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    if (ranked.length === 0) {
      return 'No assets are currently registered in inventory.';
    }
    const [topDept, topCount] = ranked[0];
    const breakdown = ranked.map(([dept, count]) => `• ${dept}: ${count} asset(s)`).join('\n');
    return `${topDept} currently has the highest asset count (${topCount} asset${topCount === 1 ? '' : 's'}).\n\nDepartment Breakdown (${assets.length} total):\n${breakdown}`;
  }

  // 4. Notices
  if (q.includes('notice') || q.includes('announcement')) {
    if (publishedNotices.length === 0) {
      return 'There are currently no active Published notices.';
    }
    const list = publishedNotices.map(
      (n) => `• ${n.id}: ${n.title} (${n.category} · ${n.audience} · Exp ${n.expiryDate})`
    );
    return `${publishedNotices.length} active published notice(s) are live:\n${list.join('\n')}`;
  }

  // 5. Display Screens
  if (q.includes('screen') || q.includes('display') || q.includes('signage')) {
    const attention = [...offlineScreens, ...maintScreens].map(
      (s) => `• ${s.id}: ${s.name} (${s.building}) — ${s.status}`
    );
    return [
      `Display Screens Status (${displayScreens.length} total):`,
      `• Online: ${onlineScreens.length}`,
      `• Offline: ${offlineScreens.length}`,
      `• Maintenance: ${maintScreens.length}`,
      attention.length > 0 ? `\nScreens needing attention:\n${attention.join('\n')}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  // 6. Available assets specifically
  if (q.includes('available')) {
    if (availableAssets.length === 0) {
      return `0 assets are currently Available (out of ${assets.length} tracked assets).`;
    }
    const list = availableAssets.map(
      (a) => `• ${a.id}: ${a.name} (${a.category} · ${a.dept} · ${a.location})`
    );
    return `${availableAssets.length} of ${assets.length} tracked assets are currently Available:\n${list.join('\n')}`;
  }

  // 7. Notifications
  if (q.includes('notification') || q.includes('alert') || q.includes('unread')) {
    const unread = notifications.filter((n) => !n.read);
    return `You have ${unread.length} unread notification(s) out of ${notifications.length} total alerts.`;
  }

  // 8. Default / Executive Summary
  const utilization = assets.length ? Math.round((assignedAssets.length / assets.length) * 100) : 0;
  return [
    `Smart Campus Live Summary (${assets.length} tracked assets):`,
    `• Available: ${availableAssets.length} | Assigned: ${assignedAssets.length} (${utilization}% utilization) | Under Maintenance: ${maintAssets.length} | Retired: ${retiredAssets.length}`,
    `• Assignments: ${assignments.length} total (${overdueAssignments.length} overdue)`,
    `• Maintenance: ${pendingMaint.length} pending/approved, ${inProgressMaint.length} in progress, ${completedMaint.length} completed`,
    `• Digital Signage: ${onlineScreens.length}/${displayScreens.length} screens Online broadcasting ${publishedNotices.length} published notice(s)`,
    `• Unread Alerts: ${notifications.filter((n) => !n.read).length}`,
  ].join('\n');
}
