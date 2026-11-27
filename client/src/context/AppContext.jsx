import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { INITIAL_ASSETS } from '../utils/assetHelpers';
import { INITIAL_ASSIGNMENTS } from '../utils/assignmentHelpers';
import {
  ACTIVE_MAINTENANCE_STATUSES,
  INITIAL_MAINTENANCE_REQUESTS,
  INITIAL_PREVENTIVE_SCHEDULES,
  formatMaintenanceCost,
  isValidMaintenanceTransition,
} from '../utils/maintenanceHelpers';
import {
  INITIAL_HISTORY_EVENTS,
  buildHistoryDedupeKey,
} from '../utils/historyHelpers';
import {
  INITIAL_NOTICES,
  isNoticeDisplayable,
} from '../utils/noticeHelpers';
import {
  INITIAL_DISPLAY_SCREENS,
  INITIAL_PLAYLISTS,
} from '../utils/displayScreenHelpers';
import { INITIAL_NOTIFICATIONS } from '../utils/notificationHelpers';

const AppContext = createContext(null);

const INITIAL_HEADER_ALERTS = [
  {
    id: 'ALT-1',
    title: 'High-Priority Ticket MNT-409',
    description: 'Epson EB-X51 Projector lamp flicker in CSE LH-3 requires inspection.',
    time: '12 mins ago',
    unread: true,
    path: '/maintenance',
  },
  {
    id: 'ALT-2',
    title: 'Cisco Switch Port 14 Link Drop',
    description: 'MNT-406 flagged high priority by IT Cell.',
    time: '38 mins ago',
    unread: true,
    path: '/maintenance',
  },
  {
    id: 'ALT-3',
    title: 'End-Semester Lab Asset Audit',
    description: 'QR tag verification due across all labs before Nov 30, 2026.',
    time: '2 hours ago',
    unread: true,
    path: '/notices',
  },
  {
    id: 'ALT-4',
    title: 'New Asset AST-1250 Registered',
    description: 'Dell Latitude 5540 Laptop added to CSE AI & ML Lab, 304.',
    time: 'Today, 09:40 AM',
    unread: true,
    path: '/assets',
  },
];

/**
 * Shared client application state for global search, sidebar badges, current user,
 * and synchronized cross-module Assets, Assignments, and Maintenance workflows.
 */
