import React, { useState, useEffect, useRef } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { LostFoundReport, LostFoundCategory, LostFoundStatus } from '../types';
import { INITIAL_LOST_AND_FOUND_REPORTS } from '../data/mockData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { dispatchOrQueueSync } from '../lib/liveSyncService';
import {
  collection,
  limit,
  onSnapshot,
  doc,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Search,
  UserPlus,
  Package,
  Users,
  Camera,
  Upload,
  PhoneCall,
  MapPin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Megaphone,
  Filter,
  Eye,
  Sparkles,
  RefreshCw,
  X,
  Phone,
  Shield,
  Tag,
  Check,
} from 'lucide-react';

export const LostAndFoundPortal: React.FC = () => {
  const {
    ghats,
    t,
    addAuditLog,
    sendLocalPushNotification,
    mode,
    isAuthorityAuthorized,
    authorityUser,
    cloudUser,
  } = usePushkar();

  const [reports, setReports] = useState<LostFoundReport[]>(() => {
    try {
      const saved = localStorage.getItem('pushkar_lost_and_found');
      return saved ? JSON.parse(saved) : INITIAL_LOST_AND_FOUND_REPORTS;
    } catch {
      return INITIAL_LOST_AND_FOUND_REPORTS;
    }
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'family_member' | 'missing_item'>('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'searching' | 'sighted' | 'recovered' | 'reunited'>('all');
  const [selectedGhatFilter, setSelectedGhatFilter] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [inspectReport, setInspectReport] = useState<LostFoundReport | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Form State
  const [formCategory, setFormCategory] = useState<LostFoundCategory>('family_member');
  const [formItemType, setFormItemType] = useState('Child');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formGhat, setFormGhat] = useState(ghats[0]?.name || 'Pushkar Ghat');
  const [formContactName, setFormContactName] = useState('');
  const [formContactPhone, setFormContactPhone] = useState('');
  const [formNativePlace, setFormNativePlace] = useState('');
  const [formSpokenLanguages, setFormSpokenLanguages] = useState('Telugu');
  const [formPhotoData, setFormPhotoData] = useState<string>('');
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Real-time Firestore sync gated on verified auth & role (Zero-Trust Query Enforcer)
  useEffect(() => {
    if (!cloudUser || !cloudUser.emailVerified) return;
    let unsubscribe: (() => void) | undefined;
    try {
      const reportsQuery = isAuthorityAuthorized
        ? query(collection(db, 'lost_and_found'), limit(100))
        : query(collection(db, 'lost_and_found'), where('reporterUid', '==', cloudUser.uid), limit(50));

      unsubscribe = onSnapshot(
        reportsQuery,
        (snapshot) => {
          if (!snapshot.empty) {
            const remoteData: LostFoundReport[] = snapshot.docs.map(
              (d) => ({ id: d.id, ...d.data() } as LostFoundReport)
            );
            const mergedMap = new Map<string, LostFoundReport>();
            INITIAL_LOST_AND_FOUND_REPORTS.forEach((r) => mergedMap.set(r.id, r));
            remoteData.forEach((r) => mergedMap.set(r.id, r));
            const mergedList = Array.from(mergedMap.values()).sort((a, b) => (b.id > a.id ? 1 : -1));
            setReports(mergedList);
            try {
              localStorage.setItem('pushkar_lost_and_found', JSON.stringify(mergedList));
            } catch {}
          }
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, 'lost_and_found');
          } catch {
            // Structured context logged cleanly
          }
        }
      );
    } catch (e) {
      console.warn('Firebase init offline:', e);
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [cloudUser?.uid, cloudUser?.emailVerified, isAuthorityAuthorized]);

  // Handle Photo File Upload with Canvas compression
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Compress to max 500x500 for fast real-time loading
        const canvas = document.createElement('canvas');
        const maxDim = 500;
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
          setFormPhotoData(compressedDataUrl);
          setPhotoPreview(compressedDataUrl);
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formContactPhone.trim()) return;

    setIsSubmitting(true);
    const newId = `LF-2027-${Math.floor(100 + Math.random() * 900)}`;
    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' (Today)';

    const newReport: LostFoundReport = {
      id: newId,
      category: formCategory,
      itemType: formItemType,
      title: formTitle.trim(),
      description: formDescription.trim(),
      lastSeenGhat: formGhat,
      contactName: formContactName.trim() || 'Pilgrim Family',
      contactPhone: formContactPhone.trim(),
      status: 'searching',
      photoDataUrl: formPhotoData || undefined,
      reportedAt: nowStr,
      spokenLanguages: formSpokenLanguages ? [formSpokenLanguages] : undefined,
      nativePlace: formNativePlace.trim() || undefined,
    };

    // Update local state immediately
    const updated = [newReport, ...reports];
    setReports(updated);
    try {
      localStorage.setItem('pushkar_lost_and_found', JSON.stringify(updated));
    } catch {}

    // Persist to Express full-stack backend (with offline sync queue)
    dispatchOrQueueSync('/api/lost-found', 'POST', {
      id: newId,
      reporterUid: cloudUser?.uid || 'guest',
      name: newReport.title,
      age: 0,
      gender: 'Other',
      lastSeenGhat: newReport.lastSeenGhat,
      clothingDesc: newReport.description,
      contactPhone: newReport.contactPhone,
      status: 'searching',
      reportedAt: newReport.reportedAt,
      spokenLanguages: newReport.spokenLanguages || ['Telugu'],
      nativePlace: newReport.nativePlace || 'Andhra Pradesh',
    });

    // Mirror to Firestore real-time collection when authenticated
    if (cloudUser && cloudUser.emailVerified) {
      try {
        await setDoc(doc(db, 'lost_and_found', newId), {
          ...newReport,
          reporterUid: cloudUser.uid,
        });
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.CREATE, `lost_and_found/${newId}`);
        } catch {
          // Structured error logged; offline/Express persistence remains active
        }
      }
    }

    addAuditLog({
      agency: 'police_sdrf',
      officerName: 'Help Desk Volunteer',
      designation: 'Lost & Found Dispatcher',
      action: `Logged New ${formCategory === 'family_member' ? 'Missing Person' : 'Lost Item'}: ${formTitle}`,
      sector: formGhat,
      justification: `Ticket ${newId} published to volunteer network for tracking.`,
    });

    sendLocalPushNotification(
      `New ${formCategory === 'family_member' ? 'Missing Person' : 'Lost Property'} Alert`,
      `${formTitle} reported at ${formGhat}. Help desks and volunteers notified.`,
      'general'
    );

    setFeedbackMsg(`Report ${newId} broadcasted to all ghat volunteers!`);
    setTimeout(() => setFeedbackMsg(null), 4000);

    // Reset Form
    setFormTitle('');
    setFormDescription('');
    setFormContactName('');
    setFormContactPhone('');
    setFormNativePlace('');
    setFormPhotoData('');
    setPhotoPreview('');
    setShowAddModal(false);
    setIsSubmitting(false);
  };

  const handleUpdateStatus = async (reportId: string, newStatus: LostFoundStatus, volunteerName: string) => {
    const updated = reports.map((r) =>
      r.id === reportId ? { ...r, status: newStatus, updatedByVolunteer: volunteerName } : r
    );
    setReports(updated);
    try {
      localStorage.setItem('pushkar_lost_and_found', JSON.stringify(updated));
    } catch {}

    // Sync to Express backend (protected by Authority Bearer token)
    const mappedServerStatus =
      newStatus === 'reunited' || newStatus === 'recovered'
        ? 'reunited'
        : newStatus === 'sighted'
        ? 'located'
        : 'searching';
    dispatchOrQueueSync(`/api/lost-found/${encodeURIComponent(reportId)}`, 'PATCH', {
      status: mappedServerStatus,
    });

    // Push update to Firestore when authenticated as Authority
    if (cloudUser && cloudUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'lost_and_found', reportId), {
          status: newStatus,
          updatedByVolunteer: volunteerName,
        });
      } catch (e) {
        try {
          handleFirestoreError(e, OperationType.UPDATE, `lost_and_found/${reportId}`);
        } catch {
          // Structured error logged
        }
      }
    }

    const item = reports.find((r) => r.id === reportId);
    if (item) {
      addAuditLog({
        agency: 'police_sdrf',
        officerName: volunteerName,
        designation: 'Field Volunteer',
        action: `Status Updated: ${item.title} -> ${newStatus.toUpperCase()}`,
        sector: item.lastSeenGhat,
        justification: `Volunteer confirmed report status change.`,
      });

      sendLocalPushNotification(
        `Lost & Found Update: ${item.title}`,
        `Status updated to "${newStatus.toUpperCase()}" by ${volunteerName}.`,
        'general'
      );
    }

    setFeedbackMsg(`Status for ticket ${reportId} updated to ${newStatus.toUpperCase()}!`);
    setTimeout(() => setFeedbackMsg(null), 4000);

    if (inspectReport?.id === reportId) {
      setInspectReport((prev) => (prev ? { ...prev, status: newStatus, updatedByVolunteer: volunteerName } : null));
    }
  };

  // Filtered reports
  const filteredReports = reports.filter((r) => {
    const matchesSearch =
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.lastSeenGhat.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.contactName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.contactPhone.includes(searchQuery);

    const matchesCategory =
      selectedCategory === 'all' ? true : r.category === selectedCategory;

    const matchesStatus =
      selectedStatus === 'all' ? true : r.status === selectedStatus;

    const matchesGhat =
      selectedGhatFilter === 'all' ? true : r.lastSeenGhat.toLowerCase().includes(selectedGhatFilter.toLowerCase());

    return matchesSearch && matchesCategory && matchesStatus && matchesGhat;
  });

  const searchingCount = reports.filter((r) => r.status === 'searching').length;
  const reunitedCount = reports.filter((r) => r.status === 'reunited' || r.status === 'recovered').length;

  return (
    <div className="space-y-6 mb-12">
      {/* Top Banner with Clean Light Aesthetics */}
      <div className="p-6 bg-orange-50/70 dark:bg-slate-900 border border-orange-200 dark:border-slate-800 rounded-2xl shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-orange-600 flex items-center justify-center text-white shadow-sm">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  Real-Time Lost & Found Desk
                </h2>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300/60 dark:border-emerald-800">
                  Live Volunteer Sync
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Report missing family members or lost belongings with photos. Synchronized across all watchtowers, aid booths, and megaphone units.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAddModal(true)}
              className="py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-md shadow-orange-600/30 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Report Missing Person / Item</span>
            </button>
          </div>
        </div>

        {/* Live Counters */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5 pt-4 border-t border-orange-200/60 dark:border-slate-800 text-xs">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Active Missing Reports:</span>
            <span className="font-bold text-red-600 dark:text-red-400 font-mono text-sm">{searchingCount} Under Active Search</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Reunited & Recovered Today:</span>
            <span className="font-bold text-emerald-700 dark:text-emerald-400 font-mono text-sm">
              {reunitedCount} Successfully Reunited
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Volunteer Network:</span>
            <span className="font-bold text-sky-700 dark:text-sky-400 font-mono text-sm">14 Aid Posts Active</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Database Synchronization:</span>
            <span className="font-bold text-slate-900 dark:text-white font-mono text-sm">Cloud Firestore Live</span>
          </div>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 rounded-xl text-xs font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, item type, clothing, ghat, or phone number..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                selectedCategory === 'all'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All ({reports.length})
            </button>
            <button
              onClick={() => setSelectedCategory('family_member')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                selectedCategory === 'family_member'
                  ? 'bg-white dark:bg-slate-800 text-orange-600 dark:text-orange-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Missing People ({reports.filter((r) => r.category === 'family_member').length})</span>
            </button>
            <button
              onClick={() => setSelectedCategory('missing_item')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                selectedCategory === 'missing_item'
                  ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Lost Belongings ({reports.filter((r) => r.category === 'missing_item').length})</span>
            </button>
          </div>
        </div>

        {/* Secondary Filters */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <span className="text-slate-400 font-medium">Filter Status:</span>
          <button
            onClick={() => setSelectedStatus('all')}
            className={`px-2.5 py-1 rounded-lg border text-xs ${
              selectedStatus === 'all'
                ? 'bg-slate-800 text-white border-slate-700'
                : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
            }`}
          >
            All Status
          </button>
          <button
            onClick={() => setSelectedStatus('searching')}
            className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${
              selectedStatus === 'searching'
                ? 'bg-red-600 text-white border-red-700'
                : 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900/60'
            }`}
          >
            Searching ({reports.filter((r) => r.status === 'searching').length})
          </button>
          <button
            onClick={() => setSelectedStatus('sighted')}
            className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${
              selectedStatus === 'sighted'
                ? 'bg-amber-600 text-white border-amber-700'
                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-900/60'
            }`}
          >
            Sighted ({reports.filter((r) => r.status === 'sighted').length})
          </button>
          <button
            onClick={() => setSelectedStatus('recovered')}
            className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${
              selectedStatus === 'recovered'
                ? 'bg-emerald-600 text-white border-emerald-700'
                : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/60'
            }`}
          >
            Recovered / Reunited ({reports.filter((r) => r.status === 'recovered' || r.status === 'reunited').length})
          </button>
        </div>
      </div>

      {/* Searchable Grid for Volunteers to Track */}
      {filteredReports.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <Search className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-white mb-1">No Matching Reports Found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-4">
            Try adjusting your search keywords or clear filters to view all entries tracked by volunteers.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
              setSelectedStatus('all');
            }}
            className="py-2 px-4 bg-orange-600 text-white text-xs font-bold rounded-xl"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredReports.map((report) => {
            const isPerson = report.category === 'family_member';
            const isSearching = report.status === 'searching';
            const isSighted = report.status === 'sighted';
            const isReunited = report.status === 'reunited' || report.status === 'recovered';

            return (
              <div
                key={report.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Photo Thumbnail or Fallback Header */}
                  <div className="relative h-44 bg-slate-100 dark:bg-slate-950 overflow-hidden">
                    {report.photoDataUrl ? (
                      <img
                        src={report.photoDataUrl}
                        alt={report.title}
                        className="w-full h-full object-cover object-center"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-slate-100 dark:bg-slate-950">
                        {isPerson ? (
                          <Users className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-1" />
                        ) : (
                          <Package className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-1" />
                        )}
                        <span className="text-[11px] font-medium text-slate-500">No Photo Attached</span>
                      </div>
                    )}

                    {/* Category & Status Floating Badges */}
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm backdrop-blur-md ${
                          isPerson
                            ? 'bg-orange-600/90 text-white'
                            : 'bg-blue-600/90 text-white'
                        }`}
                      >
                        {isPerson ? 'Family Member' : 'Lost Item'}
                      </span>
                      {report.itemType && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900/80 text-white backdrop-blur-md">
                          {report.itemType}
                        </span>
                      )}
                    </div>

                    <div className="absolute top-2.5 right-2.5">
                      <span
                        className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full shadow-sm ${
                          isSearching
                            ? 'bg-red-600 text-white animate-pulse'
                            : isSighted
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-emerald-600 text-white'
                        }`}
                      >
                        {report.status}
                      </span>
                    </div>

                    <div className="absolute bottom-2 left-2.5 bg-black/60 backdrop-blur-sm text-white px-2 py-0.5 rounded text-[10px] font-mono">
                      {report.id}
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-4 space-y-2.5">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">
                        {report.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                        {report.description}
                      </p>
                    </div>

                    <div className="space-y-1 text-xs pt-1 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                        <span className="truncate">Last Seen: <strong>{report.lastSeenGhat}</strong></span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-[11px]">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>Reported: {report.reportedAt}</span>
                      </div>
                      {report.updatedByVolunteer && (
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                          ✓ {report.updatedByVolunteer}
                        </div>
                      )}
                    </div>

                    {/* Contact Family Box */}
                    <div className="p-2.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                      <div className="text-xs">
                        <span className="text-[10px] text-slate-400 block">Reporter / Family Contact:</span>
                        <span className="font-semibold text-slate-900 dark:text-white">{report.contactName}</span>
                      </div>
                      <a
                        href={`tel:${report.contactPhone}`}
                        className="py-1 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1 shadow-sm"
                      >
                        <Phone className="w-3 h-3" />
                        <span>Call</span>
                      </a>
                    </div>
                  </div>
                </div>

                {/* Authority Action Toolbar vs Pilgrim Help Desk Status */}
                <div className="p-3 bg-slate-50 dark:bg-slate-950/80 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                  {mode === 'command' && isAuthorityAuthorized ? (
                    <>
                      <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                        Command Action:
                      </span>
                      <div className="flex items-center gap-1.5">
                        {report.status !== 'sighted' && report.status !== 'reunited' && (
                          <button
                            onClick={() =>
                              handleUpdateStatus(
                                report.id,
                                'sighted',
                                authorityUser?.displayName || 'Authority Field Desk'
                              )
                            }
                            className="px-2 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg text-[11px] font-bold transition-all cursor-pointer"
                          >
                            Mark Sighted
                          </button>
                        )}

                        {report.status !== 'reunited' && report.status !== 'recovered' && (
                          <button
                            onClick={() =>
                              handleUpdateStatus(
                                report.id,
                                isPerson ? 'reunited' : 'recovered',
                                authorityUser?.displayName || 'Authority Help Desk'
                              )
                            }
                            className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold transition-all cursor-pointer"
                          >
                            {isPerson ? 'Mark Reunited' : 'Mark Recovered'}
                          </button>
                        )}

                        <button
                          onClick={() => setInspectReport(report)}
                          className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="text-[11px] font-semibold text-slate-500">
                        Control Desk Tracking Active · Call 1077 for updates
                      </span>
                      <button
                        onClick={() => setInspectReport(report)}
                        className="px-2.5 py-1 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        title="View Details"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New Report Modal with Photo Upload */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-orange-600" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Report Missing Person or Lost Item
                </h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
              {/* Category Segmented Picker */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setFormCategory('family_member');
                    setFormItemType('Child');
                  }}
                  className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    formCategory === 'family_member'
                      ? 'bg-orange-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Missing Family Member</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormCategory('missing_item');
                    setFormItemType('Wallet / Cash');
                  }}
                  className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    formCategory === 'missing_item'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Package className="w-4 h-4" />
                  <span>Lost Belonging / Item</span>
                </button>
              </div>

              {/* Title & Specific Item Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {formCategory === 'family_member' ? 'Person Name *' : 'Item Name / Brand *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder={formCategory === 'family_member' ? 'e.g. Ramesh (8 yrs old)' : 'e.g. Brown Leather Wallet with Aadhaar'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Specific Classification
                  </label>
                  {formCategory === 'family_member' ? (
                    <select
                      value={formItemType}
                      onChange={(e) => setFormItemType(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                    >
                      <option value="Child (Under 12)">Child (Under 12)</option>
                      <option value="Elderly Parent (65+)">Elderly Parent (65+)</option>
                      <option value="Adult / Pilgrim">Adult / Pilgrim</option>
                      <option value="Special Assistance / PwD">Special Assistance / PwD</option>
                    </select>
                  ) : (
                    <select
                      value={formItemType}
                      onChange={(e) => setFormItemType(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                    >
                      <option value="Wallet / Cash / Cards">Wallet / Cash / Cards</option>
                      <option value="Mobile Phone / Gadget">Mobile Phone / Gadget</option>
                      <option value="Travel Bag / Luggage">Travel Bag / Luggage</option>
                      <option value="Gold / Jewelry / Chain">Gold / Jewelry / Chain</option>
                      <option value="Aadhaar / ID Documents">Aadhaar / ID Documents</option>
                      <option value="Puja Items / Brass Ware">Puja Items / Brass Ware</option>
                    </select>
                  )}
                </div>
              </div>

              {/* Photo Upload Zone */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Upload Photo (Crucial for Quick Identification)
                </label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="p-4 bg-slate-50 dark:bg-slate-950 border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-orange-500 rounded-xl cursor-pointer flex items-center justify-center gap-4 transition-all text-center"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                  {photoPreview ? (
                    <div className="flex items-center gap-3">
                      <img
                        src={photoPreview}
                        alt="Upload preview"
                        className="w-16 h-16 rounded-lg object-cover border border-slate-200"
                      />
                      <div className="text-left text-xs">
                        <span className="font-bold text-emerald-600 block">Photo Attached ✓</span>
                        <span className="text-[11px] text-slate-400">Click to change photo</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Camera className="w-6 h-6 text-orange-600 mx-auto" />
                      <div className="font-semibold text-slate-700 dark:text-slate-300">
                        Click or drag to upload recent photo / camera snapshot
                      </div>
                      <div className="text-[11px] text-slate-400">
                        PNG, JPG, or WEBP (auto-compressed for real-time delivery)
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Detailed Description */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Physical Description / Identification Marks *
                </label>
                <textarea
                  required
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder={
                    formCategory === 'family_member'
                      ? 'Clothing color, height, silver bangles, spectacles, or distinctive marks...'
                      : 'Color, brand, keychains, distinguishing scratches, or contents inside...'
                  }
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                />
              </div>

              {/* Last Seen Ghat & Contact */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Last Seen Ghat / Sector
                  </label>
                  <select
                    value={formGhat}
                    onChange={(e) => setFormGhat(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                  >
                    {ghats.map((g) => (
                      <option key={g.id} value={g.name}>
                        {g.name.split('(')[0]}
                      </option>
                    ))}
                    <option value="Railway Station Approach">Railway Station Approach</option>
                    <option value="Morampudi Satellite Hub">Morampudi Satellite Hub</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Emergency Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={formContactPhone}
                    onChange={(e) => setFormContactPhone(e.target.value)}
                    placeholder="+91 98480 12345"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-orange-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Contact Person Name
                  </label>
                  <input
                    type="text"
                    value={formContactName}
                    onChange={(e) => setFormContactName(e.target.value)}
                    placeholder="e.g. Srinivas Rao (Father)"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Home District / Town
                  </label>
                  <input
                    type="text"
                    value={formNativePlace}
                    onChange={(e) => setFormNativePlace(e.target.value)}
                    placeholder="e.g. Visakhapatnam / Warangal"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-orange-600/30 cursor-pointer"
                >
                  {isSubmitting ? 'Publishing Report...' : 'Publish to Volunteer Network'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspect Report Modal */}
      {inspectReport && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="font-mono text-orange-600 font-bold">{inspectReport.id}</span>
              <button
                onClick={() => setInspectReport(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            {inspectReport.photoDataUrl && (
              <img
                src={inspectReport.photoDataUrl}
                alt={inspectReport.title}
                className="w-full h-56 object-cover rounded-xl border border-slate-200 dark:border-slate-800"
              />
            )}

            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{inspectReport.title}</h3>
              <p className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                {inspectReport.description}
              </p>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
              <div>Last Seen: <strong>{inspectReport.lastSeenGhat}</strong></div>
              <div>Reported: <strong>{inspectReport.reportedAt}</strong></div>
              <div>Contact: <strong>{inspectReport.contactName} ({inspectReport.contactPhone})</strong></div>
              {inspectReport.nativePlace && <div>Native Place: <strong>{inspectReport.nativePlace}</strong></div>}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <a
                href={`tel:${inspectReport.contactPhone}`}
                className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call Reporter</span>
              </a>
              <button
                onClick={() => setInspectReport(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
