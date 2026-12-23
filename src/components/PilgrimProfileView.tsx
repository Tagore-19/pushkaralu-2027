import React, { useState, useEffect, useMemo } from 'react';
import { usePushkar } from '../context/PushkarContext';
import QRCode from 'qrcode';
import {
  User,
  Tag,
  CalendarClock,
  Activity,
  QrCode,
  MapPin,
  Phone,
  Heart,
  Plus,
  Copy,
  Check,
  Printer,
  Navigation,
  Trash2,
  ShieldCheck,
  Bell,
  AlertTriangle,
  Edit3,
  Save,
  X,
  ArrowRight,
  Users,
  PhoneCall,
  ArrowLeftRight,
  AlertOctagon,
  ScanLine,
  Calendar,
  Flame,
  CheckCircle2,
  HardDrive,
  RefreshCw,
  FileDown,
  BarChart3,
  Target,
  Compass,
  Share2,
  Award,
  Sparkles,
  Route,
  Cloud,
  CloudOff,
  LogIn,
  Landmark,
} from 'lucide-react';
import { PilgrimTag, SavedEmergencyContacts } from '../types';
import { getLocalizedText } from '../lib/translations';
import { DailyRitualsSection } from './DailyRitualsSection';
import { DailyGoalTrackerSection } from './DailyGoalTrackerSection';
import { PilgrimBadgesSection } from './PilgrimBadgesSection';
import { PilgrimPathSection } from './PilgrimPathSection';
import { PilgrimMentorSection } from './PilgrimMentorSection';
import { ProfileQrScannerModal, QrScannerFocus } from './ProfileQrScannerModal';
import { MilestoneShareModal } from './MilestoneShareModal';
import { RitualCalendarSection } from './RitualCalendarSection';
import { OfflineTrekSyncSection } from './OfflineTrekSyncSection';
import { SankalpaAffirmationSection } from './SankalpaAffirmationSection';
import { RitualLocalNotificationPanel } from './RitualLocalNotificationPanel';
import { GoalPushNotificationSection } from './GoalPushNotificationSection';
import { SpiritualProgressDashboard } from './SpiritualProgressDashboard';
import { evaluatePilgrimBadges } from '../lib/pilgrimBadges';
import {
  collectJournalEntriesForPdf,
  exportRitualJournalPdf,
} from '../lib/ritualJournalPdf';
import { getTodayDateKey } from '../lib/dailyRituals';

interface PilgrimProfileViewProps {
  onNavigateTab: (tab: string) => void;
}

interface CustomProfileInfo {
  displayName: string;
  homeCity: string;
  emergencyContact: string;
  bloodGroup: string;
}

type ActivityFilter = 'all' | 'tags' | 'passes' | 'alerts';

