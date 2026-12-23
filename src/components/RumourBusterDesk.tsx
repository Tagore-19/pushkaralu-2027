import React, { useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import {
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Volume2,
  VolumeX,
  Send,
  HelpCircle,
  Radio,
  FileCheck2,
} from 'lucide-react';

export const RumourBusterDesk: React.FC = () => {
  const { rumours, reportRumour, language } = usePushkar();
  const [newRumourInput, setNewRumourInput] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [playingRumourId, setPlayingRumourId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRumourInput.trim()) return;
    reportRumour(newRumourInput.trim());
    setNewRumourInput('');
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3500);
  };

  const handlePlayAudio = (rumour: typeof rumours[0]) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    if (playingRumourId === rumour.id) {
      setPlayingRumourId(null);
      return;
    }

    const textToSpeak =
      language === 'te'
        ? rumour.audioAnnouncementTe
        : language === 'hi'
        ? rumour.audioAnnouncementHi
        : rumour.audioAnnouncementEn;

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    if (language === 'te') utterance.lang = 'te-IN';
    else if (language === 'hi') utterance.lang = 'hi-IN';
    else utterance.lang = 'en-IN';

    utterance.onend = () => setPlayingRumourId(null);
    utterance.onerror = () => setPlayingRumourId(null);

    setPlayingRumourId(rumour.id);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="space-y-6 mb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-emerald-400" />
            <span>Pushkar Fact-Check & Official Verification Desk</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Busting panic-inducing social media and WhatsApp rumours in real-time with verified on-ground police reports.
          </p>
        </div>

        <div className="px-3 py-1 bg-emerald-950/60 border border-emerald-700/60 rounded-xl text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" />
          <span>District Collector & SP Digital Seal Active</span>
        </div>
      </div>

      {/* Grid of Verified / Debunked Rumours */}
      <div className="space-y-4">
        {rumours.map((r) => {
          const isFalse = r.verdict === 'FALSE_HOAX';
          const isInvestigating = r.verdict === 'INVESTIGATING';
          const isPlaying = playingRumourId === r.id;

          return (
            <div
              key={r.id}
              className={`p-5 rounded-2xl border transition-all ${
                isFalse
                  ? 'bg-slate-900 border-red-900/50'
                  : isInvestigating
                  ? 'bg-slate-900 border-amber-800/50'
                  : 'bg-slate-900 border-blue-900/50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800 mb-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] uppercase font-black px-2.5 py-1 rounded-md tracking-wider ${
                      isFalse
                        ? 'bg-red-600 text-white'
                        : isInvestigating
                        ? 'bg-amber-600 text-white'
                        : 'bg-blue-600 text-white'
                    }`}
                  >
                    {isFalse ? 'FALSE HOAX DEBUNKED' : isInvestigating ? 'UNDER INVESTIGATION' : 'OFFICIAL CLARIFICATION'}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">{r.timestamp}</span>
                </div>

                <div className="text-xs text-slate-400 flex items-center gap-1">
                  <span>Verified by: <strong className="text-white">{r.verifiedBy}</strong></span>
                </div>
              </div>

              {/* Rumour Claim vs Official Reality */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs mb-4">
                <div className="p-3 bg-red-950/20 border border-red-900/30 rounded-xl">
                  <span className="text-red-400 font-bold block mb-1">
                    Unverified Rumour / Circulating Message:
                  </span>
                  <p className="text-slate-300 italic">"{r.rumourText}"</p>
                </div>

                <div className="p-3 bg-emerald-950/20 border border-emerald-900/30 rounded-xl">
                  <span className="text-emerald-400 font-bold block mb-1">
                    Official Ground Reality (Verified):
                  </span>
                  <p className="text-white font-medium">{r.officialFact}</p>
                </div>
              </div>

              {/* Multilingual Voice Broadcast Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800 text-xs">
                <div className="text-slate-400 flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 text-blue-400" />
                  <span>Megaphone broadcast dispatched across sector PA audio towers.</span>
                </div>

                <button
                  onClick={() => handlePlayAudio(r)}
                  className={`py-1.5 px-3.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow ${
                    isPlaying
                      ? 'bg-red-600 text-white animate-pulse'
                      : 'bg-slate-800 hover:bg-slate-700 text-white'
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>Stop Speech</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Listen to Official Audio</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Devotee Rumour Reporting Form */}
      <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl">
        <h3 className="text-base font-bold text-white mb-1 flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-orange-400" />
          <span>Heard a Rumour or Panic-Spreading Claim? Report It Here</span>
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          Our on-ground police intelligence and drone verification team will investigate and issue a public clarification within 5 minutes.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            rows={2}
            required
            value={newRumourInput}
            onChange={(e) => setNewRumourInput(e.target.value)}
            placeholder="Type or paste the confusing message or rumour you heard (e.g. 'Someone said the water gate broke at Pushkar Ghat')..."
            className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-orange-500"
          />

          <div className="flex items-center justify-between">
            {submitted ? (
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                <span>Submitted to Police Fact-Check Cell for instant verification!</span>
              </span>
            ) : (
              <span className="text-[11px] text-slate-500">
                Prevents sudden stampedes caused by unverified misinformation.
              </span>
            )}

            <button
              type="submit"
              className="py-2.5 px-5 bg-orange-600 hover:bg-orange-700 text-xs font-bold text-white rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit for Verification</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
