import React, { useEffect, useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import {
  HelpCircle,
  BookOpen,
  MessageSquarePlus,
  FileText,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Send,
  Ticket,
  WifiOff,
  ShieldAlert,
  Users,
  ArrowRight,
  PhoneCall,
} from 'lucide-react';

export type HelpCenterSection = 'guide' | 'faq' | 'feedback' | 'policies';

interface HelpFaqCenterProps {
  initialSection?: HelpCenterSection;
  onNavigateTab?: (tab: string) => void;
}

const FAQ_ITEMS = [
  {
    id: 'faq-free-pass',
    question: 'Do I have to pay for a Holy Dip QR Pass?',
    answer:
      'No. All Holy Dip QR Passes in Pushkar Sahayak are 100% free official crowd-management passes. Never pay any third-party agent for slot booking.',
  },
  {
    id: 'faq-offline',
    question: 'What works if mobile internet stops working near the river?',
    answer:
      'Your booked QR Passes, Family & Elder Sankalpa QR Tags, Offline Vector Ghat Map, Emergency First-Aid Guide, and Multilingual Voice Announcements all work offline on your device without signal. Any changes sync automatically once signal returns.',
  },
  {
    id: 'faq-elderly-seniors',
    question: 'Which Ghats are easiest for elderly pilgrims or wheelchair users?',
    answer:
      'On the Live Ghats page, tap "Senior Steps" or "Wheelchairs Ready" in the filter bar. You can also turn on "A+ Big Text" or "Iconic" mode from Settings or the All Services menu for larger buttons and spoken alerts.',
  },
  {
    id: 'faq-red-flag',
    question: 'What does a Red-Flag Bathing Suspension warning mean?',
    answer:
      'When upstream dam discharge makes river currents unsafe, authorities temporarily pause bathing at affected steps. Stay above the embankment stairs and follow volunteer signage to safe shallow zones.',
  },
  {
    id: 'faq-account-sync',
    question: 'Do I need to sign in to use the app?',
    answer:
      'You can browse live Ghat crowds, book QR passes, and use the offline map immediately without signing in. Signing in with your Customer Google Account saves and syncs your passes, lost-and-found reports, and family tags across devices.',
  },
  {
    id: 'faq-customer-developer',
    question: 'What is the difference between Customer Portal and Developer / Command access?',
    answer:
      'Customer Portal is designed for pilgrims and families (Ghats, QR passes, buses, lost & found, help). Developer & Command mode is strictly restricted to verified district officials and authorized command personnel.',
  },
];

export const HelpFaqCenter: React.FC<HelpFaqCenterProps> = ({
  initialSection = 'guide',
  onNavigateTab,
}) => {
  const {
    ghats,
    cloudUser,
    submitSosFeedbackReport,
    openAuthModal,
    setShowBookingModal,
    setShowSosModal,
    theme,
  } = usePushkar();

  const [activeSection, setActiveSection] = useState<HelpCenterSection>(initialSection);
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  // Feedback form state
  const [category, setCategory] = useState<'facility' | 'feedback' | 'bug' | 'question'>('feedback');
  const [selectedGhatId, setSelectedGhatId] = useState<string>(ghats[0]?.id || 'pushkar-ghat');
  const [senderName, setSenderName] = useState<string>(cloudUser?.displayName || '');
  const [senderContact, setSenderContact] = useState<string>(cloudUser?.email || '');
  const [message, setMessage] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRefId, setSubmittedRefId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (cloudUser?.displayName && !senderName) {
      setSenderName(cloudUser.displayName);
    }
    if (cloudUser?.email && !senderContact) {
      setSenderContact(cloudUser.email);
    }
  }, [cloudUser?.displayName, cloudUser?.email]);

  const isLight = theme === 'light';

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmittedRefId(null);

    if (message.trim().length < 5) {
      setFormError('Please enter at least 5 characters describing your question or feedback.');
      return;
    }

    const chosenGhat = ghats.find((g) => g.id === selectedGhatId) || ghats[0];
    setIsSubmitting(true);
    try {
      const created = await submitSosFeedbackReport(
        {
          reportType: 'pilgrim_feedback',
          callerName: senderName.trim() || 'Pilgrim Visitor',
          callerPhone: senderContact.trim() || 'Not provided',
          ghatId: chosenGhat?.id || 'general-portal',
          ghatName: chosenGhat?.name || 'General Portal',
          rawText: `[${category.toUpperCase()}] ${message.trim()}`,
          locationDetails: `Help & Feedback Center (${category})`,
        },
        { runAiAnalysis: false }
      );
      setSubmittedRefId(created.id);
      setMessage('');
    } catch {
      setFormError('Could not save your feedback right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="space-y-6 mb-10" aria-label="Help, FAQ, and Support Center">
      {/* Banner Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-400">
              End-User Help & Support Center
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5">
              User Guide, Frequently Asked Questions & Policies
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
              Clear step-by-step instructions for booking free Holy Dip passes, using Offline Mode near the river, finding accessible Ghats, or contacting support.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!cloudUser && (
              <button
                type="button"
                onClick={() => openAuthModal('customer')}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer whitespace-nowrap"
              >
                Sign In to Sync Account
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowSosModal(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Emergency SOS</span>
            </button>
          </div>
        </div>

        {/* Section Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 mt-5 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
          {[
            { id: 'guide' as const, label: 'Quick User Guide', icon: BookOpen },
            { id: 'faq' as const, label: 'Common Questions (FAQ)', icon: HelpCircle },
            { id: 'feedback' as const, label: 'Send Feedback / Report Issue', icon: MessageSquarePlus },
            { id: 'policies' as const, label: 'Terms & Privacy Policies', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-orange-600 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 1: QUICK USER GUIDE */}
      {activeSection === 'guide' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 flex items-center justify-center">
              <Ticket className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              1. Pick a Calm Ghat & Book Free QR Pass
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Check green "Calm & Safe" badges on the Ghats page. Filter by Senior Steps, Wheelchairs, or Free Annadanam, then tap Book Pass to get a free scannable QR ticket for your family.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowBookingModal(true)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <span>Book QR Pass Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('ghats')}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Browse Live Ghats
                </button>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center">
              <WifiOff className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              2. Navigate Without Mobile Network (Offline Mode)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Heavy river crowds can slow down mobile towers. Open Offline Map to view step-free walking paths, medical booths, drinking water points, and your downloaded QR pass PNG even in airplane mode.
            </p>
            {onNavigateTab && (
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateTab('offline-map')}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Open Offline Map</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('parking')}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Free Shuttle & Parking
                </button>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              3. Keep Elders & Children Protected
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Create printable QR wristbands in Family Safety Tags before arriving. If someone gets separated, volunteers can scan the wristband or check Lost & Found immediately.
            </p>
            {onNavigateTab && (
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateTab('sankalpa-tags')}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Create Family QR Tag</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('missing')}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Lost & Found Desk
                </button>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400 flex items-center justify-center">
              <PhoneCall className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              4. Instant Helplines & Rumour Fact-Check
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Never panic over forwarded social media rumours—verify announcements in Rumour Check. For medical, police, or river emergencies, tap SOS or dial official numbers below.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('factcheck')}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Verify Rumours
                </button>
              )}
              <a
                href="tel:1077"
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs font-bold text-red-700 dark:text-red-300 flex items-center gap-1.5"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Helpline 1077</span>
              </a>
              <a
                href="tel:112"
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs font-bold text-blue-700 dark:text-blue-300 flex items-center gap-1.5"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Police 112</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: FAQ ACCORDION */}
      {activeSection === 'faq' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openFaqId === item.id;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  className="w-full min-h-[52px] px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                >
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.question}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-orange-600 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* SECTION 3: FEEDBACK & ISSUE REPORT FORM */}
      {activeSection === 'feedback' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Send Feedback, Facility Report, or Help Question
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 mb-4">
            Report missing drinking water, clogged toilets, broken ramps, or share suggestions to improve pilgrim comfort. For urgent physical danger, use the red SOS button instead.
          </p>

          {submittedRefId && (
            <div className="mb-4 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-900 dark:text-emerald-200">
                <p className="font-bold">Thank you — your feedback report has been logged.</p>
                <p className="mt-0.5 font-mono">Reference ID: {submittedRefId}</p>
              </div>
            </div>
          )}

          {formError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-xs font-semibold text-red-800 dark:text-red-300">
              {formError}
            </div>
          )}

          <form onSubmit={handleFeedbackSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Topic / Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-slate-950 border-slate-700 text-white'
                  }`}
                >
                  <option value="feedback">General App Feedback / Suggestion</option>
                  <option value="facility">Ghat Facility Maintenance (Water / Toilets / Changing)</option>
                  <option value="question">Need Help Using a Feature</option>
                  <option value="bug">Technical Issue / Display Bug</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Related Ghat or Area
                </label>
                <select
                  value={selectedGhatId}
                  onChange={(e) => setSelectedGhatId(e.target.value)}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-slate-950 border-slate-700 text-white'
                  }`}
                >
                  {ghats.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.locationCity})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Your Name (Optional)
                </label>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Enter your name"
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-slate-950 border-slate-700 text-white'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Phone or Email (Optional)
                </label>
                <input
                  type="text"
                  value={senderContact}
                  onChange={(e) => setSenderContact(e.target.value)}
                  placeholder="Mobile number or email"
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-slate-950 border-slate-700 text-white'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Details / Message
              </label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe the facility update, question, or suggestion clearly..."
                className={`w-full p-3 rounded-xl border text-xs ${
                  isLight
                    ? 'bg-slate-50 border-slate-300 text-slate-900'
                    : 'bg-slate-950 border-slate-700 text-white'
                }`}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? 'Sending Report...' : 'Submit Feedback'}</span>
            </button>
          </form>
        </div>
      )}

      {/* SECTION 4: TERMS, PRIVACY & HYPERLINK POLICIES */}
      {activeSection === 'policies' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Terms of Service</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Pushkar Sahayak provides live crowd status, free Holy Dip QR slot reservations, shuttle routing, and emergency assistance guides for public convenience. Pilgrims are advised to follow on-ground Police, SDRF, and Ghat volunteer instructions whenever live conditions change.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Privacy Policy</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Passes, family tags, and settings remain stored locally on your device for offline access. When you sign in with your Customer or Authorized Officer Google account, your passes and records sync securely to your verified profile with role-based access rules.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Hyperlink & Accessibility Policy</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Official helpline links (1077, 112, 108, 1091) initiate direct device calls. Map and weather integrations connect directly to live verified endpoints while falling back to offline vector maps and cached passes whenever network access is unavailable.
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
