import React, { useEffect } from 'react';
import { usePushkar } from '../context/PushkarContext';
import {
  X,
  UserCheck,
  ShieldCheck,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Ticket,
  Cloud,
  Radio,
  ArrowRight,
  Users,
} from 'lucide-react';

interface AuthPortalModalProps {
  onNavigateTab?: (tab: string) => void;
}

export const AuthPortalModal: React.FC<AuthPortalModalProps> = ({ onNavigateTab }) => {
  const {
    isAuthModalOpen,
    authModalTab,
    openAuthModal,
    closeAuthModal,
    cloudUser,
    customerProfile,
    isAuthenticatingCustomer,
    customerAuthError,
    signInAsCustomer,
    signOutCloudSync,
    authorityUser,
    isAuthorityAuthorized,
    isCheckingAuthority,
    authorityAuthError,
    signInAsAuthority,
    signOutAuthority,
    refreshAuthoritySession,
    myPasses,
    incidents,
    missingPersons,
    setMode,
    isOnline,
  } = usePushkar();

  useEffect(() => {
    if (!isAuthModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  const isCustomerSignedIn = Boolean(cloudUser);
  const ownedPassCount = myPasses.length;
  const activeReportsCount = incidents.length + missingPersons.length;

  const handleGoToCustomerProfile = () => {
    setMode('pilgrim');
    onNavigateTab?.('profile');
    closeAuthModal();
  };

  const handleEnterDeveloperDesk = () => {
    setMode('command');
    onNavigateTab?.('command-overview');
    closeAuthModal();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-portal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-white">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-orange-600 dark:bg-blue-700 text-white flex items-center justify-center shrink-0">
              {authModalTab === 'developer' ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <UserCheck className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2 id="auth-portal-title" className="text-base font-extrabold tracking-tight truncate">
                Portal Account &amp; Access Sign-In
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                Verified Firebase Authentication &amp; Role-Based Server Access
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign-in dialog"
            className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Role Switch Tabs */}
        <div className="px-6 pt-4">
          <div
            role="tablist"
            aria-label="Select portal login role"
            className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={authModalTab === 'customer'}
              onClick={() => openAuthModal('customer')}
              className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
                authModalTab === 'customer'
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-900'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>Customer Login</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authModalTab === 'developer'}
              onClick={() => openAuthModal('developer')}
              className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
                authModalTab === 'developer'
                  ? 'bg-blue-700 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-900'
              }`}
            >
              <Lock className="w-4 h-4 shrink-0" />
              <span>Developer / Authority</span>
            </button>
          </div>
        </div>

        {/* Tab Body */}
        <div className="p-6 space-y-5">
          {!isOnline && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>
                You are currently offline. Google sign-in requires an internet connection, while saved offline passes and emergency tools remain available.
              </span>
            </div>
          )}

          {authModalTab === 'customer' ? (
            /* CUSTOMER / PILGRIM PORTAL TAB */
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="text-xs font-bold uppercase tracking-wider text-orange-700 dark:text-orange-400">
                  Pilgrim &amp; Customer Portal
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Sign in with Google to save your Holy Dip E-Passes, private SOS and Lost &amp; Found reports, and daily ritual logs across devices.
                </p>
              </div>

              {isCustomerSignedIn && cloudUser ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Customer Session Verified</span>
                      </span>
                      <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                        ID: {cloudUser.uid.slice(0, 8)}
                      </span>
                    </div>
                    <div>
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {customerProfile?.displayName || cloudUser.displayName || 'Pilgrim Devotee'}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                        {cloudUser.email}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Ticket className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                        <span>Synced Dip Passes</span>
                      </div>
                      <div className="mt-1 text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">
                        {ownedPassCount}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Cloud className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        <span>Safety &amp; Alerts Log</span>
                      </div>
                      <div className="mt-1 text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">
                        {activeReportsCount}
                      </div>
                    </div>
                  </div>

                  {customerAuthError && (
                    <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-800 text-xs text-red-800 dark:text-red-200 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{customerAuthError}</span>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleGoToCustomerProfile}
                      className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <span>Open My Profile &amp; Passes</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                    <button
                      type="button"
                      onClick={signOutCloudSync}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-700 dark:text-slate-300">
                    <div className="font-bold text-slate-900 dark:text-white">
                      Included with your Customer Account:
                    </div>
                    <ul className="space-y-1.5 list-disc pl-4">
                      <li>Personal Holy Dip pass vault with QR recovery on any device</li>
                      <li>Private ownership protection on your passes and emergency reports</li>
                      <li>Cloud-backed daily ritual streaks, Sankalpa tags, and reflection journal</li>
                    </ul>
                  </div>

                  {customerAuthError && (
                    <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-800 text-xs text-red-800 dark:text-red-200 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{customerAuthError}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isAuthenticatingCustomer || !isOnline}
                    onClick={signInAsCustomer}
                    className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white text-sm font-extrabold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    {isAuthenticatingCustomer ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                        <span>Verifying Google Account...</span>
                      </>
                    ) : (
                      <>
                        <LogIn className="w-4 h-4 shrink-0" />
                        <span>Sign In as Customer (Google)</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* DEVELOPER & AUTHORITY COMMAND TAB */
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                  Developer &amp; Authority Command Portal
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Restricted to verified Administrators, Sector Commanders, Gate Volunteers, and Medical Officers listed in the live database security roster.
                </p>
              </div>

              {isAuthorityAuthorized && authorityUser ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        <span>Developer &amp; Authority Verified</span>
                      </span>
                      <span className="text-[11px] font-mono font-bold uppercase text-blue-800 dark:text-blue-300">
                        {authorityUser.role.replace('_', ' ')}
                      </span>
                    </div>
                    <div>
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {authorityUser.displayName}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                        {authorityUser.email}
                      </div>
                    </div>
                    <div className="pt-1 text-[11px] text-slate-600 dark:text-slate-400">
                      Agency: <strong className="text-slate-800 dark:text-slate-200">{authorityUser.agency}</strong> · Sector:{' '}
                      <strong className="text-slate-800 dark:text-slate-200">{authorityUser.assignedGhat || 'All Sectors'}</strong>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={handleEnterDeveloperDesk}
                      className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <Radio className="w-4 h-4 shrink-0" />
                      <span>Enter Developer Command Desk</span>
                    </button>
                    <button
                      type="button"
                      onClick={signOutAuthority}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {cloudUser && (
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                      <div className="text-slate-500 dark:text-slate-400">Currently signed in Google account:</div>
                      <div className="font-bold text-slate-900 dark:text-white truncate">{cloudUser.email}</div>
                    </div>
                  )}

                  {authorityAuthError && (
                    <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-800 text-xs text-red-800 dark:text-red-200 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                      <span>{authorityAuthError}</span>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      disabled={isCheckingAuthority || !isOnline}
                      onClick={async () => {
                        await signInAsAuthority();
                      }}
                      className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-blue-700 hover:bg-blue-600 disabled:opacity-60 text-white text-sm font-extrabold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      {isCheckingAuthority ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                          <span>Verifying Roster Access...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4 shrink-0" />
                          <span>
                            {cloudUser ? 'Switch Developer Google Account' : 'Sign In as Developer / Authority'}
                          </span>
                        </>
                      )}
                    </button>

                    {cloudUser && (
                      <button
                        type="button"
                        disabled={isCheckingAuthority || !isOnline}
                        onClick={refreshAuthoritySession}
                        className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <RefreshCw className="w-4 h-4 shrink-0" />
                        <span>Re-verify</span>
                      </button>
                    )}
                  </div>

                  {cloudUser && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={signOutAuthority}
                        className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                      >
                        Sign out of {cloudUser.email}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
