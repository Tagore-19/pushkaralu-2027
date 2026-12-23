import React, { useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { MissingPerson } from '../types';
import {
  Users,
  Search,
  UserPlus,
  PhoneCall,
  MapPin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Megaphone,
} from 'lucide-react';

export const MissingPersonSection: React.FC = () => {
  const {
    missingPersons,
    reportMissingPerson,
    updateMissingStatus,
    ghats,
    language,
  } = usePushkar();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'searching' | 'located'>('all');
  const [showAddForm, setShowAddForm] = useState(false);

  // New report form states
  const [name, setName] = useState('');
  const [age, setAge] = useState<number>(8);
  const [gender, setGender] = useState<'male' | 'female' | 'child'>('child');
  const [clothes, setClothes] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [lastSeenGhat, setLastSeenGhat] = useState(ghats[0]?.name || 'Pushkar Ghat');
  const [nativePlace, setNativePlace] = useState('');
  const [spokenLang, setSpokenLang] = useState('Telugu');

  const filteredPersons = missingPersons.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.clothesDescription.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.lastSeenGhat.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === 'all' ? true : p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contactPhone.trim() || !clothes.trim()) return;

    reportMissingPerson({
      name: name.trim(),
      age: Number(age),
      gender,
      clothesDescription: clothes.trim(),
      contactPerson: contactName.trim() || 'Family Member',
      contactPhone: contactPhone.trim(),
      lastSeenGhat,
      spokenLanguages: [spokenLang],
      nativePlace: nativePlace.trim() || 'Andhra Pradesh',
    });

    // Reset and close
    setName('');
    setClothes('');
    setContactName('');
    setContactPhone('');
    setNativePlace('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6 mb-8">
      {/* Top Banner & Control Area */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-orange-400" />
            <span>Missing Family & Child Reunion Portal</span>
          </h2>
          <div className="text-xs text-slate-400 mt-1 flex items-center gap-2">
            <span>Direct Sync with Megaphone Desks</span>
            <span aria-hidden="true">·</span>
            <span>Child Protection Units Active</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-400 font-medium">
              {missingPersons.filter((p) => p.status === 'located' || p.status === 'reunited').length} Reunited Today
            </span>
          </div>
        </div>

        <button
          onClick={() => setShowAddForm(true)}
          className="py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-xs font-bold text-white rounded-xl transition-all flex items-center gap-2 shadow-md shadow-orange-600/30 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Report Missing Pilgrim</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-900 border border-slate-800 rounded-2xl">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, clothes color, or ghat..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-orange-500"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            All Reports ({missingPersons.length})
          </button>
          <button
            onClick={() => setStatusFilter('searching')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer ${
              statusFilter === 'searching'
                ? 'bg-red-950 text-red-200 border border-red-800/50'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Actively Searching ({missingPersons.filter((p) => p.status === 'searching').length})
          </button>
          <button
            onClick={() => setStatusFilter('located')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer ${
              statusFilter === 'located'
                ? 'bg-emerald-950 text-emerald-200 border border-emerald-800/50'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Safe at Camp ({missingPersons.filter((p) => p.status === 'located').length})
          </button>
        </div>
      </div>

      {/* Grid of Missing Persons Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredPersons.map((person) => {
          const isSearching = person.status === 'searching';
          return (
            <div
              key={person.id}
              className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                isSearching
                  ? 'bg-slate-900 border-red-900/40 hover:border-red-700/60'
                  : 'bg-slate-900/60 border-slate-800'
              }`}
            >
              <div>
                {/* Status and Timestamp Header */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <div className="text-[11px] font-mono text-slate-500">
                      ID: {person.id} · Reported {person.reportedAt}
                    </div>
                    <h3 className="text-base font-bold text-white mt-0.5">
                      {person.name}
                    </h3>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {person.age} years old · {person.gender === 'child' ? 'Child' : person.gender === 'female' ? 'Female' : 'Male'} · {person.nativePlace}
                    </div>
                  </div>

                  <div
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border ${
                      isSearching
                        ? 'bg-red-950/60 border-red-800/60 text-red-300'
                        : 'bg-emerald-950/60 border-emerald-800/60 text-emerald-300'
                    }`}
                  >
                    {isSearching ? 'Actively Searching' : 'Located at Safe Camp'}
                  </div>
                </div>

                {/* Last Seen & Physical Clues */}
                <div className="space-y-2 text-xs p-3 bg-slate-950 rounded-xl border border-slate-800/80 mb-4">
                  <div className="flex items-start gap-2 text-slate-300">
                    <MapPin className="w-3.5 h-3.5 text-orange-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-slate-400 text-[11px] block">Last Seen Location:</span>
                      <span className="font-medium text-white">{person.lastSeenGhat}</span>
                    </div>
                  </div>

                  <div className="text-slate-300 pt-2 border-t border-slate-900">
                    <span className="text-slate-400 text-[11px] block">Clothing & Appearance:</span>
                    <span className="text-amber-200 font-medium">{person.clothesDescription}</span>
                  </div>

                  <div className="text-slate-400 text-[11px] pt-1">
                    Spoken Languages: <span className="text-slate-200">{person.spokenLanguages.join(', ')}</span>
                  </div>
                </div>
              </div>

              {/* Contact and Status Actions */}
              <div className="space-y-2 pt-3 border-t border-slate-800">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Contact: {person.contactPerson}</span>
                  <a
                    href={`tel:${person.contactPhone}`}
                    className="text-orange-400 font-bold hover:underline flex items-center gap-1"
                  >
                    <PhoneCall className="w-3 h-3" />
                    <span>{person.contactPhone}</span>
                  </a>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  {isSearching ? (
                    <button
                      onClick={() => updateMissingStatus(person.id, 'located')}
                      className="w-full py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-700/40 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark Located at Camp</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => updateMissingStatus(person.id, 'reunited')}
                      className="w-full py-1.5 px-3 bg-emerald-900/40 border border-emerald-700/50 text-emerald-200 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Reunited With Family</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Report Modal */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full shadow-2xl p-6 my-6">
            <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-orange-500" />
              <span>Report Missing Pilgrim / Child</span>
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Details will be instantly relayed to all sector PA systems, police booths, and volunteer groups.
            </p>

            <form onSubmit={handleReportSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Missing Person’s Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Varun Kumar"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Approximate Age
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={100}
                    value={age}
                    onChange={(e) => setAge(parseInt(e.target.value, 10) || 1)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                  >
                    <option value="child">Child (Under 14)</option>
                    <option value="female">Elderly / Adult Female</option>
                    <option value="male">Elderly / Adult Male</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Primary Spoken Language
                  </label>
                  <input
                    type="text"
                    value={spokenLang}
                    onChange={(e) => setSpokenLang(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Last Seen Location / Ghat
                </label>
                <select
                  value={lastSeenGhat}
                  onChange={(e) => setLastSeenGhat(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                >
                  {ghats.map((g) => (
                    <option key={g.id} value={g.name}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Distinctive Clothes & Identifiable Marks
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Green saree with red border, wearing gold nose pin, holding red bag..."
                  value={clothes}
                  onChange={(e) => setClothes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Your Name (Guardian)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. R. Prasad"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Your Contact Phone
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 94401..."
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="py-2 px-4 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 bg-orange-600 hover:bg-orange-700 text-xs font-bold text-white rounded-xl transition-all cursor-pointer shadow"
                >
                  Broadcast Missing Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
