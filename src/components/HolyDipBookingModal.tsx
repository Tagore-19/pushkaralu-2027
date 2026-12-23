import React, { useMemo, useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { AUSPICIOUS_SLOTS } from '../data/mockData';
import { HolyDipPass, Language } from '../types';
import { PassQrCodeCanvas } from './PassQrCodeCanvas';
import { downloadPassQrCardPng, getPassVerificationCode } from '../lib/passQrUtils';
import { getLocalizedGhatName, getLocalizedText } from '../lib/translations';
import {
  X,
  Ticket,
  Download,
  AlertCircle,
  Minus,
  Plus,
} from 'lucide-react';

export const HolyDipBookingModal: React.FC = () => {
  const {
    showBookingModal,
    setShowBookingModal,
    ghats,
    selectedGhat,
    bookDipPass,
    event,
    language,
  } = usePushkar();

  const sortedGhats = useMemo(
    () => [...ghats].sort((a, b) => a.density - b.density),
    [ghats]
  );

  const initialGhatId = selectedGhat?.id || sortedGhats[0]?.id || 'saraswati-ghat';
  const initialGhatObj = ghats.find((g) => g.id === initialGhatId) || sortedGhats[0];

  const [pilgrimName, setPilgrimName] = useState('');
  const [pilgrimPhone, setPilgrimPhone] = useState('');
  const [partySize, setPartySize] = useState(2);
  const [selectedGhatId, setSelectedGhatId] = useState(initialGhatId);
  const [timeSlot, setTimeSlot] = useState(AUSPICIOUS_SLOTS[1].time);
  const [specialAssistance, setSpecialAssistance] = useState(false);
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(language);
  const [familyMeetingPoint, setFamilyMeetingPoint] = useState(
    initialGhatObj?.defaultMeetingPoint || 'Main Ghat Helpdesk Pillar'
  );
  const [issuedPass, setIssuedPass] = useState<HolyDipPass | null>(null);

  if (!showBookingModal) return null;

  const targetGhatObj = ghats.find((g) => g.id === selectedGhatId) || sortedGhats[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pilgrimName.trim() || !pilgrimPhone.trim()) return;

    const todayLabel = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const pass = bookDipPass({
      pilgrimName: pilgrimName.trim(),
      pilgrimPhone: pilgrimPhone.trim(),
      partySize,
      date: todayLabel,
      timeSlot,
      ghatId: selectedGhatId,
      ghatName: targetGhatObj.name,
      specialAssistance,
      preferredLanguage,
      familyMeetingPoint: familyMeetingPoint.trim() || targetGhatObj.defaultMeetingPoint || 'Main Ghat Helpdesk Pillar',
    });

    setIssuedPass(pass);
  };

  const handleClose = () => {
    setShowBookingModal(false);
    setIssuedPass(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Book Holy Dip QR Pass"
        className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden my-6"
      >
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-600/20 border border-orange-500/40 flex items-center justify-center text-orange-400">
              <Ticket className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white">
                {issuedPass
                  ? getLocalizedText(
                      {
                        en: 'Holy Dip QR Pass Confirmed',
                        te: 'పవిత్ర స్నాన QR పాస్ సిద్ధమైంది',
                        hi: 'पवित्र स्नान QR पास तैयार है',
                        mr: 'पवित्र स्नान QR पास तयार आहे',
                      },
                      language
                    )
                  : getLocalizedText(
                      {
                        en: 'Book Free Holy Dip QR Pass',
                        te: 'ఉచిత పవిత్ర స్నాన QR పాస్ బుక్ చేయండి',
                        hi: 'मुफ़्त पवित्र स्नान QR पास बुक करें',
                        mr: 'मोफत पवित्र स्नान QR पास बुक करा',
                      },
                      language
                    )}
              </h3>
              <p className="text-xs text-slate-400">
                {getLocalizedText(
                  {
                    en: 'Works online & offline at every Ghat entrance',
                    te: 'ఇంటర్నెట్ ఉన్నా లేకపోయినా అన్ని ఘాట్లలో పనిచేస్తుంది',
                    hi: 'ऑनलाइन और ऑफ़लाइन दोनों तरह सभी घाटों पर मान्य',
                    mr: 'ऑनलाइन व ऑफलाइन सर्व घाटांवर वापरता येतो',
                  },
                  language
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close booking modal"
            className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {issuedPass ? (
          <div className="p-6 space-y-5">
            <div className="p-5 bg-slate-900 rounded-2xl border border-orange-500/50 text-slate-100">
              <div className="flex items-center justify-between pb-3 border-b border-slate-700 mb-4">
                <div>
                  <span className="text-[10px] tracking-wider uppercase text-orange-400 font-bold block">
                    Official Pilgrim Pass
                  </span>
                  <span className="text-lg font-black tracking-tight text-white font-mono">
                    {issuedPass.id}
                  </span>
                </div>
                <span className="px-2.5 py-0.5 bg-emerald-950 border border-emerald-500/40 rounded text-[11px] font-semibold text-emerald-300">
                  ACTIVE QR
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs mb-4">
                <div>
                  <span className="text-slate-400 block text-[11px]">Pilgrim Name</span>
                  <span className="font-semibold text-white text-sm">{issuedPass.pilgrimName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Devotees</span>
                  <span className="font-semibold text-white text-sm font-mono">{issuedPass.partySize}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Assigned Ghat</span>
                  <span className="font-semibold text-orange-300 text-sm">{issuedPass.ghatName.split('(')[0]}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Time Slot</span>
                  <span className="font-semibold text-white text-sm font-mono">{issuedPass.timeSlot}</span>
                </div>
                {issuedPass.familyMeetingPoint && (
                  <div className="col-span-2 pt-2 border-t border-slate-800">
                    <span className="text-slate-400 block text-[11px]">Family Meeting Point (Offline Reunion Landmark)</span>
                    <span className="font-semibold text-sky-300 text-xs">{issuedPass.familyMeetingPoint}</span>
                  </div>
                )}
              </div>

              <div className="p-4 bg-white rounded-xl flex items-center justify-between gap-4 text-slate-900">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Scan At Ghat Entrance
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Show to volunteer for contactless scan.
                  </div>
                  <div className="pt-1">
                    <span className="text-[10px] text-slate-500 uppercase font-semibold block">
                      Gate Code:
                    </span>
                    <span className="font-mono text-base font-black text-orange-700 bg-orange-50 px-2.5 py-0.5 rounded border border-orange-200 inline-block">
                      {getPassVerificationCode(issuedPass)}
                    </span>
                  </div>
                </div>

                <div className="shrink-0">
                  <PassQrCodeCanvas pass={issuedPass} event={event} size={104} />
                </div>
              </div>

              {issuedPass.specialAssistance && (
                <div className="mt-3 p-2 bg-blue-950/60 border border-blue-800/40 rounded-lg text-xs text-blue-200 flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>Wheelchair & Elder Ramp Priority Enabled</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => downloadPassQrCardPng(issuedPass, event)}
                className="flex-1 min-h-[44px] py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-xs font-bold text-white rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow"
              >
                <Download className="w-4 h-4" />
                <span>Download QR Ticket PNG</span>
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="min-h-[44px] py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {getLocalizedText(
                    {
                      en: 'Full Name *',
                      te: 'పూర్తి పేరు *',
                      hi: 'पूरा नाम *',
                      mr: 'पूर्ण नाव *',
                    },
                    language
                  )}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Varma"
                  value={pilgrimName}
                  onChange={(e) => setPilgrimName(e.target.value)}
                  className="w-full min-h-[44px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {getLocalizedText(
                    {
                      en: 'Mobile Number *',
                      te: 'మొబైల్ నంబర్ *',
                      hi: 'मोबाइल नंबर *',
                      mr: 'मोबाइल नंबर *',
                    },
                    language
                  )}
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  value={pilgrimPhone}
                  onChange={(e) => setPilgrimPhone(e.target.value)}
                  className="w-full min-h-[44px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {getLocalizedText(
                    {
                      en: 'Number of Devotees *',
                      te: 'భక్తుల సంఖ్య *',
                      hi: 'श्रद्धालुओं की संख्या *',
                      mr: 'भाविकांची संख्या *',
                    },
                    language
                  )}
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPartySize((n) => Math.max(1, n - 1))}
                    aria-label="Decrease devotee count"
                    className="w-11 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <div className="flex-1 min-h-[44px] bg-slate-950 border border-slate-700 rounded-xl flex items-center justify-center font-mono font-bold text-white text-sm">
                    {partySize} {partySize === 1 ? 'Person' : 'Devotees'}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPartySize((n) => Math.min(10, n + 1))}
                    aria-label="Increase devotee count"
                    className="w-11 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {getLocalizedText(
                    {
                      en: 'Bathing Ghat *',
                      te: 'స్నాన ఘాట్ *',
                      hi: 'स्नान घाट *',
                      mr: 'स्नान घाट *',
                    },
                    language
                  )}
                </label>
                <select
                  value={selectedGhatId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedGhatId(nextId);
                    const nextGhat = ghats.find((g) => g.id === nextId);
                    if (nextGhat?.defaultMeetingPoint) {
                      setFamilyMeetingPoint(nextGhat.defaultMeetingPoint);
                    }
                  }}
                  className="w-full min-h-[44px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                >
                  {sortedGhats.map((g) => (
                    <option key={g.id} value={g.id} className="bg-slate-900 text-white">
                      {getLocalizedGhatName(g, language).split('(')[0].trim()} ({g.waitTimeMins}m wait)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {getLocalizedText(
                    {
                      en: 'Time Slot *',
                      te: 'స్నాన సమయం *',
                      hi: 'स्नान समय *',
                      mr: 'स्नान वेळ *',
                    },
                    language
                  )}
                </label>
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full min-h-[44px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                >
                  {AUSPICIOUS_SLOTS.map((slot) => (
                    <option key={slot.id} value={slot.time} className="bg-slate-900 text-white">
                      {slot.time} — {slot.rush}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {getLocalizedText(
                    {
                      en: 'Preferred Spoken Language (For Gate Volunteers)',
                      te: 'గేట్ వాలంటీర్ కోసం భాష',
                      hi: 'गेट स्वयंसेवक के लिए भाषा',
                      mr: 'स्वयंसेवकासाठी पसंतीची भाषा',
                    },
                    language
                  )}
                </label>
                <div className="grid grid-cols-4 gap-1 bg-slate-950 border border-slate-700 rounded-xl p-1">
                  {([
                    { id: 'te', label: 'తెలుగు' },
                    { id: 'hi', label: 'हिंदी' },
                    { id: 'mr', label: 'मराठी' },
                    { id: 'en', label: 'EN' },
                  ] as { id: Language; label: string }[]).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPreferredLanguage(opt.id)}
                      className={`min-h-[34px] text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                        preferredLanguage === opt.id
                          ? 'bg-orange-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {getLocalizedText(
                  {
                    en: 'Family Meeting Point Pillar (Printed on QR for Lost Reunion)',
                    te: 'కుటుంబ కలయిక ప్రదేశం / పిల్లర్ నంబర్ (QR పై ముద్రించబడుతుంది)',
                    hi: 'परिवार मिलन स्थान / खंभा संख्या (QR पास पर अंकित)',
                    mr: 'कुटुंब भेटण्याचे ठिकाण / खांब क्रमांक (QR पासवर)',
                  },
                  language
                )}
              </label>
              <input
                type="text"
                maxLength={100}
                value={familyMeetingPoint}
                onChange={(e) => setFamilyMeetingPoint(e.target.value)}
                placeholder="e.g. Pillar 22 — Saraswati RO Mandapam"
                className="w-full min-h-[44px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-orange-500"
              />
            </div>

            <label
              htmlFor="elder-assistance"
              className="flex items-center gap-2.5 pt-1 text-xs text-slate-300 cursor-pointer min-h-[36px]"
            >
              <input
                type="checkbox"
                id="elder-assistance"
                checked={specialAssistance}
                onChange={(e) => setSpecialAssistance(e.target.checked)}
                className="rounded border-slate-700 text-orange-600 focus:ring-0 w-4 h-4 accent-orange-500"
              />
              <span>
                {getLocalizedText(
                  {
                    en: 'Need Wheelchair Ramp / Senior Citizen Assistance',
                    te: 'వృద్ధులు / వీల్ చైర్ సహాయం కావాలి',
                    hi: 'बुजुर्गों / व्हीलचेयर सहायता आवश्यक है',
                    mr: 'ज्येष्ठ नागरिक / व्हीलचेअर मदत हवी आहे',
                  },
                  language
                )}
              </span>
            </label>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="min-h-[44px] py-2 px-4 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] py-2.5 px-5 bg-orange-600 hover:bg-orange-700 text-xs font-bold text-white rounded-xl transition-all shadow-md shadow-orange-600/30 cursor-pointer"
              >
                {getLocalizedText(
                  {
                    en: 'Generate Free QR Pass',
                    te: 'ఉచిత QR పాస్ పొందండి',
                    hi: 'मुफ़्त QR पास बनाएं',
                    mr: 'मोफत QR पास मिळवा',
                  },
                  language
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
