import React, { useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import {
  ShieldCheck,
  Lock,
  LogOut,
  UserPlus,
  Trash2,
  RefreshCw,
  AlertTriangle,
  Users,
  CheckCircle2,
  ArrowLeft,
  BadgeCheck,
  Download,
  Loader2,
  UserCheck,
} from 'lucide-react';
import { AuthorityOfficerRecord, authorizedFetch } from '../lib/liveSyncService';

export const AuthorityAccessBar: React.FC = () => {
  const {
    authorityUser,
    authorityOfficers,
    addAuthorityOfficer,
    removeAuthorityOfficer,
    signOutAuthority,
    setMode,
  } = usePushkar();

  const [showRosterModal, setShowRosterModal] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newRole, setNewRole] = useState<AuthorityOfficerRecord['role']>('gate_volunteer');
  const [newAgency, setNewAgency] = useState<AuthorityOfficerRecord['agency']>('police_sdrf');
  const [newGhat, setNewGhat] = useState('Pushkar Main Ghat');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  if (!authorityUser) return null;

  const isSuperAdmin = authorityUser.role === 'super_admin';

  const handleDownloadOpenSourceZip = async () => {
    setIsExportingZip(true);
    setExportError(null);
    try {
      const res = await authorizedFetch('/api/authority/export-zip');
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || `Export failed (HTTP ${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'pushkar-sahayak-opensource-github.zip';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setExportError(err?.message || 'Unable to download ZIP archive.');
    } finally {
      setIsExportingZip(false);
    }
  };

  const handleAddOfficer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) return;
    setIsSaving(true);
    setStatusMsg(null);
    const res = await addAuthorityOfficer({
      email: newEmail.trim().toLowerCase(),
      displayName: newDisplayName.trim() || newEmail.split('@')[0],
      role: newRole,
      agency: newAgency,
      assignedGhat: newGhat.trim() || 'Pushkar Main Ghat',
      active: true,
    });
    setIsSaving(false);
    if (res.error) {
      setStatusMsg(res.error);
    } else {
      setNewEmail('');
      setNewDisplayName('');
      setStatusMsg('Officer authorized in live database and security roster.');
      setTimeout(() => setStatusMsg(null), 3500);
    }
  };

  return (
    <>
      <div className="mb-5 p-3.5 rounded-2xl bg-slate-900 border border-blue-800/70 text-white flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-blue-700 flex items-center justify-center shrink-0">
            <BadgeCheck className="w-5 h-5 text-amber-300" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-extrabold text-white truncate">
                {authorityUser.displayName}
              </span>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-400 text-slate-950">
                {authorityUser.role.replace('_', ' ')}
              </span>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700">
                DB &amp; Backend Verified
              </span>
            </div>
            <div className="text-xs text-slate-300 truncate">
              {authorityUser.email} · {authorityUser.assignedGhat || 'Central Command'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isSuperAdmin && (
            <>
              <button
                type="button"
                disabled={isExportingZip}
                onClick={handleDownloadOpenSourceZip}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
              >
                {isExportingZip ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>{isExportingZip ? 'Packaging ZIP...' : 'Download GitHub ZIP'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowRosterModal(true)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-blue-800 hover:bg-blue-700 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <Users className="w-4 h-4 text-amber-300" />
                <span>Officer Access ({authorityOfficers.length})</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setMode('pilgrim')}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Pilgrim View</span>
          </button>
          <button
            type="button"
            onClick={signOutAuthority}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-red-950/70 hover:bg-red-900 border border-red-700 text-xs font-bold text-red-200 flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {exportError && (
        <div className="mb-4 p-3 rounded-xl bg-red-950/80 border border-red-700 text-xs text-red-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{exportError}</span>
        </div>
      )}

      {showRosterModal && isSuperAdmin && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-xl w-full p-6 text-white space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-extrabold">Authority &amp; Gate Volunteer Access Roster</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRosterModal(false)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleAddOfficer} className="space-y-3 bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div className="text-xs font-bold text-slate-300 uppercase">Authorize New Officer / Gate Volunteer</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  required
                  placeholder="Officer Google Email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                />
                <input
                  type="text"
                  placeholder="Officer Name / Callsign"
                  value={newDisplayName}
                  onChange={(e) => setNewDisplayName(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                />
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as AuthorityOfficerRecord['role'])}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white"
                >
                  <option value="commander">Sector Commander</option>
                  <option value="gate_volunteer">Ghat Gate Volunteer</option>
                  <option value="medical_officer">Medical / 108 Officer</option>
                </select>
                <select
                  value={newAgency}
                  onChange={(e) => setNewAgency(e.target.value as AuthorityOfficerRecord['agency'])}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white"
                >
                  <option value="police_sdrf">Police &amp; SDRF</option>
                  <option value="health_medical">Health &amp; Medical</option>
                  <option value="municipal_corporation">Municipal Corp</option>
                  <option value="transport_apsrtc">Transport APSRTC</option>
                  <option value="endowments_temple">Endowments Dept</option>
                </select>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Assigned Ghat / Gate Station"
                  value={newGhat}
                  onChange={(e) => setNewGhat(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{isSaving ? 'Saving...' : 'Grant Access'}</span>
                </button>
              </div>
              {statusMsg && (
                <div className="text-xs text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{statusMsg}</span>
                </div>
              )}
            </form>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-400 uppercase">Authorized Personnel</div>
              {authorityOfficers.map((officer) => (
                <div
                  key={officer.email}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {officer.displayName} ({officer.email})
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {officer.role.replace('_', ' ').toUpperCase()} · {officer.agency} · {officer.assignedGhat}
                    </div>
                  </div>
                  {officer.role !== 'super_admin' && (
                    <button
                      type="button"
                      onClick={() => removeAuthorityOfficer(officer.email)}
                      className="p-2 rounded-lg bg-red-950 hover:bg-red-900 text-red-300 cursor-pointer"
                      aria-label={`Revoke access for ${officer.email}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

interface AuthorityCommandGateProps {
  children: React.ReactNode;
}

export const AuthorityCommandGate: React.FC<AuthorityCommandGateProps> = ({ children }) => {
  const {
    cloudUser,
    isAuthorityAuthorized,
    isCheckingAuthority,
    authorityAuthError,
    signInAsAuthority,
    signOutAuthority,
    refreshAuthoritySession,
    openAuthModal,
    setMode,
  } = usePushkar();

  if (isAuthorityAuthorized) {
    return (
      <>
        <AuthorityAccessBar />
        {children}
      </>
    );
  }

  return (
    <div className="max-w-xl mx-auto my-8 p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 text-white shadow-2xl space-y-6">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-2xl bg-blue-800 flex items-center justify-center shrink-0 border border-blue-600">
          <Lock className="w-6 h-6 text-amber-300" />
        </div>
        <div className="space-y-1">
          <div className="text-[11px] font-black uppercase tracking-wider text-amber-400">
            Restricted Developer &amp; Authority Control Room
          </div>
          <h2 className="text-xl font-extrabold text-white">
            Developer &amp; Authority Sign-In Required
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Command telemetry, Admin ZIP exports, Gate Turnstile Scanners, SOS Dispatch, and Crowd Control tools are isolated from Customer views and require verified official Google authentication.
          </p>
        </div>
      </div>

      {cloudUser && (
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
          <div className="text-slate-400">Signed in Google Account:</div>
          <div className="font-bold text-white">{cloudUser.email}</div>
        </div>
      )}

      {authorityAuthError && (
        <div className="p-3.5 rounded-xl bg-red-950/70 border border-red-700 text-xs text-red-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span>{authorityAuthError}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          onClick={signInAsAuthority}
          disabled={isCheckingAuthority}
          className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-extrabold text-white flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
        >
          {isCheckingAuthority ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Verifying Authority Credentials...</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-5 h-5 text-amber-300" />
              <span>{cloudUser ? 'Switch Official Google Account' : 'Sign In as Authority Officer'}</span>
            </>
          )}
        </button>

        {cloudUser && (
          <button
            type="button"
            onClick={refreshAuthoritySession}
            disabled={isCheckingAuthority}
            className="min-h-[48px] px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Re-verify</span>
          </button>
        )}
      </div>

      <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <button
          type="button"
          onClick={() => setMode('pilgrim')}
          className="text-orange-400 hover:text-orange-300 font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Customer Portal</span>
        </button>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => openAuthModal('customer')}
            className="text-sky-400 hover:text-sky-300 font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <UserCheck className="w-4 h-4" />
            <span>Customer / Role Login</span>
          </button>
          {cloudUser && (
            <button
              type="button"
              onClick={signOutAuthority}
              className="text-slate-400 hover:text-white font-semibold cursor-pointer"
            >
              Sign Out
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
