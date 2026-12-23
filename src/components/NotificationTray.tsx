import React, { useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import {
  Bell,
  BellRing,
  AlertTriangle,
  Route,
  Info,
  X,
  CheckCircle2,
  Volume2,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import { PushNotificationItem } from '../types';

interface NotificationTrayProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationTray: React.FC<NotificationTrayProps> = ({ isOpen, onClose }) => {
  const {
    pushNotifications,
    notificationsEnabled,
    requestNotificationPermission,
    dismissNotification,
    clearAllNotifications,
    setActiveRouteGhat,
    setSelectedGhat,
    ghats,
    accessibilityMode,
    speakSafetyAlert,
    isTtsSpeaking,
    ttsActiveAlertId,
    ttsLanguage,
    stopTts,
  } = usePushkar();

  const [requesting, setRequesting] = useState(false);

  if (!isOpen) return null;

  const handleRequest = async () => {
    setRequesting(true);
    await requestNotificationPermission();
    setRequesting(false);
  };

  const handleNotificationAction = (item: PushNotificationItem) => {
    if (item.ghatId) {
      const g = ghats.find((gh) => gh.id === item.ghatId);
      if (g) {
        setSelectedGhat(g);
        if (item.type === 'route_diversion') {
          setActiveRouteGhat(g);
        }
        onClose();
      }
    }
  };

  const getIcon = (type: PushNotificationItem['type']) => {
    switch (type) {
      case 'surge_critical':
        return <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />;
      case 'route_diversion':
        return <Route className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />;
      case 'vip_holdback':
        return <ShieldAlert className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />;
      default:
        return <Info className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />;
    }
  };

  const getTypeBadgeClass = (type: PushNotificationItem['type']) => {
    switch (type) {
      case 'surge_critical':
        return 'text-red-400 border-red-800/60 bg-red-950/40';
      case 'route_diversion':
        return 'text-amber-400 border-amber-800/60 bg-amber-950/40';
      case 'vip_holdback':
        return 'text-purple-400 border-purple-800/60 bg-purple-950/40';
      default:
        return 'text-blue-400 border-blue-800/60 bg-blue-950/40';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end">
      <div
        className="w-full max-w-md bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-200"
        role="dialog"
        aria-label="Push Notifications and Crowd Alerts"
      >
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-orange-500/10 text-orange-400">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-black text-white tracking-tight uppercase">
                Crowd Surge & Route Alerts
              </h2>
              <p className="text-[11px] text-slate-400">
                Official real-time stampede prevention feed
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close alerts tray"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Browser Push Permission Strip */}
        <div className="p-3 bg-slate-950/80 border-b border-slate-800">
          {notificationsEnabled ? (
            <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>System push notifications enabled for immediate surge alerts</span>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs text-slate-300">
                <span className="font-semibold text-white block">Stay alert during mass dips:</span>
                Receive instant popups if sudden surges hit your ghat
              </div>
              <button
                type="button"
                onClick={handleRequest}
                disabled={requesting}
                className="px-3 py-1.5 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-lg transition-colors shrink-0 cursor-pointer shadow"
              >
                {requesting ? 'Enabling...' : 'Enable Push'}
              </button>
            </div>
          )}
        </div>

        {/* Actions bar */}
        <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>{pushNotifications.length} active advisories</span>
          {pushNotifications.length > 0 && (
            <button
              onClick={clearAllNotifications}
              className="text-slate-400 hover:text-white transition-colors cursor-pointer text-[11px] underline"
            >
              Clear All
            </button>
          )}
        </div>

        {/* Notification List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {pushNotifications.length === 0 ? (
            <div className="text-center py-12 text-slate-500 space-y-2">
              <Bell className="w-8 h-8 mx-auto text-slate-600" />
              <p className="text-xs">No active surge advisories or route alerts right now.</p>
              <p className="text-[11px] text-slate-600 max-w-xs mx-auto">
                All designated riverside ghats and feeder pedestrian corridors are currently operating under comfortable density limits.
              </p>
            </div>
          ) : (
            pushNotifications.map((item) => (
              <div
                key={item.id}
                className={`p-3.5 rounded-xl border transition-all ${getTypeBadgeClass(
                  item.type
                )} relative group`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {getIcon(item.type)}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <h3 className="text-xs font-bold text-white leading-tight">
                          {item.title}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed mt-1">
                        {item.message}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2.5 text-[11px] text-slate-400">
                        <span>{item.timestamp}</span>

                        {/* Read Aloud Button */}
                        <button
                          type="button"
                          onClick={() => {
                            if (isTtsSpeaking && ttsActiveAlertId === item.id) {
                              stopTts();
                              return;
                            }
                            const textToRead = `${item.title}. ${item.message}`;
                            speakSafetyAlert(textToRead, ttsLanguage, item.id);
                          }}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                            isTtsSpeaking && ttsActiveAlertId === item.id
                              ? 'bg-red-700 text-white border border-red-600'
                              : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700'
                          }`}
                          title="Read this alert aloud in Telugu, Hindi, or Marathi"
                        >
                          <Volume2 className="w-3 h-3 text-amber-400" />
                          <span>
                            {isTtsSpeaking && ttsActiveAlertId === item.id
                              ? 'ఆపండి (Stop)'
                              : ttsLanguage === 'te'
                              ? 'వినండి (Listen TE)'
                              : ttsLanguage === 'hi'
                              ? 'सुनें (Listen HI)'
                              : 'ऐका (Listen MR)'}
                          </span>
                        </button>

                        {item.ghatId && (
                          <button
                            type="button"
                            onClick={() => handleNotificationAction(item)}
                            className="text-orange-400 hover:text-orange-300 font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <span>View on Map & Safe Route</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => dismissNotification(item.id)}
                    className="p-1 text-slate-400 hover:text-white rounded transition-colors cursor-pointer shrink-0"
                    aria-label="Dismiss alert"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Pushkar Sahayak Incident Command Feed</span>
          <span className="font-mono text-emerald-400 font-semibold">Live Push Connected</span>
        </div>
      </div>
    </div>
  );
};