export function AppProvider({ children }) {
  const [globalSearch, setGlobalSearch] = useState('');
  const [assets, setAssets] = useState(INITIAL_ASSETS);
  const [assignments, setAssignments] = useState(INITIAL_ASSIGNMENTS);
  const [maintenanceRequests, setMaintenanceRequests] = useState(INITIAL_MAINTENANCE_REQUESTS);
  const [preventiveSchedules, setPreventiveSchedules] = useState(INITIAL_PREVENTIVE_SCHEDULES);
  const [historyEvents, setHistoryEvents] = useState(INITIAL_HISTORY_EVENTS);
  const [notices, setNotices] = useState(INITIAL_NOTICES);
  const [displayScreens, setDisplayScreens] = useState(INITIAL_DISPLAY_SCREENS);
  const [playlists, setPlaylists] = useState(INITIAL_PLAYLISTS);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [notificationPreferences, setNotificationPreferences] = useState({
    email: true,
    inApp: true,
    push: false,
    criticalMaintenance: true,
    overdueAssignments: true,
    screenOffline: true,
    dailyDigest: false,
  });
  const [headerAlerts, setHeaderAlerts] = useState(INITIAL_HEADER_ALERTS);
  const [currentUser, setCurrentUser] = useState({
    name: 'Super Admin',
    role: 'Super Admin',
    subtitle: 'Administrator',
    email: 'admin@smartcampus.edu',
    phone: '+91 98450 11223',
  });
  const [systemSettings, setSystemSettings] = useState({
    institutionName: 'Smart Campus Institute of Technology',
    timezone: 'IST',
    address: 'Sector 14, Knowledge Park, Bengaluru, Karnataka 560064',
    contactEmail: 'admin@smartcampus.edu',
    contactPhone: '+91 80 2845 9100',
    requireCoordinatorApproval: true,
    assetPrefix: 'AST-',
    assetStatuses: 'Available, Assigned, Under Maintenance, Retired',
    assetCategories: 'Laptops, Desktops, Projectors, Printers, Networking, Furniture',
    maintCategories: 'Preventive, Corrective, Emergency, Calibration',
    passwordPolicy: 'strong',
    sessionTimeout: '30',
    twoFactorEnabled: true,
    theme: 'light',
    sidebarPref: 'expanded',
    density: 'comfortable',
  });

  const maintenanceCount = useMemo(
    () =>
      maintenanceRequests.filter((r) => ACTIVE_MAINTENANCE_STATUSES.includes(r.status)).length,
    [maintenanceRequests]
  );

  const unreadNotifications = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  );

  const addNotification = useCallback((payload) => {
    if (!payload || !payload.title) return;
    const now = new Date();
    const createdAt = now.toISOString();
    const timeLabel = `${now.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })} · ${now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;

    setNotifications((prev) => {
      const dedupeMatch = prev.some(
        (n) =>
          n.title === payload.title &&
          n.category === (payload.category || 'System Alerts') &&
          (n.relatedId || '') === (payload.relatedId || '')
      );
      if (dedupeMatch) return prev;
      const maxNum = prev.reduce((max, n) => {
        const num = Number(String(n.id).replace(/\D/g, '')) || 0;
        return Math.max(max, num);
      }, 8);
      const nextItem = {
        id: `NTF-${String(maxNum + 1).padStart(3, '0')}`,
        title: payload.title,
        desc: payload.desc || '',
        category: payload.category || 'System Alerts',
        priority: payload.priority || 'Medium',
        time: timeLabel,
        createdAt,
        read: false,
        relatedId: payload.relatedId || '',
        relatedRoute: payload.relatedRoute || '/notifications',
      };
      return [nextItem, ...prev];
    });
  }, []);

  const toggleNotificationRead = useCallback((id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setHeaderAlerts((prev) => prev.map((item) => ({ ...item, unread: false })));
  }, []);

  const deleteNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const markAlertRead = useCallback((id) => {
    setHeaderAlerts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unread: false } : item))
    );
  }, []);

  const markAllAlertsRead = useCallback(() => {
    setHeaderAlerts((prev) => prev.map((item) => ({ ...item, unread: false })));
  }, []);

  /**
   * Append a centralized lifecycle audit event for an asset with duplicate-event protection.
   */
  const logAssetEvent = useCallback(
    (payload) => {
      if (!payload || !payload.assetId) return null;

      const now = new Date();
      const dateStr = payload.date || now.toISOString().slice(0, 10);
      const timeStr = now.toTimeString().slice(0, 5);
      const datetimeStr = payload.datetime || `${dateStr} ${timeStr}`;
      const matchedAsset = assets.find((a) => a.id === payload.assetId);

      const candidate = {
        assetId: payload.assetId,
        assetName: payload.assetName || matchedAsset?.name || payload.assetId,
        type: payload.type || 'Asset Updated',
        title: payload.title || payload.type || 'Asset Updated',
        description: payload.description || '',
        prevValue: payload.prevValue ?? '—',
        newValue: payload.newValue ?? '—',
        dept: payload.dept || matchedAsset?.dept || 'Admin',
        performedBy: payload.performedBy || currentUser.name,
        date: dateStr,
        datetime: datetimeStr,
        relatedId: payload.relatedId || '',
        isSeed: false,
      };

      const dedupeKey = buildHistoryDedupeKey(candidate);

      setHistoryEvents((prev) => {
        if (prev.some((item) => buildHistoryDedupeKey(item) === dedupeKey)) {
          return prev;
        }
        const maxNum = prev.reduce((max, item) => {
          const n = Number(String(item.id).replace(/\D/g, '')) || 9000;
          return Math.max(max, n);
        }, 9081);
        const newEvent = {
          ...candidate,
          id: `ACT-${maxNum + 1}`,
        };
        return [newEvent, ...prev];
      });

      if (
        ['Asset Created', 'Asset Assigned', 'Asset Transferred', 'Asset Returned', 'Asset Retired'].includes(
          candidate.type
        )
      ) {
        const notifCategory =
          candidate.type === 'Asset Assigned' || candidate.type === 'Asset Transferred'
            ? 'Assignment Alerts'
            : 'Asset Alerts';
        const notifPriority = candidate.type === 'Asset Retired' ? 'High' : 'Medium';
        const notifRoute =
          candidate.type === 'Asset Assigned' ? '/assignments' : '/assets';
        addNotification({
          title: `${candidate.type}: ${candidate.assetName}`,
          desc: candidate.description || `${candidate.prevValue} → ${candidate.newValue}`,
          category: notifCategory,
          priority: notifPriority,
          relatedId: candidate.relatedId || candidate.assetId,
          relatedRoute: notifRoute,
        });
      }

      return candidate;
    },
    [addNotification, assets, currentUser.name]
  );

  /**
   * Synchronize an asset's status after maintenance state changes.
   * Preserves Assigned status if an unreturned assignment still exists.
   */
  const syncAssetStatusAfterMaintenance = useCallback(
    (assetId, nextRequests, currentAssignments) => {
      const hasOtherActiveMaint = nextRequests.some(
        (r) => r.assetId === assetId && ACTIVE_MAINTENANCE_STATUSES.includes(r.status)
      );

      if (hasOtherActiveMaint) {
        setAssets((prev) =>
          prev.map((a) => (a.id === assetId ? { ...a, status: 'Under Maintenance' } : a))
        );
        return;
      }

      const hasUnreturnedAssignment = currentAssignments.some(
        (a) => a.assetId === assetId && a.status !== 'Returned'
      );

      setAssets((prev) =>
        prev.map((a) => {
          if (a.id !== assetId || a.status === 'Retired') return a;
          return {
            ...a,
            status: hasUnreturnedAssignment ? 'Assigned' : 'Available',
          };
        })
      );
    },
    []
  );

  const createMaintenanceRequest = useCallback(
    (payload) => {
      const asset = assets.find((a) => a.id === payload.assetId);
      if (!asset) {
        return { ok: false, error: 'Selected asset was not found in inventory.' };
      }

      const maxNum = maintenanceRequests.reduce((max, r) => {
        const n = Number(String(r.id).replace(/\D/g, '')) || 400;
        return Math.max(max, n);
      }, 412);

      const newId = `MNT-${maxNum + 1}`;
      const reportedDate = payload.reportedDate || '2026-11-25';
      const status = payload.status || 'Pending';
      const cost = formatMaintenanceCost(payload.actualCost || payload.estimatedCost);

      const newRequest = {
        id: newId,
        assetName: asset.name,
        assetId: asset.id,
        dept: payload.dept || asset.dept,
        issue: payload.issue,
        type: payload.type || 'Corrective',
        reportedDate,
        scheduledDate: payload.scheduledDate || reportedDate,
        priority: payload.priority || 'Medium',
        technician: payload.technician || 'Unassigned',
        status,
        reporter: payload.reporter,
        estimatedCost: payload.estimatedCost || '',
        actualCost: payload.actualCost || '',
        cost,
        completionDate: status === 'Completed' ? payload.completionDate || reportedDate : '',
        notes: payload.notes || 'Awaiting technician review.',
        history: [`${reportedDate} — ${payload.issue} (${payload.priority || 'Medium'} priority)`],
      };

      const nextRequests = [newRequest, ...maintenanceRequests];
      setMaintenanceRequests(nextRequests);
      syncAssetStatusAfterMaintenance(asset.id, nextRequests, assignments);

      logAssetEvent({
        assetId: asset.id,
        assetName: asset.name,
        type: status === 'Completed' ? 'Maintenance Completed' : 'Maintenance Started',
        description: `${payload.issue} (${payload.type || 'Corrective'})`,
        prevValue: asset.status,
        newValue: ACTIVE_MAINTENANCE_STATUSES.includes(status)
          ? 'Under Maintenance'
          : status,
        dept: payload.dept || asset.dept,
        performedBy: payload.reporter || currentUser.name,
        date: reportedDate,
        relatedId: newId,
      });

      return { ok: true, request: newRequest };
    },
    [assets, assignments, currentUser.name, logAssetEvent, maintenanceRequests, syncAssetStatusAfterMaintenance]
  );

  const updateMaintenanceRequest = useCallback(
    (id, updates) => {
      const existing = maintenanceRequests.find((r) => r.id === id);
      if (!existing) {
        return { ok: false, error: 'Maintenance request not found.' };
      }

      const nextStatus = updates.status || existing.status;
      if (
        nextStatus !== existing.status &&
        !isValidMaintenanceTransition(existing.status, nextStatus)
      ) {
        return {
          ok: false,
          error: `Cannot transition request ${id} from ${existing.status} to ${nextStatus}.`,
        };
      }

      const today = '2026-11-25';
      const nextTech = updates.technician ?? existing.technician;
      const nextActualCost = updates.actualCost ?? existing.actualCost;
      const nextEstimatedCost = updates.estimatedCost ?? existing.estimatedCost;
      const nextCost = formatMaintenanceCost(nextActualCost || nextEstimatedCost || existing.cost);
      const nextCompletionDate =
        nextStatus === 'Completed'
          ? updates.completionDate || existing.completionDate || today
          : updates.completionDate ?? existing.completionDate;

      const historyNote =
        nextStatus !== existing.status
          ? `${today} — Status changed to ${nextStatus} (${nextTech})`
          : `${today} — Updated by ${nextTech}`;

      const updatedRequest = {
        ...existing,
        ...updates,
        status: nextStatus,
        technician: nextTech,
        estimatedCost: nextEstimatedCost,
        actualCost: nextActualCost,
        cost: nextCost,
        completionDate: nextCompletionDate,
        history: [historyNote, ...(existing.history || [])],
      };

      const nextRequests = maintenanceRequests.map((r) =>
        r.id === id ? updatedRequest : r
      );
      setMaintenanceRequests(nextRequests);
      syncAssetStatusAfterMaintenance(existing.assetId, nextRequests, assignments);

      if (nextStatus !== existing.status || updates.notes !== existing.notes) {
        const hasUnreturnedAssignment = assignments.some(
          (a) => a.assetId === existing.assetId && a.status !== 'Returned'
        );
        const restoredStatus = hasUnreturnedAssignment ? 'Assigned' : 'Available';
        let eventType = 'Asset Updated';
        let nextVal = nextStatus;

        if (nextStatus === 'Completed') {
          eventType = 'Maintenance Completed';
          nextVal = `${restoredStatus} (Verified)`;
        } else if (nextStatus === 'Rejected') {
          eventType = 'Maintenance Rejected';
          nextVal = 'Rejected';
        } else if (nextStatus === 'In Progress' || nextStatus === 'Approved') {
          eventType = 'Maintenance Started';
          nextVal = `Under Maintenance (${nextStatus})`;
        }

        logAssetEvent({
          assetId: existing.assetId,
          assetName: existing.assetName,
          type: eventType,
          description: updates.notes || existing.notes || existing.issue,
          prevValue: existing.status,
          newValue: nextVal,
          dept: existing.dept,
          performedBy: nextTech !== 'Unassigned' ? nextTech : currentUser.name,
          date: today,
          relatedId: id,
        });
      }

      return { ok: true, request: updatedRequest };
    },
    [assignments, currentUser.name, logAssetEvent, maintenanceRequests, syncAssetStatusAfterMaintenance]
  );

  const logPreventiveCheck = useCallback((scheduleId) => {
    setPreventiveSchedules((prev) =>
      prev.map((item) =>
        item.id === scheduleId
          ? {
              ...item,
              lastChecked: '2026-11-25',
              badge: 'Logged Today',
              badgeTone: 'success',
            }
          : item
      )
    );
  }, []);

  const createNotice = useCallback(
    (payload) => {
      const maxNum = notices.reduce((max, n) => {
        const num = Number(String(n.id).replace(/\D/g, '')) || 100;
        return Math.max(max, num);
      }, 106);
      const newNotice = {
        id: `NTC-${maxNum + 1}`,
        pinned: false,
        createdBy: currentUser.name,
        attachmentName: '',
        ...payload,
      };
      setNotices((prev) => [newNotice, ...prev]);
      if (newNotice.status === 'Published') {
        addNotification({
          title: `Notice Published: ${newNotice.title}`,
          desc: `Live for ${newNotice.audience} (${newNotice.dept}) until ${newNotice.expiryDate}.`,
          category: 'Notice Updates',
          priority: newNotice.priority === 'Urgent' ? 'High' : 'Medium',
          relatedId: newNotice.id,
          relatedRoute: '/notices',
        });
      }
      return newNotice;
    },
    [addNotification, notices, currentUser.name]
  );

  const updateNotice = useCallback((id, updates) => {
    setNotices((prev) => prev.map((n) => (n.id === id ? { ...n, ...updates } : n)));
  }, []);

  const toggleNoticePublish = useCallback((id) => {
    setNotices((prev) =>
      prev.map((n) => {
        if (n.id !== id) return n;
        const nextStatus = n.status === 'Published' ? 'Draft' : 'Published';
        return { ...n, status: nextStatus };
      })
    );
  }, []);

  const deleteNotice = useCallback((id) => {
    setNotices((prev) => prev.filter((n) => n.id !== id));
    setDisplayScreens((prev) =>
      prev.map((scr) => ({
        ...scr,
        assignedNotices: (scr.assignedNotices || []).filter((a) => a.noticeId !== id),
      }))
    );
  }, []);

  const assignNoticeToScreen = useCallback(
    (screenId, { noticeId, durationSeconds = 15, playlist, startDate, endDate }) => {
      const notice = notices.find((n) => n.id === noticeId);
      if (!notice) {
        return { ok: false, error: 'Selected notice was not found.' };
      }
      if (!isNoticeDisplayable(notice)) {
        return {
          ok: false,
          error: `Only active Published notices can be assigned to screens ("${notice.title}" is ${notice.status}).`,
        };
      }

      const targetScreen = displayScreens.find((s) => s.id === screenId);
      if (!targetScreen) {
        return { ok: false, error: 'Display screen not found.' };
      }

      const existing = targetScreen.assignedNotices || [];
      if (existing.some((a) => a.noticeId === noticeId)) {
        return {
          ok: false,
          error: `Notice ${noticeId} is already assigned to ${targetScreen.name}.`,
        };
      }

      const nextOrder =
        existing.reduce((max, a) => Math.max(max, a.order || 0), 0) + 1;

      setDisplayScreens((prev) =>
        prev.map((scr) =>
          scr.id === screenId
            ? {
                ...scr,
                playlist: playlist || scr.playlist,
                startDate: startDate || scr.startDate,
                endDate: endDate || scr.endDate,
                assignedNotices: [
                  ...existing,
                  {
                    noticeId,
                    durationSeconds: Number(durationSeconds) || 15,
                    order: nextOrder,
                  },
                ],
                activity: [
                  `25 Nov — Assigned "${notice.title}" (${Number(durationSeconds) || 15}s)`,
                  ...(scr.activity || []),
                ],
              }
            : scr
        )
      );

      return { ok: true };
    },
    [displayScreens, notices]
  );

  const removeNoticeFromScreen = useCallback((screenId, noticeId) => {
    setDisplayScreens((prev) =>
      prev.map((scr) => {
        if (scr.id !== screenId) return scr;
        const filtered = (scr.assignedNotices || [])
          .filter((a) => a.noticeId !== noticeId)
          .map((a, idx) => ({ ...a, order: idx + 1 }));
        return { ...scr, assignedNotices: filtered };
      })
    );
  }, []);

  const reorderScreenNotice = useCallback((screenId, noticeId, direction) => {
    setDisplayScreens((prev) =>
      prev.map((scr) => {
        if (scr.id !== screenId) return scr;
        const sorted = [...(scr.assignedNotices || [])].sort(
          (a, b) => (a.order || 0) - (b.order || 0)
        );
        const index = sorted.findIndex((a) => a.noticeId === noticeId);
        if (index === -1) return scr;
        const swapIndex = direction === 'up' ? index - 1 : index + 1;
        if (swapIndex < 0 || swapIndex >= sorted.length) return scr;
        [sorted[index], sorted[swapIndex]] = [sorted[swapIndex], sorted[index]];
        return {
          ...scr,
          assignedNotices: sorted.map((a, idx) => ({ ...a, order: idx + 1 })),
        };
      })
    );
  }, []);

  const updateScreenNoticeDuration = useCallback((screenId, noticeId, durationSeconds) => {
    const secs = Math.max(5, Math.min(120, Number(durationSeconds) || 15));
    setDisplayScreens((prev) =>
      prev.map((scr) =>
        scr.id === screenId
          ? {
              ...scr,
              assignedNotices: (scr.assignedNotices || []).map((a) =>
                a.noticeId === noticeId ? { ...a, durationSeconds: secs } : a
              ),
            }
          : scr
      )
    );
  }, []);

  const value = useMemo(
    () => ({
      globalSearch,
      setGlobalSearch,
      assets,
      setAssets,
      assignments,
      setAssignments,
      maintenanceRequests,
      setMaintenanceRequests,
      preventiveSchedules,
      historyEvents,
      logAssetEvent,
      notices,
      setNotices,
      createNotice,
      updateNotice,
      toggleNoticePublish,
      deleteNotice,
      displayScreens,
      setDisplayScreens,
      playlists,
      setPlaylists,
      assignNoticeToScreen,
      removeNoticeFromScreen,
      reorderScreenNotice,
      updateScreenNoticeDuration,
      notifications,
      notificationPreferences,
      setNotificationPreferences,
      addNotification,
      toggleNotificationRead,
      markAllNotificationsRead,
      deleteNotification,
      clearAllNotifications,
      createMaintenanceRequest,
      updateMaintenanceRequest,
      logPreventiveCheck,
      maintenanceCount,
      unreadNotifications,
      headerAlerts,
      markAlertRead,
      markAllAlertsRead,
      currentUser,
      setCurrentUser,
      systemSettings,
      setSystemSettings,
    }),
    [
      globalSearch,
      assets,
      assignments,
      maintenanceRequests,
      preventiveSchedules,
      historyEvents,
      logAssetEvent,
      notices,
      setNotices,
      createNotice,
      updateNotice,
      toggleNoticePublish,
      deleteNotice,
      displayScreens,
      setDisplayScreens,
      playlists,
      setPlaylists,
      assignNoticeToScreen,
      removeNoticeFromScreen,
      reorderScreenNotice,
      updateScreenNoticeDuration,
      notifications,
      notificationPreferences,
      setNotificationPreferences,
      addNotification,
      toggleNotificationRead,
      markAllNotificationsRead,
      deleteNotification,
      clearAllNotifications,
      createMaintenanceRequest,
      updateMaintenanceRequest,
      logPreventiveCheck,
      maintenanceCount,
      unreadNotifications,
      headerAlerts,
      markAlertRead,
      markAllAlertsRead,
      currentUser,
      systemSettings,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppState must be used within an AppProvider');
  }
  return ctx;
}
