import React, { useEffect, useState } from 'react';
import { Lock, Shield, ArrowLeft, AlertTriangle } from 'lucide-react';
import { AdminRole } from '../types';
import {
  bootstrapAdminAccount,
  fetchAdminStatus,
  loginAdminAccount,
} from '../services/apiService';

interface AdminLoginProps {
  onLoginSuccess: (session: {
    token: string;
    role: AdminRole;
    username: string;
  }) => void;
  onBack: () => void;
}

const AdminLogin: React.FC<AdminLoginProps> = ({ onLoginSuccess, onBack }) => {
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envPasscodeActive, setEnvPasscodeActive] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);

  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchAdminStatus()
      .then((res) => {
        setNeedsSetup(res.needsSetup);
        setEnvPasscodeActive(res.envPasscodeActive);
      })
      .catch(() => {
        setError('Unable to reach server.');
      })
      .finally(() => setCheckingStatus(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (needsSetup) {
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          setSubmitting(false);
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setSubmitting(false);
          return;
        }
        const res = await bootstrapAdminAccount(username.trim(), password);
        onLoginSuccess({
          token: res.token,
          role: AdminRole.SuperAdmin,
          username: res.username,
        });
      } else {
        const res = await loginAdminAccount(username.trim(), password);
        onLoginSuccess({
          token: res.token,
          role: res.role === 'SuperAdmin' ? AdminRole.SuperAdmin : AdminRole.Admin,
          username: res.username,
        });
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-8 animate-fadeIn">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              {needsSetup ? <Shield className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {needsSetup ? 'Claim Admin Access' : 'Admin Portal'}
              </h2>
              <p className="text-xs text-slate-500">
                {needsSetup
                  ? 'First-run setup · Create committee admin password'
                  : 'Committee Management & Bot Control'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] px-2.5 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        </div>

        {checkingStatus ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Checking server status...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {!envPasscodeActive && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Admin Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full min-h-[44px] bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:border-slate-900"
                  placeholder="admin"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {envPasscodeActive ? 'Admin Passcode' : 'Password'}
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full min-h-[44px] bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:border-slate-900"
                placeholder="••••••••"
              />
            </div>

            {needsSetup && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="w-full min-h-[44px] bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:border-slate-900"
                  placeholder="••••••••"
                />
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white font-semibold text-sm rounded-xl py-3 transition-colors cursor-pointer"
            >
              {submitting
                ? 'Please wait...'
                : needsSetup
                  ? 'Initialize Admin Account'
                  : 'Sign In'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AdminLogin;
