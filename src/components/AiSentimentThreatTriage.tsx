import React, { useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { SosFeedbackReport, SosReportCategory, SentimentLevel } from '../types';
import {
  ShieldAlert,
  AlertTriangle,
  Radio,
  Sparkles,
  CheckCircle,
  Truck,
  RotateCcw,
  Volume2,
  Filter,
  Flame,
  Activity,
  Layers,
  Wrench,
  Megaphone,
  Search,
  ExternalLink,
  Users,
  Check,
  Send,
  PlusCircle,
} from 'lucide-react';

export const AiSentimentThreatTriage: React.FC = () => {
  const {
    sosFeedbackReports,
    updateSosReportStatus,
    submitSosFeedbackReport,
    ghats,
    speakSafetyAlert,
    ttsLanguage,
    isTtsSpeaking,
    ttsActiveAlertId,
    stopTts,
    dispatchQrtUnit,
  } = usePushkar();

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [ghatFilter, setGhatFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedReport, setSelectedReport] = useState<SosFeedbackReport | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // Metrics computation
  const totalReports = sosFeedbackReports.length;
  const panicReports = sosFeedbackReports.filter(
    (r) => r.sentimentAnalysis?.category === 'widespread_panic'
  );
  const rumorReports = sosFeedbackReports.filter(
    (r) => r.sentimentAnalysis?.category === 'viral_rumor'
  );
  const infraReports = sosFeedbackReports.filter(
    (r) => r.sentimentAnalysis?.category === 'infrastructure_complaint'
  );

  const avgPanicScore = Math.round(
    sosFeedbackReports.reduce((acc, r) => acc + (r.sentimentAnalysis?.panicScore || 0), 0) /
      (totalReports || 1)
  );

  const pendingReports = sosFeedbackReports.filter(
    (r) => r.status === 'pending_triage' || r.status === 'escalated_investigating'
  );

  // Active Cluster Early Warning
  const activeCluster = sosFeedbackReports.find(
    (r) => r.sentimentAnalysis?.clusterWarning && r.status !== 'resolved'
  );

  const filteredReports = sosFeedbackReports.filter((rep) => {
    if (categoryFilter !== 'all' && rep.sentimentAnalysis?.category !== categoryFilter) {
      return false;
    }
    if (ghatFilter !== 'all' && rep.ghatId !== ghatFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchText = rep.rawText.toLowerCase();
      const matchName = rep.callerName.toLowerCase();
      const matchLoc = rep.locationDetails.toLowerCase();
      const matchGhat = rep.ghatName.toLowerCase();
      return matchText.includes(q) || matchName.includes(q) || matchLoc.includes(q) || matchGhat.includes(q);
    }
    return true;
  });

  const getCategoryBadge = (cat?: SosReportCategory) => {
    switch (cat) {
      case 'widespread_panic':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-red-700 text-white">
            🚨 తోపులాట భయం (Widespread Panic)
          </span>
        );
      case 'viral_rumor':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-purple-700 text-white">
            🔍 వదంతులు / పుకార్లు (Viral Rumor)
          </span>
        );
      case 'infrastructure_complaint':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-amber-600 text-white">
            🔧 మౌలిక లోపం (Infra Bottleneck)
          </span>
        );
      case 'medical_emergency':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-rose-700 text-white">
            🏥 వైద్య అత్యవసరం (Medical)
          </span>
        );
      case 'missing_person':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-blue-700 text-white">
            👥 తప్పిపోయిన వారు (Missing Person)
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-slate-700 text-white">
            📝 సాధారణ ఫీడ్‌బ్యాక్ (General Feedback)
          </span>
        );
    }
  };

  const getSentimentTag = (level?: SentimentLevel) => {
    switch (level) {
      case 'EXTREME_PANIC':
        return <span className="text-red-400 font-bold">తీవ్ర భయాందోళన (Extreme Panic)</span>;
      case 'HIGH_ANXIETY':
        return <span className="text-amber-400 font-bold">అధిక ఆందోళన (High Anxiety)</span>;
      case 'FRUSTRATED_ANGER':
        return <span className="text-orange-400 font-bold">తీవ్ర అసంతృప్తి (Frustrated/Angry)</span>;
      case 'UNCERTAIN_RUMOR':
        return <span className="text-purple-400 font-bold">అసత్య వదంతులు (Unverified Rumor)</span>;
      default:
        return <span className="text-emerald-400 font-bold">శాంతియుతం (Calm/Constructive)</span>;
    }
  };

  const handleSimulateSurge = async (scenario: 'panic_stampede' | 'barrage_rumor' | 'stairs_break') => {
    setIsSimulating(true);
    let sampleText = '';
    let ghatId = 'kotilingala-ghat';
    let ghatName = 'Kotilingala Ghat';

    if (scenario === 'panic_stampede') {
      sampleText = 'గేట్ 3 వద్ద బారికేడ్ ఊడిపోయింది! జనం వెనుక నుండి విపరీతంగా నెట్టేస్తున్నారు, ఊపిరి ఆడటం లేదు, వెంటనే రక్షణ దళాన్ని పంపండి!';
      ghatId = 'kotilingala-ghat';
      ghatName = 'Kotilingala Ghat';
    } else if (scenario === 'barrage_rumor') {
      sampleText = 'ధవళేశ్వరం గేట్లు 15 ఎత్తారని, కొవ్వూరు బ్రిడ్జి మునిగిపోతుందని వాట్సాప్‌లో వస్తోంది. జనం భయంతో పరుగులు తీస్తున్నారు!';
      ghatId = 'pushkar-ghat';
      ghatName = 'Pushkar Ghat';
    } else {
      sampleText = 'సరస్వతి ఘాట్ నార్త్ ర్యాంప్ మెట్లపై ఆయిల్ జారింది. 10 మంది పడిపోయారు, లైట్లు కూడా పోయాయి, వెంటనే క్లీనింగ్ సిబ్బందిని పంపండి.';
      ghatId = 'saraswati-ghat';
      ghatName = 'Saraswati Ghat';
    }

    await submitSosFeedbackReport({
      reportType: scenario === 'barrage_rumor' ? 'rumor_alert' : 'sos_distress',
      callerName: 'Simulated Control Drill',
      callerPhone: '+91 94401 00000',
      ghatId,
      ghatName,
      rawText: sampleText,
      locationDetails: 'Sector Holding Perimeter',
    });

    setIsSimulating(false);
  };

  return (
    <div className="space-y-6 mb-10">
      {/* Top Threat Intelligence Dashboard Banner */}
      <div className="p-5 md:p-6 bg-slate-900 border-2 border-slate-800 rounded-xl text-white shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 bg-red-600 text-white font-black text-[10px] uppercase tracking-wider rounded">
                AI EARLY WARNING SYSTEM
              </span>
              <span className="text-xs text-slate-400">
                District Disaster Management Authority · Multi-Agency Command
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
              <ShieldAlert className="w-6 h-6 text-red-500" />
              <span>AI Sentiment & Threat Triage (సెంటిమెంట్ & ముప్పు విశ్లేషణ)</span>
            </h2>
            <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-3xl">
              Real-time natural language sentiment categorization for incoming SOS beacons, voice dictations, and grievance reports to detect <strong>widespread panic</strong>, <strong>viral rumors</strong>, and <strong>infrastructure failures</strong> before mass escalation occurs.
            </p>
          </div>

          {/* Drill Simulator Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-[11px] font-bold text-slate-400 uppercase">సిమ్యులేషన్ (Drill):</span>
            <button
              type="button"
              onClick={() => handleSimulateSurge('panic_stampede')}
              disabled={isSimulating}
              className="px-2.5 py-1.5 bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white text-xs font-bold rounded border border-red-600 cursor-pointer"
            >
              + Stampede Panic Drill
            </button>
            <button
              type="button"
              onClick={() => handleSimulateSurge('barrage_rumor')}
              disabled={isSimulating}
              className="px-2.5 py-1.5 bg-purple-700 hover:bg-purple-800 disabled:opacity-50 text-white text-xs font-bold rounded border border-purple-600 cursor-pointer"
            >
              + Flood Rumor Drill
            </button>
          </div>
        </div>

        {/* 4 Threat Gauge Tiles */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 mt-5">
          {/* Tile 1: Panic Severity Index */}
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg">
            <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider flex items-center justify-between">
              <span>Panic Severity Index</span>
              <Activity className="w-3.5 h-3.5 text-red-400" />
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className={`text-2xl font-black font-mono ${avgPanicScore > 70 ? 'text-red-400' : avgPanicScore > 40 ? 'text-amber-400' : 'text-emerald-400'}`}>
                {avgPanicScore}/100
              </span>
              <span className="text-[10px] text-slate-400">
                {avgPanicScore > 70 ? 'CRITICAL SURGE' : avgPanicScore > 40 ? 'ELEVATED' : 'NOMINAL'}
              </span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className={`h-full ${avgPanicScore > 70 ? 'bg-red-500' : avgPanicScore > 40 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                style={{ width: `${avgPanicScore}%` }}
              />
            </div>
          </div>

          {/* Tile 2: Viral Rumors Under Triage */}
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg">
            <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider flex items-center justify-between">
              <span>Viral Rumors Flagged</span>
              <Radio className="w-3.5 h-3.5 text-purple-400" />
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-black font-mono text-purple-400">
                {rumorReports.length}
              </span>
              <span className="text-[10px] text-slate-400">Hoaxes Intercepted</span>
            </div>
            <div className="text-[11px] text-purple-300 mt-1 truncate">
              {rumorReports[0]?.sentimentAnalysis?.threatSummary || 'No active rumor propagation'}
            </div>
          </div>

          {/* Tile 3: Infrastructure Hazard Reports */}
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg">
            <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider flex items-center justify-between">
              <span>Infra Bottlenecks</span>
              <Wrench className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-black font-mono text-amber-400">
                {infraReports.length}
              </span>
              <span className="text-[10px] text-slate-400">Railings/Tanks/Barriers</span>
            </div>
            <div className="text-[11px] text-amber-300 mt-1 truncate">
              Municipal Rapid Repair alerted
            </div>
          </div>

          {/* Tile 4: Pending Actionable Tickets */}
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg">
            <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider flex items-center justify-between">
              <span>Pending Action</span>
              <AlertTriangle className="w-3.5 h-3.5 text-orange-400" />
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-black font-mono text-orange-400">
                {pendingReports.length}
              </span>
              <span className="text-[10px] text-slate-400">of {totalReports} total</span>
            </div>
            <div className="text-[11px] text-orange-300 mt-1 truncate">
              Requires on-scene verification
            </div>
          </div>
        </div>

        {/* Early-Warning Cluster Alert Banner */}
        {activeCluster?.sentimentAnalysis?.clusterWarning && (
          <div className="mt-4 p-3.5 bg-red-950 border-2 border-red-600 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs animate-in fade-in duration-200">
            <div className="flex items-start gap-2.5">
              <Flame className="w-5 h-5 text-red-500 shrink-0 mt-0.5 animate-pulse" />
              <div>
                <div className="font-black text-red-300 uppercase tracking-wider">
                  {activeCluster.sentimentAnalysis.clusterWarning}
                </div>
                <div className="text-slate-200 mt-0.5">
                  Action Order: {activeCluster.sentimentAnalysis.recommendedImmediateAction}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  dispatchQrtUnit(activeCluster.id, 'QRT-Bravo Stampede Prevention');
                  updateSosReportStatus(activeCluster.id, 'action_dispatched', 'QRT deployed to halt gate surge');
                }}
                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded border border-red-500 cursor-pointer"
              >
                1-Click Deploy QRT
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            <span>వర్గం:</span>
          </span>
          {[
            { id: 'all', label: 'అన్నీ (All)' },
            { id: 'widespread_panic', label: '🚨 Panic Risk' },
            { id: 'viral_rumor', label: '🔍 Rumor/Hoax' },
            { id: 'infrastructure_complaint', label: '🔧 Infra Defect' },
            { id: 'medical_emergency', label: '🏥 Medical' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                categoryFilter === cat.id
                  ? 'bg-blue-900 border-blue-900 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Ghat Selector & Search */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={ghatFilter}
            onChange={(e) => setGhatFilter(e.target.value)}
            className="p-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
          >
            <option value="all">అన్ని ఘాట్లు (All Ghats)</option>
            {ghats.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>

          <div className="relative flex-1 md:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search reports or caller..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Reports Feed Stream */}
      <div className="space-y-4">
        {filteredReports.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-500">
            <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
            <div className="text-sm font-bold text-slate-800 dark:text-white">
              No Unresolved Distress or Rumor Reports Matching Filter
            </div>
            <div className="text-xs text-slate-400 mt-1">
              All reported incidents in this category have been dispatched or mitigated.
            </div>
          </div>
        ) : (
          filteredReports.map((report) => {
            const analysis = report.sentimentAnalysis;
            const isPlayingThis = isTtsSpeaking && ttsActiveAlertId === report.id;

            return (
              <div
                key={report.id}
                className={`p-5 rounded-xl border-2 transition-all bg-white dark:bg-slate-900 ${
                  analysis?.category === 'widespread_panic'
                    ? 'border-red-600 dark:border-red-600/80'
                    : analysis?.category === 'viral_rumor'
                    ? 'border-purple-600 dark:border-purple-600/80'
                    : 'border-slate-300 dark:border-slate-800'
                }`}
              >
                {/* Header: ID, Time, Ghat, Category, Status */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black text-slate-900 dark:text-white">
                      {report.id}
                    </span>
                    <span className="text-slate-300 dark:text-slate-600">·</span>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {report.timestamp}
                    </span>
                    <span className="text-slate-300 dark:text-slate-600">·</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {report.ghatName}
                    </span>
                    {getCategoryBadge(analysis?.category)}
                  </div>

                  {/* Status Tag */}
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                        report.status === 'resolved'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300'
                          : report.status === 'action_dispatched'
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300'
                      }`}
                    >
                      {report.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                {/* Report Body & Raw Text */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-4">
                  {/* Left Column: Pilgrim Report & Coordinates */}
                  <div className="lg:col-span-6 space-y-3">
                    <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg">
                      <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center justify-between">
                        <span>ఫిర్యాదు / నివేదిక పాఠ్యం (Raw Report):</span>
                        <span className="text-slate-400">
                          Caller: {report.callerName} ({report.callerPhone})
                        </span>
                      </div>
                      <p className="text-xs md:text-sm text-slate-900 dark:text-white font-medium leading-relaxed">
                        "{report.rawText}"
                      </p>
                      <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                        📍 Location: {report.locationDetails} · GPS: {report.reportedLatLong || '16.9892° N, 81.7781° E'}
                      </div>
                    </div>

                    {/* Detected Keywords */}
                    {analysis?.keyEmotionKeywords && analysis.keyEmotionKeywords.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">
                          గుర్తించిన కీలక పదాలు (Keywords):
                        </span>
                        {analysis.keyEmotionKeywords.map((kw, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded text-[11px]"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right Column: AI Threat Assessment & Action Order */}
                  <div className="lg:col-span-6 space-y-3">
                    <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                          <span>AI సెంటిమెంట్ & ముప్పు విశ్లేషణ:</span>
                        </div>
                        <div className="text-xs">{getSentimentTag(analysis?.sentimentLevel)}</div>
                      </div>

                      {/* Panic Score & Rumor Probability Bar */}
                      <div className="grid grid-cols-2 gap-3 mb-3 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded">
                        <div>
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Panic Score</div>
                          <div className="text-lg font-black font-mono text-red-600 dark:text-red-400">
                            {analysis?.panicScore || 0}%
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Rumor Likelihood</div>
                          <div className="text-lg font-black font-mono text-purple-600 dark:text-purple-400">
                            {analysis?.rumorProbability || 0}%
                          </div>
                        </div>
                      </div>

                      <div className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-semibold">
                        {analysis?.threatSummary}
                      </div>

                      {/* Action Order */}
                      <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
                        <span className="font-bold text-red-700 dark:text-red-400">
                          నిర్వహణ ఆదేశం (Action Order):
                        </span>{' '}
                        <span className="text-slate-700 dark:text-slate-300">
                          {analysis?.recommendedImmediateAction}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Action Strip: Dispatch, PA Voice, Resolution */}
                <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      కేటాయించిన విభాగం:{' '}
                      <strong className="text-slate-900 dark:text-white uppercase">
                        {analysis?.dispatchAgency?.replace('_', ' ') || 'POLICE SDRF'}
                      </strong>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* TTS Audio Calming Announcement Button */}
                    {analysis?.suggestedBroadcastResponse && (
                      <button
                        type="button"
                        onClick={() => {
                          if (isPlayingThis) {
                            stopTts();
                            return;
                          }
                          const broadcastDict = analysis.suggestedBroadcastResponse;
                          const script =
                            (broadcastDict
                              ? broadcastDict[
                                  ttsLanguage === 'te' ? 'te' : ttsLanguage === 'hi' ? 'hi' : 'en'
                                ] || broadcastDict.te
                              : null) || report.rawText;

                          speakSafetyAlert(script, ttsLanguage, report.id);
                        }}
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
                          isPlayingThis
                            ? 'bg-red-700 text-white border-red-600'
                            : 'bg-amber-600 hover:bg-amber-700 text-white border-amber-600'
                        }`}
                        title="Broadcast calming PA audio response in chosen language"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>
                          {isPlayingThis
                            ? 'ఆపండి (Stop PA)'
                            : `📢 మైకులో ప్రకటించండి (${ttsLanguage.toUpperCase()} PA)`}
                        </span>
                      </button>
                    )}

                    {/* Dispatch Team Button */}
                    {report.status !== 'action_dispatched' && report.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => {
                          dispatchQrtUnit(report.id, `${analysis?.dispatchAgency || 'SDRF'} Rapid Team`);
                          updateSosReportStatus(report.id, 'action_dispatched', 'Assigned unit dispatched on-scene');
                        }}
                        className="min-h-[38px] px-3.5 py-1.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold rounded-lg border border-blue-800 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>బృందాన్ని పంపండి (Dispatch)</span>
                      </button>
                    )}

                    {/* Resolve Button */}
                    {report.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => updateSosReportStatus(report.id, 'resolved', 'Threat verified and resolved by field officers')}
                        className="min-h-[38px] px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg border border-emerald-600 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>పరిష్కరించబడింది (Resolve)</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