export const PilgrimProfileView: React.FC<PilgrimProfileViewProps> = ({ onNavigateTab }) => {
  const {
    pilgrimTags,
    myPasses,
    cancelPass,
    setShowBookingModal,
    ghats,
    setActiveRouteGhat,
    sosFeedbackReports,
    pushNotifications,
    event,
    accessibilityMode,
    toggleAccessibilityMode,
    language,
    emergencyContacts,
    updateEmergencyContacts,
    setShowSosModal,
    sankalpaOptions,
    activeSankalpa,
    setActiveSankalpaTagId,
    selectedRitualDateKey,
    setSelectedRitualDateKey,
    dailyRitualRecord,
    dailyRitualMetrics,
    dailyRitualStorageError,
    dailyGoalMetrics,
    logDailyGoalProgress,
    isOnline,
    offlineSyncStats,
    isSyncingOfflineProfile,
    hasPendingLocalSync,
    offlineMemoryGallery,
    offlineAudioGallery,
    syncOfflineProfileNow,
    cloudSyncSnapshot,
    isSyncingCloud,
    cloudSyncError,
    forceSyncCloudNow,
    signInForCloudSync,
    cloudUser,
    openAuthModal,
  } = usePushkar();

  // Optional personalized profile header stored locally
  const [profileInfo, setProfileInfo] = useState<CustomProfileInfo>(() => {
    try {
      const saved = localStorage.getItem('pushkar_pilgrim_profile');
      if (saved) return JSON.parse(saved);
    } catch {}
    const primaryTag = pilgrimTags[0];
    const primaryPass = myPasses[0];
    return {
      displayName: primaryTag?.pilgrimName || primaryPass?.pilgrimName || 'Srikanth Sharma',
      homeCity: primaryTag?.homeCityOrDistrict || 'Vijayawada, Andhra Pradesh',
      emergencyContact: primaryTag?.emergencyContactPhone || primaryPass?.pilgrimPhone || '+91 98480 12345',
      bloodGroup: primaryTag?.bloodGroup || 'O+ Positive',
    };
  });

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [draftProfile, setDraftProfile] = useState<CustomProfileInfo>(profileInfo);

  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [expandedTagId, setExpandedTagId] = useState<string | null>(
    pilgrimTags[0]?.tagId || null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');

  // Primary & Secondary Emergency Contacts Form State
  const [contactDraft, setContactDraft] = useState<SavedEmergencyContacts>(emergencyContacts);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSavedBanner, setContactSavedBanner] = useState<string | null>(null);
  const [qrScannerFocus, setQrScannerFocus] = useState<QrScannerFocus | null>(null);
  const [profileViewTab, setProfileViewTab] = useState<
    | 'all'
    | 'affirmation'
    | 'pilgrim-path'
    | 'pilgrim-mentor'
    | 'badges'
    | 'progress-dashboard'
    | 'ritual-calendar'
    | 'daily-goal'
    | 'daily-rituals'
    | 'notifications'
    | 'offline-sync'
    | 'tags-safety'
  >('all');
  const [isExportingJournalPdf, setIsExportingJournalPdf] = useState(false);
  const [showMilestoneShareModal, setShowMilestoneShareModal] = useState(false);
  const [pdfExportNotice, setPdfExportNotice] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    setContactDraft(emergencyContacts);
  }, [emergencyContacts]);

  useEffect(() => {
    try {
      localStorage.setItem('pushkar_pilgrim_profile', JSON.stringify(profileInfo));
    } catch {}
  }, [profileInfo]);

  // Generate QR codes for saved Sankalpa tags & upcoming passes
  useEffect(() => {
    pilgrimTags.forEach(async (tag) => {
      try {
        const url = await QRCode.toDataURL(tag.qrCodeData, {
          width: 180,
          margin: 1,
          color: { dark: '#0f172a', light: '#ffffff' },
        });
        setQrMap((prev) => ({ ...prev, [tag.tagId]: url }));
      } catch {}
    });

    myPasses.forEach(async (pass) => {
      try {
        const url = await QRCode.toDataURL(pass.qrCodeString, {
          width: 160,
          margin: 1,
          color: { dark: '#0f172a', light: '#ffffff' },
        });
        setQrMap((prev) => ({ ...prev, [pass.id]: url }));
      } catch {}
    });
  }, [pilgrimTags, myPasses]);

  const upcomingPasses = useMemo(
    () => myPasses.filter((p) => p.status === 'active'),
    [myPasses]
  );

  const completedOrPastPasses = useMemo(
    () => myPasses.filter((p) => p.status !== 'active'),
    [myPasses]
  );

  const totalPartyMembers = useMemo(
    () => upcomingPasses.reduce((sum, p) => sum + (p.partySize || 1), 0),
    [upcomingPasses]
  );

  const journalEntriesCount = useMemo(
    () => Object.keys(dailyRitualRecord.journals || {}).length,
    [dailyRitualRecord.journals]
  );

  const totalArchivedJournalCount = useMemo(
    () => collectJournalEntriesForPdf(dailyRitualRecord, undefined, language).length,
    [dailyRitualRecord, language]
  );

  const sankalpaLabelsMap = useMemo(() => {
    const map: Record<string, string> = {};
    sankalpaOptions.forEach((opt) => {
      map[opt.id] = opt.label;
    });
    return map;
  }, [sankalpaOptions]);

  const badgeSummary = useMemo(
    () =>
      evaluatePilgrimBadges({
        currentRecord: dailyRitualRecord,
        pilgrimTags,
        myPasses,
        activeSankalpaId: activeSankalpa.id,
        dailyGoalMetrics,
      }),
    [dailyRitualRecord, pilgrimTags, myPasses, activeSankalpa.id, dailyGoalMetrics]
  );

  const [forceSyncFeedback, setForceSyncFeedback] = useState<{
    tone: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const handleManualForceSync = async () => {
    setForceSyncFeedback(null);
    const res = await forceSyncCloudNow();
    if (res) {
      setForceSyncFeedback({
        tone: 'success',
        text:
          res.uploadedCount > 0
            ? `Synced ${res.uploadedCount} day(s) to cloud at ${res.syncedAtDisplay}`
            : `Cloud & local verified up to date at ${res.syncedAtDisplay}`,
      });
      window.setTimeout(() => setForceSyncFeedback(null), 5000);
    } else if (!cloudSyncSnapshot.isSignedIn) {
      setForceSyncFeedback({
        tone: 'info',
        text: 'Local vault synced. Sign in with Google to save ritual logs & journals to cloud.',
      });
      window.setTimeout(() => setForceSyncFeedback(null), 5000);
    }
  };

  const hasPendingUpload =
    hasPendingLocalSync || isSyncingOfflineProfile || Boolean(dailyRitualStorageError);

  // Build unified Recent Activity Timeline from live context records
  const activityFeed = useMemo(() => {
    const items: {
      id: string;
      category: Exclude<ActivityFilter, 'all'>;
      title: string;
      detail: string;
      timestamp: string;
      targetTab: string;
      tone: 'emerald' | 'orange' | 'blue' | 'amber';
    }[] = [];

    pilgrimTags.forEach((tag) => {
      items.push({
        id: `act-tag-${tag.tagId}`,
        category: 'tags',
        title: `Sankalpa Tag Saved · ${tag.pilgrimName}`,
        detail: `${tag.tagId} · Assigned to ${tag.assignedGhatName} (${tag.holyDipTimeSlot})`,
        timestamp: tag.issuedAt || 'Today',
        targetTab: 'sankalpa-tags',
        tone: 'orange',
      });
    });

    myPasses.forEach((pass) => {
      items.push({
        id: `act-pass-${pass.id}`,
        category: 'passes',
        title:
          pass.status === 'scanned_entered'
            ? `Gate Turnstile Verified · ${pass.ghatName}`
            : `Holy Dip Slot Reserved · ${pass.ghatName}`,
        detail: `${pass.id} · ${pass.partySize} devotee(s) · Window: ${pass.timeSlot}`,
        timestamp: pass.scannedAt || pass.issuedAt || 'Today',
        targetTab: 'passes',
        tone: 'emerald',
      });
    });

    sosFeedbackReports.slice(0, 4).forEach((rep) => {
      items.push({
        id: `act-sos-${rep.id}`,
        category: 'alerts',
        title: `${rep.reportType === 'sos_distress' ? 'SOS Report' : 'Pilgrim Advisory'} · ${rep.ghatName}`,
        detail: rep.rawText.slice(0, 110) + (rep.rawText.length > 110 ? '...' : ''),
        timestamp: rep.timestamp,
        targetTab: 'sentiment-triage',
        tone: 'amber',
      });
    });

    pushNotifications.slice(0, 4).forEach((notif) => {
      items.push({
        id: `act-notif-${notif.id}`,
        category: 'alerts',
        title: notif.title,
        detail: notif.message,
        timestamp: notif.timestamp,
        targetTab: 'ghats',
        tone: 'blue',
      });
    });

    return items;
  }, [pilgrimTags, myPasses, sosFeedbackReports, pushNotifications]);

  const filteredActivity = useMemo(() => {
    if (activityFilter === 'all') return activityFeed;
    return activityFeed.filter((item) => item.category === activityFilter);
  }, [activityFeed, activityFilter]);

  const getWristbandLabel = (color: PilgrimTag['wristbandColor']) => {
    switch (color) {
      case 'amber':
        return 'Senior Citizen (65+)';
      case 'azure':
        return 'Child Safety Lanyard';
      case 'purple':
        return 'PwD / Assisted Access';
      case 'crimson':
        return 'Medical Priority';
      default:
        return 'Standard Devotee';
    }
  };

  const handleCopy = (value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedId(value);
    setTimeout(() => setCopiedId(null), 2200);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftProfile.displayName.trim()) return;
    setProfileInfo({
      displayName: draftProfile.displayName.trim(),
      homeCity: draftProfile.homeCity.trim() || 'Andhra Pradesh',
      emergencyContact: draftProfile.emergencyContact.trim() || '+91 98480 12345',
      bloodGroup: draftProfile.bloodGroup || 'O+ Positive',
    });
    setIsEditingProfile(false);
  };

  const handleSaveEmergencyContacts = (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setContactSavedBanner(null);

    const pName = contactDraft.primary.name.trim();
    const pPhone = contactDraft.primary.phone.trim();
    const sName = contactDraft.secondary.name.trim();
    const sPhone = contactDraft.secondary.phone.trim();

    if (!pName || pPhone.replace(/\D/g, '').length < 7) {
      setContactError('Please enter a valid Primary Contact name and phone number (at least 7 digits).');
      return;
    }

    if ((sName && sPhone.replace(/\D/g, '').length < 7) || (!sName && sPhone)) {
      setContactError('If adding a Secondary Contact, please enter both their name and a valid phone number.');
      return;
    }

    updateEmergencyContacts({
      primary: {
        name: pName,
        phone: pPhone,
        relation: contactDraft.primary.relation || 'Family Member',
      },
      secondary: {
        name: sName,
        phone: sPhone,
        relation: contactDraft.secondary.relation || 'Group Coordinator',
      },
    });

    setProfileInfo((prev) => ({
      ...prev,
      emergencyContact: pPhone,
    }));

    setContactSavedBanner('Primary & Secondary ICE contacts saved and linked to SOS auto-fill.');
    setTimeout(() => setContactSavedBanner(null), 4000);
  };

  const handleSwapContacts = () => {
    setContactError(null);
    setContactDraft((prev) => ({
      ...prev,
      primary: { ...prev.secondary },
      secondary: { ...prev.primary },
    }));
  };

  const handleExportAllJournalsPdf = async () => {
    if (isExportingJournalPdf) return;
    setIsExportingJournalPdf(true);
    setPdfExportNotice(null);
    try {
      const result = await exportRitualJournalPdf({
        pilgrimName: profileInfo.displayName,
        homeCity: profileInfo.homeCity,
        activeSankalpaLabel: activeSankalpa.label,
        ghatName: activeSankalpa.ghatName,
        eventLabel:
          event === 'godavari'
            ? 'Akhanda Godavari Pushkaralu 2027'
            : 'Maha Kumbh Prayagraj',
        currentRecord: dailyRitualRecord,
        sankalpaLabels: sankalpaLabelsMap,
        language,
      });
      const taggedCount = Object.entries(result.emotionalTagCounts || {})
        .filter(([tag, count]) => tag !== 'Untagged' && count > 0)
        .reduce((sum, [, count]) => sum + count, 0);
      setPdfExportNotice({
        type: 'success',
        message:
          result.count > 0
            ? `Compiled ${result.count} past ritual journal ${
                result.count === 1 ? 'entry' : 'entries'
              } (${taggedCount} emotional ${
                taggedCount === 1 ? 'tag' : 'tags'
              }) into ${result.filename}`
            : `Exported printable Ritual Journal PDF (${result.filename})`,
      });
      window.setTimeout(() => setPdfExportNotice(null), 5000);
    } catch {
      setPdfExportNotice({
        type: 'error',
        message: 'Unable to generate Ritual Journal PDF. Please try again.',
      });
    } finally {
      setIsExportingJournalPdf(false);
    }
  };

  return (
    <div className="space-y-6 mb-12">
      {/* Pilgrim Profile Header Card (Zero Gradients, High-Contrast Government Portal Style) */}
      <section className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-orange-600 flex items-center justify-center text-white shrink-0">
              <User className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {profileInfo.displayName}
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  · Pilgrim Companion Profile
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                <span>{profileInfo.homeCity}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">ICE: {profileInfo.emergencyContact}</span>
                <span aria-hidden="true">·</span>
                <span>Blood Group: <strong className="text-slate-800 dark:text-slate-200">{profileInfo.bloodGroup}</strong></span>
                <span aria-hidden="true">·</span>
                <span>
                  Event: {event === 'godavari' ? 'Godavari Pushkaralu 2027' : 'Maha Kumbh Prayagraj'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {offlineMemoryGallery.length} Photos · {offlineAudioGallery.length} Audio
                </span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setProfileViewTab('badges');
                    window.setTimeout(() => {
                      document
                        .getElementById('pilgrim-badges-section')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 50);
                  }}
                  className="font-mono tabular-nums font-bold text-orange-700 dark:text-orange-400 hover:underline cursor-pointer"
                >
                  {badgeSummary.unlockedCount}/{badgeSummary.totalCount} Badges Earned
                </button>
              </div>

              {/* Cloud & Local Sync Status Indicator + Manual Force Sync for Low-Connectivity Areas */}
              <div className="mt-2.5 flex flex-wrap items-center gap-2" role="status" aria-live="polite">
                <div
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold inline-flex flex-wrap items-center gap-1.5 ${
                    dailyRitualStorageError || cloudSyncSnapshot.state === 'error'
                      ? 'bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300'
                      : cloudSyncSnapshot.state === 'syncing' || isSyncingCloud || hasPendingUpload
                      ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-800 text-blue-800 dark:text-blue-300'
                      : cloudSyncSnapshot.state === 'offline'
                      ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                      : cloudSyncSnapshot.state === 'pending'
                      ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                      : cloudSyncSnapshot.state === 'synced'
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-slate-800/80 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {dailyRitualStorageError || cloudSyncSnapshot.state === 'error' ? (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  ) : cloudSyncSnapshot.state === 'syncing' || isSyncingCloud || hasPendingUpload ? (
                    <RefreshCw className="w-3.5 h-3.5 shrink-0 animate-spin" />
                  ) : cloudSyncSnapshot.state === 'offline' ? (
                    <CloudOff className="w-3.5 h-3.5 shrink-0" />
                  ) : cloudSyncSnapshot.state === 'synced' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Cloud className="w-3.5 h-3.5 shrink-0" />
                  )}

                  <span>
                    {dailyRitualStorageError
                      ? 'Local Storage Limit Reached'
                      : cloudSyncSnapshot.state === 'syncing' || isSyncingCloud
                      ? 'Sync Status: Saving ritual logs & journals to cloud...'
                      : cloudSyncSnapshot.state === 'error'
                      ? `Sync Status: Low-Connectivity Retry Needed · Local Copy Safe (${cloudSyncSnapshot.pendingDates.length} day(s) queued)`
                      : cloudSyncSnapshot.state === 'offline'
                      ? `Sync Status: Offline · Saved Locally (${cloudSyncSnapshot.pendingDates.length} day(s) queued for cloud)`
                      : cloudSyncSnapshot.state === 'pending'
                      ? `Sync Status: Pending Cloud Save · ${cloudSyncSnapshot.pendingDates.length} day(s), ${cloudSyncSnapshot.pendingJournalsCount} journal(s)`
                      : cloudSyncSnapshot.state === 'synced'
                      ? `Sync Status: Saved to Cloud · ${cloudSyncSnapshot.syncedDates.length} day(s) & ${cloudSyncSnapshot.totalJournalsCount} journal(s)`
                      : `Sync Status: Local Only · ${cloudSyncSnapshot.totalTrackedDates} day(s) & ${journalEntriesCount} journal(s) cached`}
                  </span>

                  {cloudSyncSnapshot.state === 'synced' && cloudSyncSnapshot.lastCloudSyncedAt && (
                    <span className="font-mono tabular-nums text-[10px] opacity-80">
                      · {cloudSyncSnapshot.lastCloudSyncedAt}
                    </span>
                  )}
                  {cloudSyncSnapshot.state !== 'synced' && offlineSyncStats?.lastSyncedAt && (
                    <span className="font-mono tabular-nums text-[10px] opacity-80">
                      · Local {offlineSyncStats.lastSyncedAt}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleManualForceSync}
                  disabled={isSyncingCloud || isSyncingOfflineProfile}
                  title="Force immediate local verification and cloud Firestore upload (ideal for low-connectivity areas)"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-blue-700 dark:hover:bg-blue-600 text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-3 h-3 shrink-0 ${
                      isSyncingCloud || isSyncingOfflineProfile ? 'animate-spin' : ''
                    }`}
                  />
                  <span>{isSyncingCloud ? 'Syncing...' : 'Force Sync'}</span>
                </button>

                {!cloudSyncSnapshot.isSignedIn ? (
                  <button
                    type="button"
                    onClick={() => signInForCloudSync()}
                    className="px-2.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <LogIn className="w-3 h-3 shrink-0" />
                    <span>Sign In for Cloud Sync</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openAuthModal('customer')}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <User className="w-3 h-3 shrink-0" />
                    <span>{cloudUser?.email ? `Account (${cloudUser.email.split('@')[0]})` : 'Account & Switch Role'}</span>
                  </button>
                )}
              </div>

              {(forceSyncFeedback || cloudSyncError) && (
                <p
                  className={`mt-1.5 text-[11px] font-medium ${
                    cloudSyncError || forceSyncFeedback?.tone === 'error'
                      ? 'text-red-700 dark:text-red-400'
                      : forceSyncFeedback?.tone === 'success'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {forceSyncFeedback?.text || cloudSyncError}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDraftProfile(profileInfo);
                setIsEditingProfile((s) => !s);
              }}
              className="min-h-[40px] px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{isEditingProfile ? 'Cancel Edit' : 'Edit Profile Details'}</span>
            </button>

            <button
              type="button"
              onClick={toggleAccessibilityMode}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                accessibilityMode
                  ? 'bg-amber-600 border-amber-700 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{accessibilityMode ? 'Elder Mode: ON' : 'Elder Mode: OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowMilestoneShareModal(true)}
              title="Generate a shareable Milestone Summary image of your progress and journal highlights"
              className="min-h-[40px] px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>Share Milestone</span>
            </button>

            <button
              type="button"
              onClick={handleExportAllJournalsPdf}
              disabled={isExportingJournalPdf}
              title="Download all saved Ritual Journal reflections and attached photos as a formatted PDF"
              className="min-h-[40px] px-3.5 py-2 bg-blue-700 hover:bg-blue-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <FileDown className="w-4 h-4" />
              <span>
                {isExportingJournalPdf
                  ? 'Exporting PDF...'
                  : totalArchivedJournalCount > 0
                  ? `Export Journal PDF (${totalArchivedJournalCount})`
                  : 'Export Journal PDF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setQrScannerFocus('all')}
              className="min-h-[40px] px-3.5 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-blue-700 dark:hover:bg-blue-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ScanLine className="w-4 h-4" />
              <span>Scan Ghat QR</span>
            </button>

            <button
              type="button"
              onClick={() => setShowBookingModal(true)}
              className="min-h-[40px] px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Book Holy Dip Slot</span>
            </button>
          </div>
        </div>

        {pdfExportNotice && (
          <div
            role="status"
            className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
              pdfExportNotice.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                : 'bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {pdfExportNotice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>{pdfExportNotice.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setPdfExportNotice(null)}
              className="text-current opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss PDF export notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Inline Edit Form */}
        {isEditingProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end text-xs"
          >
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={draftProfile.displayName}
                onChange={(e) => setDraftProfile({ ...draftProfile, displayName: e.target.value })}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Home City / District
              </label>
              <input
                type="text"
                value={draftProfile.homeCity}
                onChange={(e) => setDraftProfile({ ...draftProfile, homeCity: e.target.value })}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Emergency ICE Phone
              </label>
              <input
                type="text"
                value={draftProfile.emergencyContact}
                onChange={(e) =>
                  setDraftProfile({ ...draftProfile, emergencyContact: e.target.value })
                }
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg font-mono text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Blood Group
              </label>
              <select
                value={draftProfile.bloodGroup}
                onChange={(e) => setDraftProfile({ ...draftProfile, bloodGroup: e.target.value })}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="O+ Positive">O+ Positive</option>
                <option value="O- Negative">O- Negative</option>
                <option value="A+ Positive">A+ Positive</option>
                <option value="A- Negative">A- Negative</option>
                <option value="B+ Positive">B+ Positive</option>
                <option value="B- Negative">B- Negative</option>
                <option value="AB+ Positive">AB+ Positive</option>
                <option value="AB- Negative">AB- Negative</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 py-2 px-3 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="p-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg cursor-pointer"
                aria-label="Close edit form"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* 4-Column Summary KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs">
          <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
            <span className="text-slate-500 dark:text-slate-400 text-[11px] block">
              Saved Sankalpa Tags
            </span>
            <span className="font-mono tabular-nums text-lg font-black text-orange-700 dark:text-orange-400">
              {pilgrimTags.length}
            </span>
            <span className="text-[11px] text-slate-600 dark:text-slate-400 block mt-0.5">
              {pilgrimTags.filter((t) => t.isVulnerable).length} Priority / Elder Tags
            </span>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
            <span className="text-slate-500 dark:text-slate-400 text-[11px] block">
              Upcoming Holy Dip Slots
            </span>
            <span className="font-mono tabular-nums text-lg font-black text-emerald-700 dark:text-emerald-400">
              {upcomingPasses.length}
            </span>
            <span className="text-[11px] text-slate-600 dark:text-slate-400 block mt-0.5">
              {completedOrPastPasses.length} Completed / Scanned
            </span>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
            <span className="text-slate-500 dark:text-slate-400 text-[11px] block">
              Devotees in Booked Slots
            </span>
            <span className="font-mono tabular-nums text-lg font-black text-blue-700 dark:text-blue-400">
              {totalPartyMembers}
            </span>
            <span className="text-[11px] text-slate-600 dark:text-slate-400 block mt-0.5">
              Across active E-Passes
            </span>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
            <span className="text-slate-500 dark:text-slate-400 text-[11px] block">
              Recent Activity Items
            </span>
            <span className="font-mono tabular-nums text-lg font-black text-slate-900 dark:text-white">
              {activityFeed.length}
            </span>
            <span className="text-[11px] text-slate-600 dark:text-slate-400 block mt-0.5">
              Lang: {language.toUpperCase()} · Verified Local Cache
            </span>
          </div>
        </div>

        {/* Active Sankalpa Daily Ritual Visual Progress Bar */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Flame className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {getLocalizedText(
                    {
                      en: 'Daily Ritual Completion (Active Sankalpa)',
                      te: 'నిత్య విధుల పురోగతి (చురుకైన సంకల్పం)',
                      hi: 'दैनिक अनुष्ठान प्रगति (सक्रिय संकल्प)',
                      mr: 'दैनंदिन विधी प्रगती (सक्रिय संकल्प)',
                    },
                    language
                  )}
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  · {activeSankalpa.ghatName} · {activeSankalpa.slot}
                  {selectedRitualDateKey !== getTodayDateKey() && (
                    <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400 font-semibold">
                      {' '}
                      · {selectedRitualDateKey}
                    </span>
                  )}
                </span>
                {selectedRitualDateKey !== getTodayDateKey() && (
                  <button
                    type="button"
                    onClick={() => setSelectedRitualDateKey(getTodayDateKey())}
                    className="px-2 py-0.5 bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/40 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 rounded text-[10px] font-bold cursor-pointer transition-colors"
                  >
                    Return to Today
                  </button>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                <span>
                  Morning: <strong className="text-slate-900 dark:text-slate-200">{dailyRitualMetrics.phaseStats.morning.done}/{dailyRitualMetrics.phaseStats.morning.total}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Midday: <strong className="text-slate-900 dark:text-slate-200">{dailyRitualMetrics.phaseStats.midday.done}/{dailyRitualMetrics.phaseStats.midday.total}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Evening: <strong className="text-slate-900 dark:text-slate-200">{dailyRitualMetrics.phaseStats.evening.done}/{dailyRitualMetrics.phaseStats.evening.total}</strong>
                </span>
                {activeSankalpa.isVulnerable && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-700 dark:text-amber-400 font-sans font-semibold">
                      Priority Assisted Sankalpa
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-2 text-xs">
                <label
                  htmlFor="profile-sankalpa-progress-select"
                  className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 whitespace-nowrap"
                >
                  Active Sankalpa:
                </label>
                <select
                  id="profile-sankalpa-progress-select"
                  value={activeSankalpa.id}
                  onChange={(e) => setActiveSankalpaTagId(e.target.value)}
                  className="max-w-[230px] px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                >
                  {sankalpaOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.pilgrimName} ({opt.ghatName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-baseline gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
                <span
                  className={`font-mono tabular-nums text-xl font-black ${
                    dailyRitualMetrics.percentage === 100
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : dailyRitualMetrics.percentage >= 50
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-orange-700 dark:text-orange-400'
                  }`}
                >
                  {dailyRitualMetrics.percentage}%
                </span>
                <span className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400">
                  ({dailyRitualMetrics.completedCount}/{dailyRitualMetrics.totalCount} done)
                </span>
              </div>
            </div>
          </div>

          {/* Visual Progress Track & Fill */}
          <div className="space-y-1.5">
            <div
              role="progressbar"
              aria-label="Daily rituals completion percentage for active Sankalpa"
              aria-valuenow={dailyRitualMetrics.percentage}
              aria-valuemin={0}
              aria-valuemax={100}
              className="w-full h-3.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden"
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  dailyRitualMetrics.percentage === 100
                    ? 'bg-emerald-600'
                    : dailyRitualMetrics.percentage >= 50
                    ? 'bg-amber-500'
                    : 'bg-orange-600'
                }`}
                style={{ width: `${dailyRitualMetrics.percentage}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-1.5 font-medium">
                {dailyRitualMetrics.percentage === 100 ? (
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      All daily rituals completed{' '}
                      {selectedRitualDateKey === getTodayDateKey()
                        ? 'today'
                        : `on ${selectedRitualDateKey}`}{' '}
                      for {activeSankalpa.pilgrimName}.
                    </span>
                  </span>
                ) : (
                  <span>
                    {dailyRitualMetrics.totalCount - dailyRitualMetrics.completedCount} ritual(s) remaining{' '}
                    {selectedRitualDateKey === getTodayDateKey()
                      ? 'today'
                      : `on ${selectedRitualDateKey}`}{' '}
                    for {activeSankalpa.pilgrimName}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <span className="hidden sm:inline font-mono tabular-nums">
                  0% · 25% · 50% · 75% · 100%
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setProfileViewTab('daily-rituals');
                    window.setTimeout(() => {
                      document
                        .getElementById('daily-rituals-tracker')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 50);
                  }}
                  className="text-orange-700 dark:text-orange-400 hover:underline font-bold cursor-pointer whitespace-nowrap"
                >
                  Update Rituals →
                </button>
              </div>
            </div>
          </div>

          {/* Compact Daily Goal Setting Progress Strip (Circumambulations or Meditation Mins) */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {dailyGoalMetrics.goalType === 'circumambulations' ? (
                <Compass className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
              ) : (
                <Target className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-slate-900 dark:text-white">
                    Daily Goal ({dailyGoalMetrics.unitLabel}):
                  </span>
                  <span className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                    {dailyGoalMetrics.current} / {dailyGoalMetrics.target} {dailyGoalMetrics.unitShort}
                  </span>
                  <span
                    className={`font-mono tabular-nums text-[11px] font-bold ${
                      dailyGoalMetrics.achieved
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-orange-700 dark:text-orange-400'
                    }`}
                  >
                    ({dailyGoalMetrics.percentage}%)
                  </span>
                </div>
                <div className="mt-1 w-full sm:w-64 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      dailyGoalMetrics.achieved
                        ? 'bg-emerald-600'
                        : dailyGoalMetrics.percentage >= 50
                        ? 'bg-amber-500'
                        : 'bg-orange-600'
                    }`}
                    style={{ width: `${dailyGoalMetrics.percentage}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  logDailyGoalProgress(
                    dailyGoalMetrics.goalType === 'circumambulations' ? 1 : 5
                  )
                }
                className="px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-orange-500 text-slate-800 dark:text-slate-200 rounded-lg font-mono tabular-nums text-[11px] font-bold cursor-pointer"
              >
                +{dailyGoalMetrics.goalType === 'circumambulations' ? '1 Round' : '5 Min'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileViewTab('daily-goal');
                  window.setTimeout(() => {
                    document
                      .getElementById('daily-goal-tracker')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 50);
                }}
                className="text-[11px] font-bold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                Set Target / Track →
              </button>
            </div>
          </div>
        </div>

        {/* Profile Sub-View Switcher (Quick Access to Progress Charts, Ritual Calendar, Daily Goal, Daily Rituals, Tags & ICE) */}
        <div className="pt-2 flex flex-wrap items-center gap-1.5 text-xs">
          {(
            [
              { id: 'all', label: 'All Profile Sections', icon: User },
              { id: 'affirmation', label: 'Daily Affirmation', icon: Sparkles },
              { id: 'pilgrim-path', label: 'Pilgrim Path', icon: Route },
              { id: 'pilgrim-mentor', label: 'AI Pilgrim Mentor', icon: Landmark },
              { id: 'badges', label: `Badges (${badgeSummary.unlockedCount}/${badgeSummary.totalCount})`, icon: Award },
              { id: 'progress-dashboard', label: 'Progress Charts', icon: BarChart3 },
              { id: 'ritual-calendar', label: 'History & Calendar', icon: Calendar },
              { id: 'daily-goal', label: 'Daily Goal', icon: Target },
              { id: 'daily-rituals', label: 'Daily Rituals', icon: Heart },
              { id: 'notifications', label: 'Push Notifications', icon: Bell },
              { id: 'offline-sync', label: 'Offline Sync & Vault', icon: HardDrive },
              { id: 'tags-safety', label: 'Tags, Slots & ICE', icon: ShieldCheck },
            ] as const
          ).map((sub) => {
            const SubIcon = sub.icon;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setProfileViewTab(sub.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  profileViewTab === sub.id
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-orange-600 dark:border-orange-600'
                    : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                <SubIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{sub.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* AI Daily Spiritual Affirmation & Time-of-Day Quote */}
      {(profileViewTab === 'all' ||
        profileViewTab === 'affirmation' ||
        profileViewTab === 'daily-rituals') && <SankalpaAffirmationSection />}

      {/* Interactive Pilgrim Path & Ghat Journey Timeline */}
      {(profileViewTab === 'all' || profileViewTab === 'pilgrim-path') && (
        <PilgrimPathSection
          onNavigateTab={onNavigateTab}
          onBookSlot={() => setShowBookingModal(true)}
          onOpenDateInTracker={(dateKey) => {
            setSelectedRitualDateKey(dateKey);
            setProfileViewTab('daily-rituals');
            window.setTimeout(() => {
              document
                .getElementById('daily-rituals-tracker')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 50);
          }}
          onOpenDailyRituals={() => {
            setProfileViewTab('daily-rituals');
            window.setTimeout(() => {
              document
                .getElementById('daily-rituals-tracker')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 50);
          }}
        />
      )}

      {/* AI Pilgrim Mentor: Personalized Ritual Advice & Historical Heritage for Visited Ghats */}
      {(profileViewTab === 'all' ||
        profileViewTab === 'pilgrim-mentor' ||
        profileViewTab === 'pilgrim-path') && (
        <PilgrimMentorSection
          onNavigateTab={onNavigateTab}
          onBookSlot={() => setShowBookingModal(true)}
          onOpenDailyRituals={() => {
            setProfileViewTab('daily-rituals');
            window.setTimeout(() => {
              document
                .getElementById('daily-rituals-tracker')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 50);
          }}
        />
      )}

      {/* Pilgrimage Achievements & Badges (Time-of-Day Rituals & Unique Ghats Visited) */}
      {(profileViewTab === 'all' || profileViewTab === 'badges') && (
        <PilgrimBadgesSection
          onBookSlot={() => setShowBookingModal(true)}
          onOpenDailyRituals={() => {
            setProfileViewTab('daily-rituals');
            window.setTimeout(() => {
              document
                .getElementById('daily-rituals-tracker')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 50);
          }}
        />
      )}

      {/* Daily Sadhana Goal Setting & Progress Tracker (Circumambulations or Meditation Minutes) */}
      {(profileViewTab === 'all' ||
        profileViewTab === 'daily-goal' ||
        profileViewTab === 'daily-rituals') && <DailyGoalTrackerSection />}

      {/* Goal-Based Daily Push Notifications (Meditation & Circumambulation Schedules) */}
      {(profileViewTab === 'all' ||
        profileViewTab === 'daily-goal' ||
        profileViewTab === 'notifications') && <GoalPushNotificationSection />}

      {/* Visual Spiritual Progress Dashboard (Recharts Time-Series & Phase Balance) */}
      {(profileViewTab === 'all' ||
        profileViewTab === 'progress-dashboard' ||
        profileViewTab === 'daily-rituals') && (
        <SpiritualProgressDashboard
          onOpenDailyRituals={() => {
            setProfileViewTab('daily-rituals');
            window.setTimeout(() => {
              document
                .getElementById('daily-rituals-tracker')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 50);
          }}
        />
      )}

      {/* Local Ritual Notification System (Focus & Time Zone Aware) */}
      {(profileViewTab === 'all' ||
        profileViewTab === 'daily-rituals' ||
        profileViewTab === 'notifications') && <RitualLocalNotificationPanel />}

      {(profileViewTab === 'all' || profileViewTab === 'tags-safety') && (
      <>
      {/* Main 2-Column Content Split: Saved Sankalpa Tags + Upcoming Holy Dip Slots */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 6 Cols: Saved Sankalpa Tags */}
        <section className="lg:col-span-6 p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                <span>Saved Sankalpa Tags ({pilgrimTags.length})</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Family safety badges &amp; offline scannable medical ICE records.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQrScannerFocus('sankalpa_tag')}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5" />
                <span>Scan Tag QR</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('sankalpa-tags')}
                className="px-3 py-1.5 bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/60 dark:hover:bg-orange-900 text-orange-800 dark:text-orange-300 border border-orange-300 dark:border-orange-800 rounded-lg text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Manage Tags</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {pilgrimTags.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-800 rounded-xl space-y-3">
              <Tag className="w-10 h-10 text-slate-400 mx-auto" />
              <p className="text-xs text-slate-600 dark:text-slate-400">
                No Sankalpa safety tags saved yet. Create a family tag for instant QR identification.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('sankalpa-tags')}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Create First Sankalpa Tag
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {pilgrimTags.map((tag) => {
                const isExpanded = expandedTagId === tag.tagId;
                const qrUrl = qrMap[tag.tagId];

                return (
                  <div
                    key={tag.tagId}
                    className={`p-4 rounded-xl border transition-colors ${
                      isExpanded
                        ? 'bg-orange-50/50 dark:bg-slate-950 border-orange-400 dark:border-orange-700'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {tag.pilgrimName}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            {tag.age} yrs · {getWristbandLabel(tag.wristbandColor)}
                          </span>
                        </div>
                        <div className="text-xs font-mono text-orange-700 dark:text-orange-400 font-semibold">
                          {tag.tagId}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setExpandedTagId(isExpanded ? null : tag.tagId)}
                        className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                        <span>{isExpanded ? 'Hide QR' : 'View QR'}</span>
                      </button>
                    </div>

                    <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{tag.assignedGhatName}</span>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono tabular-nums">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{tag.emergencyContactPhone}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span>Blood: {tag.bloodGroup}</span>
                      </div>
                      <div className="truncate">
                        Slot: <strong className="text-slate-800 dark:text-slate-200">{tag.holyDipTimeSlot}</strong>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-white border border-slate-200 rounded-lg shrink-0">
                            {qrUrl ? (
                              <img
                                src={qrUrl}
                                alt={`QR Code for ${tag.tagId}`}
                                className="w-20 h-20 object-contain"
                              />
                            ) : (
                              <QrCode className="w-20 h-20 text-slate-800" />
                            )}
                          </div>
                          <div className="text-xs space-y-1">
                            <div className="font-semibold text-slate-800 dark:text-slate-200">
                              ICE Contact: {tag.emergencyContactName}
                            </div>
                            {tag.medicalNotes && (
                              <div className="text-[11px] text-amber-800 dark:text-amber-300">
                                Medical Note: {tag.medicalNotes}
                              </div>
                            )}
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Home: {tag.homeCityOrDistrict}
                            </div>
                          </div>
                        </div>

                        <div className="flex sm:flex-col gap-2 w-full sm:w-auto">
                          <button
                            type="button"
                            onClick={() => handleCopy(tag.tagId)}
                            className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            {copiedId === tag.tagId ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy ID</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="flex-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Print</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right 6 Cols: Upcoming Holy Dip Slots */}
        <section className="lg:col-span-6 p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Upcoming Holy Dip Slots ({upcomingPasses.length})</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Reserved express turnstile passes paired with live ghat congestion telemetry.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('passes')}
              className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 rounded-lg text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>All E-Passes</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {upcomingPasses.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-800 rounded-xl space-y-3">
              <CalendarClock className="w-10 h-10 text-slate-400 mx-auto" />
              <p className="text-xs text-slate-600 dark:text-slate-400">
                You have no upcoming holy dip slots booked right now.
              </p>
              <button
                type="button"
                onClick={() => setShowBookingModal(true)}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Book Sacred Dip Slot
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingPasses.map((pass) => {
                const liveGhat = ghats.find((g) => g.id === pass.ghatId);
                const passQr = qrMap[pass.id];
                const isCrowded = (liveGhat?.density ?? 0) >= 3.5;

                return (
                  <div
                    key={pass.id}
                    className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-bold">
                          {pass.id} · ACTIVE SLOT
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                          {pass.ghatName}
                        </h4>
                        <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2 font-mono tabular-nums">
                          <span>{pass.date}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {pass.timeSlot}
                          </span>
                        </div>
                      </div>

                      <div className="p-1.5 bg-white border border-slate-200 rounded-lg shrink-0">
                        {passQr ? (
                          <img
                            src={passQr}
                            alt={`QR for pass ${pass.id}`}
                            className="w-14 h-14 object-contain"
                          />
                        ) : (
                          <QrCode className="w-14 h-14 text-slate-800" />
                        )}
                      </div>
                    </div>

                    {/* Live Ghat Telemetry Context */}
                    <div className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-slate-500" />
                        <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono tabular-nums">
                          {pass.partySize} Devotee{pass.partySize > 1 ? 's' : ''}
                        </span>
                        {pass.specialAssistance && (
                          <span className="text-[11px] text-sky-700 dark:text-sky-400 font-semibold">
                            · Priority Wheelchairs
                          </span>
                        )}
                      </div>
                      {liveGhat && (
                        <div
                          className={`font-mono tabular-nums text-[11px] font-bold flex items-center gap-1 ${
                            isCrowded
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {isCrowded && <AlertTriangle className="w-3.5 h-3.5" />}
                          <span>
                            Live Ghat Density: {liveGhat.density.toFixed(1)} ppl/m² (~{liveGhat.waitTimeMins}m wait)
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        {liveGhat && (
                          <button
                            type="button"
                            onClick={() => setActiveRouteGhat(liveGhat)}
                            className="px-3 py-1.5 bg-blue-700 hover:bg-blue-600 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            <span>Safe Walking Route</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onNavigateTab('passes')}
                          className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          Open E-Pass QR
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => cancelPass(pass.id)}
                        className="px-2.5 py-1.5 text-slate-500 hover:text-red-600 dark:hover:text-red-400 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Cancel Slot</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Primary & Secondary Emergency Contacts (Auto-Filled in SOS Module) */}
      <section className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-red-600 dark:text-red-400" />
              <span>Emergency Contacts (SOS Auto-Fill)</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Save Primary and Secondary In-Case-of-Emergency (ICE) contacts. Automatically pre-filled whenever you open the SOS module.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setQrScannerFocus('emergency_contact')}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ScanLine className="w-3.5 h-3.5" />
              <span>Scan ICE QR</span>
            </button>
            <button
              type="button"
              onClick={handleSwapContacts}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Swap Primary / Secondary</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSosModal(true)}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              <span>Open SOS (Pre-Filled)</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveEmergencyContacts} className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Primary Emergency Contact Card */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0" />
                  <h4 className="text-xs font-black uppercase tracking-wide text-slate-900 dark:text-white">
                    Primary Emergency Contact
                  </h4>
                </div>
                <span className="text-[11px] font-semibold text-red-700 dark:text-red-400">
                  Default SOS Pre-Fill
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Contact Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Sharma"
                    value={contactDraft.primary.name}
                    onChange={(e) =>
                      setContactDraft((prev) => ({
                        ...prev,
                        primary: { ...prev.primary, name: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Mobile Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98480 12345"
                    value={contactDraft.primary.phone}
                    onChange={(e) =>
                      setContactDraft((prev) => ({
                        ...prev,
                        primary: { ...prev.primary, phone: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-xs">
                <div className="flex-1">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Relationship
                  </label>
                  <select
                    value={contactDraft.primary.relation}
                    onChange={(e) =>
                      setContactDraft((prev) => ({
                        ...prev,
                        primary: { ...prev.primary, relation: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="Family Member">Family Member</option>
                    <option value="Spouse">Spouse</option>
                    <option value="Son / Daughter">Son / Daughter</option>
                    <option value="Parent">Parent</option>
                    <option value="Sibling">Sibling</option>
                    <option value="Group Coordinator">Group Coordinator</option>
                    <option value="Friend / Companion">Friend / Companion</option>
                  </select>
                </div>

                {emergencyContacts.primary.phone && (
                  <a
                    href={`tel:${emergencyContacts.primary.phone.replace(/\s+/g, '')}`}
                    className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-emerald-500 text-emerald-700 dark:text-emerald-400 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call Primary</span>
                  </a>
                )}
              </div>
            </div>

            {/* Secondary Emergency Contact Card */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                  <h4 className="text-xs font-black uppercase tracking-wide text-slate-900 dark:text-white">
                    Secondary Emergency Contact
                  </h4>
                </div>
                <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                  Backup &amp; 1-Tap Switch in SOS
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Contact Name (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Lakshmi Narayana"
                    value={contactDraft.secondary.name}
                    onChange={(e) =>
                      setContactDraft((prev) => ({
                        ...prev,
                        secondary: { ...prev.secondary, name: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Mobile Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    placeholder="+91 98660 54321"
                    value={contactDraft.secondary.phone}
                    onChange={(e) =>
                      setContactDraft((prev) => ({
                        ...prev,
                        secondary: { ...prev.secondary, phone: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-xs">
                <div className="flex-1">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Relationship
                  </label>
                  <select
                    value={contactDraft.secondary.relation}
                    onChange={(e) =>
                      setContactDraft((prev) => ({
                        ...prev,
                        secondary: { ...prev.secondary, relation: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="Group Coordinator">Group Coordinator</option>
                    <option value="Family Member">Family Member</option>
                    <option value="Spouse">Spouse</option>
                    <option value="Son / Daughter">Son / Daughter</option>
                    <option value="Parent">Parent</option>
                    <option value="Sibling">Sibling</option>
                    <option value="Friend / Companion">Friend / Companion</option>
                  </select>
                </div>

                {emergencyContacts.secondary.phone && (
                  <a
                    href={`tel:${emergencyContacts.secondary.phone.replace(/\s+/g, '')}`}
                    className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-emerald-500 text-emerald-700 dark:text-emerald-400 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call Secondary</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {contactError && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300">
              {contactError}
            </div>
          )}

          {contactSavedBanner && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{contactSavedBanner}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {emergencyContacts.updatedAt
                ? `Last synced at ${emergencyContacts.updatedAt} · Stored offline on this device`
                : 'Primary & Secondary contacts are automatically pre-filled on SOS trigger'}
            </div>
            <button
              type="submit"
              className="min-h-[40px] px-5 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Emergency Contacts</span>
            </button>
          </div>
        </form>
      </section>
      </>
      )}

      {/* Daily Rituals Tracker Section */}
      {(profileViewTab === 'all' || profileViewTab === 'daily-rituals') && (
        <div id="daily-rituals-tracker">
          <DailyRitualsSection
            onNavigateTab={onNavigateTab}
            onBookSlot={() => setShowBookingModal(true)}
            onOpenCalendar={() => {
              setProfileViewTab('ritual-calendar');
              window.setTimeout(() => {
                document
                  .getElementById('ritual-history-calendar')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 50);
            }}
          />
        </div>
      )}

      {/* Ritual History Calendar & Auspicious Panchang Section */}
      {(profileViewTab === 'all' || profileViewTab === 'ritual-calendar') && (
        <div id="ritual-history-calendar">
          <RitualCalendarSection
            onBookSlot={() => setShowBookingModal(true)}
            onOpenDateInTracker={(dateKey) => {
              setSelectedRitualDateKey(dateKey);
              setProfileViewTab('daily-rituals');
              window.setTimeout(() => {
                document
                  .getElementById('daily-rituals-tracker')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 50);
            }}
          />
        </div>
      )}

      {/* Offline Local Storage Sync & Trek Memory Vault */}
      {(profileViewTab === 'all' || profileViewTab === 'offline-sync') && (
        <OfflineTrekSyncSection />
      )}

      {/* Bottom Full-Width Section: Recent Activity Summary */}
      {(profileViewTab === 'all' || profileViewTab === 'tags-safety') && (
      <section className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Recent Pilgrimage Activity Summary</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Unified timeline of generated Sankalpa tags, holy dip reservations, and safety alerts.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs">
            {(
              [
                { id: 'all', label: 'All Activity' },
                { id: 'tags', label: 'Sankalpa Tags' },
                { id: 'passes', label: 'Dip Slots' },
                { id: 'alerts', label: 'Alerts & Reports' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActivityFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activityFilter === tab.id
                    ? 'bg-slate-900 text-white dark:bg-blue-700'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredActivity.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No activity recorded in this category yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredActivity.map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      item.tone === 'orange'
                        ? 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300'
                        : item.tone === 'emerald'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : item.tone === 'amber'
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                    }`}
                  >
                    {item.category === 'tags' ? (
                      <Tag className="w-4 h-4" />
                    ) : item.category === 'passes' ? (
                      <CalendarClock className="w-4 h-4" />
                    ) : (
                      <Bell className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{item.title}</div>
                    <p className="text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-11 sm:pl-0">
                  <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                    {item.timestamp}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigateTab(item.targetTab)}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg text-[11px] font-semibold cursor-pointer"
                  >
                    Inspect
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      )}

      <ProfileQrScannerModal
        isOpen={qrScannerFocus !== null}
        initialFocus={qrScannerFocus || 'all'}
        onClose={() => setQrScannerFocus(null)}
        onPrimaryIceUpdated={(phone) =>
          setProfileInfo((prev) => ({
            ...prev,
            emergencyContact: phone,
          }))
        }
      />

      <MilestoneShareModal
        isOpen={showMilestoneShareModal}
        onClose={() => setShowMilestoneShareModal(false)}
        pilgrimName={profileInfo.displayName}
        homeCity={profileInfo.homeCity}
        eventLabel={
          event === 'godavari'
            ? 'Akhanda Godavari Pushkaralu 2027'
            : 'Maha Kumbh Prayagraj'
        }
        sankalpaLabel={activeSankalpa.label}
        ghatName={activeSankalpa.ghatName}
        currentRecord={dailyRitualRecord}
        todayCompletedCount={dailyRitualMetrics.completedCount}
        todayTotalCount={dailyRitualMetrics.totalCount}
        todayPercentage={dailyRitualMetrics.percentage}
        dailyGoalMetrics={dailyGoalMetrics}
      />
    </div>
  );
};
