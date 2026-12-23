import React, { useMemo, useRef, useState } from 'react';
import {
  HardDrive,
  RefreshCw,
  Download,
  Upload,
  Wifi,
  WifiOff,
  CheckCircle2,
  Camera,
  Calendar,
  MapPin,
  X,
  Database,
  AlertTriangle,
  Mic,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
} from 'lucide-react';
import { usePushkar } from '../context/PushkarContext';
import { getLocalizedText } from '../lib/translations';
import { DEFAULT_DAILY_RITUALS, getTodayDateKey } from '../lib/dailyRituals';
import {
  StoredMemoryEntry,
  buildOfflineProfileArchive,
  formatStorageBytes,
} from '../lib/offlineProfileSync';
import { formatAudioDuration } from './RitualAudioRecorderModal';

export const OfflineTrekSyncSection: React.FC = () => {
  const {
    language,
    isOnline,
    offlineSyncStats,
    isSyncingOfflineProfile,
    offlineMemoryGallery,
    offlineAudioGallery,
    syncOfflineProfileNow,
    importOfflineProfileBackup,
    dailyRitualRecord,
    cloudSyncSnapshot,
    isSyncingCloud,
    cloudSyncError,
    forceSyncCloudNow,
    signInForCloudSync,
    signOutCloudSync,
  } = usePushkar();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const [selectedMemory, setSelectedMemory] = useState<StoredMemoryEntry | null>(null);

  const ritualLookup = useMemo(() => {
    const map = new Map<string, string>();
    [...DEFAULT_DAILY_RITUALS, ...(dailyRitualRecord.customRituals || [])].forEach((r) => {
      map.set(r.id, getLocalizedText(r.title, language));
    });
    return map;
  }, [dailyRitualRecord.customRituals, language]);

  const showStatus = (tone: 'success' | 'error', text: string) => {
    setStatusMessage({ tone, text });
    window.setTimeout(() => setStatusMessage(null), 5000);
  };

  const handleManualSync = async () => {
    const stats = await syncOfflineProfileNow();
    const cloudRes = await forceSyncCloudNow();
    if (cloudRes) {
      showStatus(
        'success',
        `Cloud & local synced at ${cloudRes.syncedAtDisplay} · ${cloudRes.uploadedCount} day(s) pushed to Firestore · ${stats.daysTracked} local day(s), ${stats.memoryPhotosCount} photo(s).`
      );
    } else if (!cloudSyncSnapshot.isSignedIn) {
      showStatus(
        'success',
        `Local vault synced at ${stats.lastSyncedAt} · ${stats.daysTracked} day(s), ${stats.totalCompletedEntries} ritual(s), ${stats.memoryPhotosCount} photo(s). Sign in to mirror ritual logs & journals to Cloud.`
      );
    } else {
      showStatus(
        'error',
        `Local vault synced at ${stats.lastSyncedAt}, but cloud sync could not complete (${cloudSyncError || 'low connectivity'}). Tap Force Sync when signal stabilizes.`
      );
    }
  };

  const handleExportArchive = () => {
    try {
      const payload = buildOfflineProfileArchive();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `pushkar-pilgrim-offline-backup-${getTodayDateKey()}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      showStatus(
        'success',
        `Downloaded offline backup (${Object.keys(payload.dailyRitualRecords).length} day(s) & ${offlineMemoryGallery.length} memory photo(s)).`
      );
    } catch {
      showStatus('error', 'Could not create offline backup archive.');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await importOfflineProfileBackup(text);
      showStatus(
        'success',
        `Restored ${res.restoredDays} ritual day(s) and ${res.restoredPhotos} memory photo(s) to local storage.`
      );
    } catch {
      showStatus(
        'error',
        'Invalid backup file. Please select a valid Pilgrim Profile offline JSON backup.'
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const headingText = getLocalizedText(
    {
      en: 'Offline Local Storage Sync & Trek Memory Vault',
      te: 'ఆఫ్‌లైన్ లోకల్ స్టోరేజ్ సింక్ & యాత్రా జ్ఞాపకాల భద్రత',
      hi: 'ऑफ़लाइन लोकल स्टोरेज सिंक एवं यात्रा स्मृति संग्रह',
      mr: 'ऑफलाइन लोकल स्टोरेज सिंक व यात्रा स्मृती संग्रह',
    },
    language
  );

  const subheadingText = getLocalizedText(
    {
      en: 'Automatically mirrors your Sankalpa ritual progress and camera memories to browser localStorage & IndexedDB for remote treks without mobile signal.',
      te: 'మొబైల్ సిగ్నల్ లేని సుదూర యాత్రలలో కూడా మీ నిత్య విధులు మరియు ఫోటోలు ఆఫ్‌లైన్‌లో అందుబాటులో ఉంటాయి.',
      hi: 'बिना मोबाइल नेटवर्क वाली दूरस्थ तीर्थ यात्राओं में भी आपकी अनुष्ठान प्रगति और फ़ोटो ऑफ़लाइन सुरक्षित रहती हैं।',
      mr: 'मोबाईल नेटवर्क नसलेल्या दूरच्या यात्रेदरम्यानही तुमची विधी प्रगती व फोटो ऑफलाइन सुरक्षित राहतात.',
    },
    language
  );

  return (
    <section className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-5">
      {/* Header & Connectivity Status */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <HardDrive className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {headingText}
            </h3>
            <span
              className={`text-xs font-semibold flex items-center gap-1 ${
                isOnline
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5" />
                  <span>Online · Auto-Synced</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5" />
                  <span>Offline Trek Mode · Local Vault Active</span>
                </>
              )}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            {subheadingText}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={handleManualSync}
            disabled={isSyncingOfflineProfile || isSyncingCloud}
            className="min-h-[38px] px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-blue-700 dark:hover:bg-blue-600 text-white rounded-xl font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                isSyncingOfflineProfile || isSyncingCloud ? 'animate-spin' : ''
              }`}
            />
            <span>{isSyncingCloud ? 'Force Syncing...' : 'Force Sync'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportArchive}
            className="min-h-[38px] px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Backup</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
            aria-label="Restore Pilgrim Profile offline backup JSON"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[38px] px-3.5 py-1.5 bg-white hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Restore Backup</span>
          </button>
        </div>
      </div>

      {/* Sync Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Synced Pilgrimage Days
          </span>
          <span className="font-mono tabular-nums text-lg font-black text-slate-900 dark:text-white">
            {offlineSyncStats?.daysTracked ?? 1}
          </span>
          <span className="text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums block mt-0.5">
            {offlineSyncStats?.totalCompletedEntries ?? 0} ritual check-offs saved
          </span>
        </div>

        <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Offline Photos &amp; Audio
          </span>
          <span className="font-mono tabular-nums text-lg font-black text-orange-700 dark:text-orange-400">
            {offlineMemoryGallery.length} / {offlineAudioGallery.length}
          </span>
          <span className="text-[11px] text-slate-600 dark:text-slate-400 block mt-0.5">
            Photos · Audio clips stored offline
          </span>
        </div>

        <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Local Vault Footprint
          </span>
          <span className="font-mono tabular-nums text-lg font-black text-blue-700 dark:text-blue-400">
            {formatStorageBytes(offlineSyncStats?.storageBytes ?? 0)}
          </span>
          <span className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-1 mt-0.5">
            <Database className="w-3 h-3 shrink-0" />
            <span>
              {offlineSyncStats?.indexedDbMirrored
                ? 'localStorage + IndexedDB'
                : 'localStorage Cache'}
            </span>
          </span>
        </div>

        <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Last Local Sync
          </span>
          <span className="font-mono tabular-nums text-lg font-black text-emerald-700 dark:text-emerald-400">
            {offlineSyncStats?.lastSyncedAt || 'Synced'}
          </span>
          <span className="text-[11px] text-slate-600 dark:text-slate-400 block mt-0.5">
            Cross-tab auto-sync active
          </span>
        </div>
      </div>

      {/* Cloud Firestore Backup & Low-Connectivity Queue Status */}
      <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {cloudSyncSnapshot.state === 'offline' ? (
              <CloudOff className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            ) : cloudSyncSnapshot.state === 'synced' ? (
              <Cloud className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <Cloud className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            )}
            <span className="font-bold text-slate-900 dark:text-white">
              Cloud Firestore Sync (Ritual Logs &amp; Journals)
            </span>
            <span
              className={`font-semibold text-[11px] ${
                cloudSyncSnapshot.state === 'synced'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : cloudSyncSnapshot.state === 'error'
                  ? 'text-red-700 dark:text-red-400'
                  : cloudSyncSnapshot.state === 'pending' || cloudSyncSnapshot.state === 'offline'
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {cloudSyncSnapshot.state === 'synced'
                ? 'All recent logs saved to cloud'
                : cloudSyncSnapshot.state === 'syncing'
                ? 'Uploading...'
                : cloudSyncSnapshot.state === 'pending'
                ? `${cloudSyncSnapshot.pendingDates.length} day(s) pending upload`
                : cloudSyncSnapshot.state === 'offline'
                ? `Offline · ${cloudSyncSnapshot.pendingDates.length} day(s) queued`
                : cloudSyncSnapshot.state === 'error'
                ? 'Low-connectivity retry needed'
                : 'Sign in required'}
            </span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            {cloudSyncSnapshot.isSignedIn
              ? `Signed in as ${cloudSyncSnapshot.userEmail || 'Pilgrim'} · ${cloudSyncSnapshot.syncedDates.length}/${cloudSyncSnapshot.totalTrackedDates} ritual day(s) & ${cloudSyncSnapshot.totalJournalsCount - cloudSyncSnapshot.pendingJournalsCount}/${cloudSyncSnapshot.totalJournalsCount} journal entry(ies) backed up in cloud (binary photos & voice clips stay in local IndexedDB).`
              : 'Sign in with Google to back up ritual progress, goal logs, moods, and journal reflections across devices while keeping heavy photos/audio fast in local IndexedDB.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
          {cloudSyncSnapshot.isSignedIn ? (
            <>
              <button
                type="button"
                onClick={handleManualSync}
                disabled={isSyncingCloud}
                className="min-h-[36px] px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                <span>Force Cloud Sync</span>
              </button>
              <button
                type="button"
                onClick={() => signOutCloudSync()}
                className="min-h-[36px] px-3 py-1.5 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => signInForCloudSync()}
              className="min-h-[36px] px-3.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In with Google to Sync Cloud</span>
            </button>
          )}
        </div>
      </div>

      {statusMessage && (
        <div
          className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            statusMessage.tone === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-800 text-red-800 dark:text-red-200'
          }`}
        >
          {statusMessage.tone === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Offline Memory Photos Gallery (All Tracked Days) */}
      <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-orange-600 dark:text-orange-400" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Synced Offline Digital Memories ({offlineMemoryGallery.length})
            </h4>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Tap any photo to view offline details or save to device
          </span>
        </div>

        {offlineMemoryGallery.length === 0 ? (
          <div className="p-6 text-center bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-800 rounded-xl text-xs text-slate-600 dark:text-slate-400">
            No ritual memory photos captured yet. Complete a Daily Ritual and tap <strong>Add Photo</strong> to store it here for offline trek access.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {offlineMemoryGallery.map((entry) => {
              const title = ritualLookup.get(entry.ritualId) || 'Sacred Pilgrimage Ritual';
              return (
                <button
                  key={entry.key}
                  type="button"
                  onClick={() => setSelectedMemory(entry)}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-orange-500 dark:hover:border-orange-600 text-left flex items-center gap-3 transition-colors cursor-pointer"
                >
                  <div className="w-20 h-16 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 bg-slate-200 dark:bg-slate-800">
                    <img
                      src={entry.photo.dataUrl}
                      alt={`Offline memory for ${title}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1 text-xs">
                    <div className="font-bold text-slate-900 dark:text-white truncate">
                      {entry.photo.caption || title}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                      {title}
                      {entry.source === 'journal' ? ' · Journal' : ''}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>{entry.dateKey}</span>
                      </span>
                      <span>·</span>
                      <span>{entry.photo.capturedAt}</span>
                    </div>
                    {entry.photo.ghatName && (
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{entry.photo.ghatName}</span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Offline Audio Reflections Vault */}
      <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Mic className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Synced Offline Audio Reflections ({offlineAudioGallery.length})
            </h4>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Mirrored across localStorage &amp; IndexedDB for offline playback
          </span>
        </div>

        {offlineAudioGallery.length === 0 ? (
          <div className="p-5 text-center bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-800 rounded-xl text-xs text-slate-600 dark:text-slate-400">
            No audio reflections recorded yet. Open any completed ritual journal and tap <strong>Record Audio</strong> to save a short voice reflection offline.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {offlineAudioGallery.map((item) => {
              const title = ritualLookup.get(item.ritualId) || 'Sacred Pilgrimage Ritual';
              return (
                <div
                  key={item.key}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white truncate">
                      {title}
                    </span>
                    <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                      {formatAudioDuration(item.audio.durationSeconds)} · {item.dateKey}
                    </span>
                  </div>
                  <audio controls src={item.audio.dataUrl} className="w-full h-9" />
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="truncate">
                      Recorded {item.audio.recordedAt}
                      {item.ghatName ? ` · ${item.ghatName}` : ''}
                    </span>
                    <a
                      href={item.audio.dataUrl}
                      download={`ritual-audio-${item.dateKey}-${item.ritualId}.webm`}
                      className="text-blue-700 dark:text-blue-400 hover:underline font-semibold flex items-center gap-1 shrink-0"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Offline Memory Lightbox Viewer */}
      {selectedMemory && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedMemory(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {ritualLookup.get(selectedMemory.ritualId) || 'Synced Ritual Memory'}
                </h4>
                <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {selectedMemory.dateKey} · {selectedMemory.photo.capturedAt}
                  {selectedMemory.photo.ghatName ? ` · ${selectedMemory.photo.ghatName}` : ''}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedMemory(null)}
                aria-label="Close synced memory preview"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-slate-950 flex items-center justify-center">
              <img
                src={selectedMemory.photo.dataUrl}
                alt="Offline synced ritual memory"
                className="max-h-[65vh] w-auto rounded-lg object-contain"
              />
            </div>

            <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-slate-700 dark:text-slate-300 font-medium">
                {selectedMemory.photo.caption || 'Stored in Offline Trek Vault'}
              </span>

              <a
                href={selectedMemory.photo.dataUrl}
                download={`pushkar-memory-${selectedMemory.dateKey}.jpg`}
                className="min-h-[38px] px-3.5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Photo</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
