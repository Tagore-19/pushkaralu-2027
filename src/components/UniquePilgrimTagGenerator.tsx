import React, { useState, useEffect, useRef } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { PilgrimTag } from '../types';
import QRCode from 'qrcode';
import {
  Tag,
  ShieldCheck,
  User,
  Phone,
  Heart,
  Plus,
  Printer,
  Download,
  AlertTriangle,
  Sparkles,
  QrCode,
  MapPin,
  Clock,
  CheckCircle2,
  Filter,
  Eye,
  FileBadge,
} from 'lucide-react';

export const UniquePilgrimTagGenerator: React.FC = () => {
  const { pilgrimTags, createPilgrimTag, ghats, event, t } = usePushkar();

  const [selectedTag, setSelectedTag] = useState<PilgrimTag>(pilgrimTags[0]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [qrCanvasMap, setQrCanvasMap] = useState<Record<string, string>>({});
  const [filterType, setFilterType] = useState<'all' | 'vulnerable' | 'elderly' | 'child'>('all');
  const [copySuccess, setCopySuccess] = useState<string | null>(null);

  // New Tag Form State
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState<number>(45);
  const [newGender, setNewGender] = useState<'male' | 'female' | 'other'>('male');
  const [newBloodGroup, setNewBloodGroup] = useState('O+ Positive');
  const [newEmergencyPhone, setNewEmergencyPhone] = useState('');
  const [newEmergencyName, setNewEmergencyName] = useState('');
  const [newHomeCity, setNewHomeCity] = useState('');
  const [newGhatId, setNewGhatId] = useState(ghats[0]?.id || 'saraswati-ghat');
  const [newTimeSlot, setNewTimeSlot] = useState('08:00 AM - 10:00 AM');
  const [newMedicalNotes, setNewMedicalNotes] = useState('');
  const [newMeetingPoint, setNewMeetingPoint] = useState(
    ghats[0]?.defaultMeetingPoint || 'Pillar 22 — Saraswati RO Mandapam'
  );
  const [newPreferredLang, setNewPreferredLang] = useState<'te' | 'hi' | 'mr' | 'en'>('te');
  const [isVulnerable, setIsVulnerable] = useState(false);
  const [wristbandColor, setWristbandColor] = useState<'emerald' | 'amber' | 'azure' | 'purple' | 'crimson'>('emerald');

  // Auto-flag vulnerability based on age
  useEffect(() => {
    if (newAge >= 65) {
      setIsVulnerable(true);
      setWristbandColor('amber');
    } else if (newAge <= 12) {
      setIsVulnerable(true);
      setWristbandColor('azure');
    }
  }, [newAge]);

  // Generate QR code data URLs for tags
  useEffect(() => {
    pilgrimTags.forEach(async (tag) => {
      try {
        const url = await QRCode.toDataURL(tag.qrCodeData, {
          width: 240,
          margin: 1,
          color: {
            dark: '#0f172a',
            light: '#ffffff',
          },
        });
        setQrCanvasMap((prev) => ({ ...prev, [tag.tagId]: url }));
      } catch (err) {
        console.error('QR generation error for tag:', tag.tagId, err);
      }
    });
  }, [pilgrimTags]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmergencyPhone.trim()) return;

    const assignedGhatObj = ghats.find((g) => g.id === newGhatId) || ghats[0];

    const tag = createPilgrimTag({
      pilgrimName: newName.trim(),
      age: Number(newAge),
      gender: newGender,
      bloodGroup: newBloodGroup,
      emergencyContactPhone: newEmergencyPhone.trim(),
      emergencyContactName: newEmergencyName.trim() || 'Family Member',
      homeCityOrDistrict: newHomeCity.trim() || 'Andhra Pradesh',
      assignedGhatId: assignedGhatObj.id,
      assignedGhatName: assignedGhatObj.name.split('(')[0].trim(),
      holyDipTimeSlot: newTimeSlot,
      isVulnerable,
      wristbandColor,
      medicalNotes: newMedicalNotes.trim() || undefined,
      familyMeetingPoint: newMeetingPoint.trim() || assignedGhatObj.defaultMeetingPoint,
      preferredLanguage: newPreferredLang,
    });

    setSelectedTag(tag);
    setShowCreateModal(false);
    // Reset form
    setNewName('');
    setNewEmergencyPhone('');
    setNewEmergencyName('');
    setNewHomeCity('');
    setNewMedicalNotes('');
  };

  const filteredTags = pilgrimTags.filter((tag) => {
    if (filterType === 'vulnerable') return tag.isVulnerable;
    if (filterType === 'elderly') return tag.age >= 65;
    if (filterType === 'child') return tag.age <= 12;
    return true;
  });

  const handleCopyTag = (tagId: string) => {
    navigator.clipboard?.writeText(tagId);
    setCopySuccess(tagId);
    setTimeout(() => setCopySuccess(null), 3000);
  };

  const getWristbandBadge = (color: PilgrimTag['wristbandColor']) => {
    switch (color) {
      case 'emerald':
        return { bg: 'bg-emerald-50 text-emerald-800 border-emerald-300', label: 'Standard Devotee' };
      case 'amber':
        return { bg: 'bg-amber-50 text-amber-900 border-amber-300', label: 'Senior Citizen (65+)' };
      case 'azure':
        return { bg: 'bg-sky-50 text-sky-800 border-sky-300', label: 'Child Safety Lanyard' };
      case 'purple':
        return { bg: 'bg-purple-50 text-purple-800 border-purple-300', label: 'Special Assistance / PwD' };
      case 'crimson':
        return { bg: 'bg-rose-50 text-rose-800 border-rose-300', label: 'Medical Alert' };
    }
  };

  return (
    <div className="space-y-6 mb-12">
      {/* Top Banner with Clean Light Aesthetics */}
      <div className="p-6 bg-orange-50/70 dark:bg-slate-900 border border-orange-200 dark:border-slate-800 rounded-2xl shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-orange-600 flex items-center justify-center text-white shadow-sm">
              <Tag className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  Unique Digital "Sankalpa Tags"
                </h2>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300 border border-orange-300/60 dark:border-orange-800">
                  Anti-Lost Child & Elder Safety
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Each pilgrim is issued an immutable, high-entropy unique tag with scannable medical ICE & emergency contact data.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCreateModal(true)}
              className="py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-md shadow-orange-600/30 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Generate New Pilgrim Tag</span>
            </button>
          </div>
        </div>

        {/* Info Highlights */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5 pt-4 border-t border-orange-200/60 dark:border-slate-800 text-xs">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Total Consecrated Tags:</span>
            <span className="font-bold text-slate-900 dark:text-white font-mono text-sm">{pilgrimTags.length} Registered</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Vulnerable Devotees Tracked:</span>
            <span className="font-bold text-amber-700 dark:text-amber-400 font-mono text-sm">
              {pilgrimTags.filter((t) => t.isVulnerable).length} (Elderly / Children)
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Volunteer Verification:</span>
            <span className="font-bold text-emerald-700 dark:text-emerald-400 font-mono text-sm">Offline QR Compatible</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Wristband System:</span>
            <span className="font-bold text-sky-700 dark:text-sky-400 font-mono text-sm">Color-Coded Lanyards</span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Layout: Tag Showcase Badge (Left) + Family Tag Directory (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 5 Cols: High-Resolution Printable Wristband & Digital Lanyard Badge */}
        {selectedTag && (
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-md space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tracking-wider uppercase">
                Digital Lanyard & Wristband Preview
              </span>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                  getWristbandBadge(selectedTag.wristbandColor).bg
                }`}
              >
                {getWristbandBadge(selectedTag.wristbandColor).label}
              </span>
            </div>

            {/* Visual Consecrated Card Cardboard Design */}
            <div className="relative rounded-2xl overflow-hidden border-2 border-orange-300 dark:border-orange-700/60 bg-amber-50/40 dark:bg-slate-800 p-5 shadow-sm">
              {/* Card Header */}
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-orange-700 dark:text-orange-400">
                    {event === 'godavari' ? 'Godavari Pushkaralu 2027 Rajahmundry' : 'Maha Kumbh Prayagraj 2025-2027'}
                  </div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight mt-0.5">
                    {selectedTag.pilgrimName}
                  </h3>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {selectedTag.age} Years · {selectedTag.gender.toUpperCase()} · Blood: <strong className="text-slate-900 dark:text-white">{selectedTag.bloodGroup}</strong>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">TAG ID</div>
                  <div className="text-xs font-black font-mono text-orange-600 dark:text-orange-400">
                    {selectedTag.tagId}
                  </div>
                </div>
              </div>

              {/* QR Code Matrix + Location Grid */}
              <div className="flex items-center gap-4 bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 mb-4">
                <div className="shrink-0 bg-white p-1 rounded-lg border border-slate-200 shadow-inner">
                  {qrCanvasMap[selectedTag.tagId] ? (
                    <img
                      src={qrCanvasMap[selectedTag.tagId]}
                      alt="Pilgrim Emergency Tag QR"
                      className="w-24 h-24 object-contain"
                    />
                  ) : (
                    <div className="w-24 h-24 bg-slate-100 flex items-center justify-center text-slate-400">
                      <QrCode className="w-8 h-8 animate-pulse" />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5 text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-slate-400 dark:text-slate-500 block">Assigned Sacred Ghat</span>
                    <span className="font-bold text-slate-900 dark:text-white">{selectedTag.assignedGhatName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-slate-400 dark:text-slate-500 block">Holy Dip Slot</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300 font-mono">{selectedTag.holyDipTimeSlot}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-slate-400 dark:text-slate-500 block">Home District</span>
                    <span className="text-slate-600 dark:text-slate-400">{selectedTag.homeCityOrDistrict}</span>
                  </div>
                  {selectedTag.familyMeetingPoint && (
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-sky-600 dark:text-sky-400 block">Family Reunion Pillar</span>
                      <span className="font-semibold text-sky-800 dark:text-sky-300">{selectedTag.familyMeetingPoint}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Emergency ICE Contact Banner (In Case of Emergency) */}
              <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl mb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-black text-red-900 dark:text-red-300">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>EMERGENCY ICE CONTACT:</span>
                  </div>
                  <a
                    href={`tel:${selectedTag.emergencyContactPhone}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
                  >
                    <Phone className="w-3 h-3" />
                    <span>Call ICE</span>
                  </a>
                </div>
                <div className="text-xs text-red-950 dark:text-red-200 font-semibold mt-1">
                  {selectedTag.emergencyContactName}:{' '}
                  <span className="font-mono tracking-wide">{selectedTag.emergencyContactPhone}</span>
                </div>
                {selectedTag.medicalNotes && (
                  <div className="text-[11px] text-red-800 dark:text-red-400 mt-1 italic">
                    Medical Alert: {selectedTag.medicalNotes}
                  </div>
                )}
              </div>

              {/* Tag Footer Barcode Representation */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>State Endowments & Police Verified</span>
                </div>
                <div className="font-mono text-slate-400">Issued: {selectedTag.issuedAt}</div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => handleCopyTag(selectedTag.tagId)}
                className="flex-1 py-2 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                {copySuccess === selectedTag.tagId ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Tag ID Copied!</span>
                  </>
                ) : (
                  <>
                    <FileBadge className="w-3.5 h-3.5 text-slate-500" />
                    <span>Copy Tag ID</span>
                  </>
                )}
              </button>

              <button
                onClick={() => window.print()}
                className="py-2 px-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                title="Print Waterproof Wristband"
              >
                <Printer className="w-3.5 h-3.5 text-slate-500" />
                <span>Print</span>
              </button>
            </div>
          </div>
        )}

        {/* Right 7 Cols: All Consecrated Pilgrim Tags Directory */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Family & Pilgrim Tag Ledger ({filteredTags.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Select any devotee below to load their digital wristband QR and emergency details.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl text-xs font-medium">
              <button
                onClick={() => setFilterType('all')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  filterType === 'all'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                All ({pilgrimTags.length})
              </button>
              <button
                onClick={() => setFilterType('vulnerable')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  filterType === 'vulnerable'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Vulnerable
              </button>
              <button
                onClick={() => setFilterType('elderly')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  filterType === 'elderly'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Elders (65+)
              </button>
              <button
                onClick={() => setFilterType('child')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  filterType === 'child'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Children
              </button>
            </div>
          </div>

          {/* List of Tags */}
          <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
            {filteredTags.map((tag) => {
              const isSelected = selectedTag?.tagId === tag.tagId;
              const badge = getWristbandBadge(tag.wristbandColor);

              return (
                <div
                  key={tag.tagId}
                  onClick={() => setSelectedTag(tag)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 ${
                    isSelected
                      ? 'bg-orange-50/70 dark:bg-orange-950/30 border-orange-400 dark:border-orange-600 shadow-sm'
                      : 'bg-slate-50/70 hover:bg-slate-100 dark:bg-slate-950/60 dark:hover:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-800 dark:text-slate-200 font-bold shrink-0 shadow-sm">
                      <User className="w-5 h-5 text-orange-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900 dark:text-white">
                          {tag.pilgrimName}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.bg}`}>
                          {badge.label}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-orange-700 dark:text-orange-400 font-semibold">{tag.tagId}</span>
                        <span>·</span>
                        <span>{tag.assignedGhatName}</span>
                        <span>·</span>
                        <span>Slot: {tag.holyDipTimeSlot}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right text-xs">
                      <span className="text-[10px] text-slate-400 block">ICE Contact:</span>
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                        {tag.emergencyContactPhone}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedTag(tag);
                      }}
                      className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:text-orange-600 transition-colors shadow-sm"
                      title="Inspect Wristband QR"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Generate New Tag Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-5">
              <div className="flex items-center gap-2.5">
                <Tag className="w-5 h-5 text-orange-600" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Issue Unique Pilgrim "Sankalpa Tag"
                </h3>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Pilgrim Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Venkata Satyanarayana"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-orange-500 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Age *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={110}
                    value={newAge}
                    onChange={(e) => setNewAge(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-orange-500 text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Gender
                  </label>
                  <select
                    value={newGender}
                    onChange={(e) => setNewGender(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-orange-500 text-slate-900 dark:text-white"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Blood Group
                  </label>
                  <select
                    value={newBloodGroup}
                    onChange={(e) => setNewBloodGroup(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-orange-500 text-slate-900 dark:text-white"
                  >
                    <option value="O+ Positive">O+ Positive</option>
                    <option value="A+ Positive">A+ Positive</option>
                    <option value="B+ Positive">B+ Positive</option>
                    <option value="AB+ Positive">AB+ Positive</option>
                    <option value="O- Negative">O- Negative</option>
                    <option value="A- Negative">A- Negative</option>
                    <option value="B- Negative">B- Negative</option>
                    <option value="AB- Negative">AB- Negative</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Emergency ICE Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={newEmergencyPhone}
                    onChange={(e) => setNewEmergencyPhone(e.target.value)}
                    placeholder="+91 98480 12345"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-orange-500 text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ICE Contact Name & Relation
                  </label>
                  <input
                    type="text"
                    value={newEmergencyName}
                    onChange={(e) => setNewEmergencyName(e.target.value)}
                    placeholder="e.g. Ramesh (Son)"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-orange-500 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Assigned Sacred Ghat
                  </label>
                  <select
                    value={newGhatId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setNewGhatId(nextId);
                      const found = ghats.find((g) => g.id === nextId);
                      if (found?.defaultMeetingPoint) {
                        setNewMeetingPoint(found.defaultMeetingPoint);
                      }
                    }}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-orange-500 text-slate-900 dark:text-white"
                  >
                    {ghats.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name.split('(')[0]} ({g.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Time Slot
                  </label>
                  <select
                    value={newTimeSlot}
                    onChange={(e) => setNewTimeSlot(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-orange-500 text-slate-900 dark:text-white font-mono"
                  >
                    <option value="04:30 AM - 06:30 AM">04:30 AM - 06:30 AM (Brahma Muhurat)</option>
                    <option value="06:30 AM - 08:30 AM">06:30 AM - 08:30 AM (Morning Dip)</option>
                    <option value="08:30 AM - 10:30 AM">08:30 AM - 10:30 AM</option>
                    <option value="10:30 AM - 12:30 PM">10:30 AM - 12:30 PM (Midday)</option>
                    <option value="02:00 PM - 04:00 PM">02:00 PM - 04:00 PM (Relaxed Slot)</option>
                    <option value="04:00 PM - 06:00 PM">04:00 PM - 06:00 PM (Sunset Dip)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Family Meeting Point Pillar
                  </label>
                  <input
                    type="text"
                    value={newMeetingPoint}
                    onChange={(e) => setNewMeetingPoint(e.target.value)}
                    placeholder="e.g. Pillar 22 — Saraswati RO Mandapam"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-orange-500 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Spoken Language (For Volunteers)
                  </label>
                  <select
                    value={newPreferredLang}
                    onChange={(e) => setNewPreferredLang(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-orange-500 text-slate-900 dark:text-white"
                  >
                    <option value="te">Telugu (తెలుగు)</option>
                    <option value="hi">Hindi (हिंदी)</option>
                    <option value="mr">Marathi (मराठी)</option>
                    <option value="en">English</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Home City / District
                </label>
                <input
                  type="text"
                  value={newHomeCity}
                  onChange={(e) => setNewHomeCity(e.target.value)}
                  placeholder="e.g. Kakinada, East Godavari / Warangal"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-orange-500 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Medical Notes / Allergies (Optional)
                </label>
                <input
                  type="text"
                  value={newMedicalNotes}
                  onChange={(e) => setNewMedicalNotes(e.target.value)}
                  placeholder="e.g. Diabetic, pacemaker, or walking stick needed"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:border-orange-500 text-slate-900 dark:text-white"
                />
              </div>

              {/* Special Vulnerability Checkbox */}
              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900 dark:text-white block">Special Care & Assisted Flag</span>
                  <span className="text-[11px] text-slate-600 dark:text-slate-400">
                    Enables express volunteer escort & high-visibility yellow lanyard.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={isVulnerable}
                  onChange={(e) => setIsVulnerable(e.target.checked)}
                  className="w-4 h-4 text-orange-600 rounded border-slate-300 focus:ring-orange-500 cursor-pointer"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-orange-600/30 cursor-pointer"
                >
                  Generate Unique Tag
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
