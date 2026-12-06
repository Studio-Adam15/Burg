import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  Lock,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { OFFICIAL_LOGO_URL } from '../data/verifiedBurgerizzData';

export const AdminLoginPage: React.FC = () => {
  const { user, authReady, isAdmin, checkingAdmin, signInWithEmail, signInWithGoogle, logout } =
    useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const isAdminHost =
    typeof window !== 'undefined' &&
    window.location.hostname.toLowerCase().startsWith('admin.');
  const dashboardTarget = isAdminHost ? '/' : '/burgerizz-control';

  if (authReady && !checkingAdmin && user && isAdmin) {
    return <Navigate to={dashboardTarget} replace />;
  }

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter both your admin email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('operation-not-allowed')) {
        setError(
          'Email/Password sign-in is not enabled in Firebase Authentication yet. Use Google Sign-In or enable Email/Password in Firebase Console.'
        );
      } else {
        setError('Invalid admin credentials or account not authorized.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch {
      setError('Google sign-in was cancelled or failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-white flex items-center justify-center p-4 py-12">
      <div className="w-full max-w-md space-y-6">
        {!isAdminHost && (
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-[#A1A1AA] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Public Website
          </Link>
        )}

        <div className="bg-[#141416] border border-white/10 p-7 sm:p-8 space-y-6">
          <div className="flex items-center gap-4">
            <img
              src={OFFICIAL_LOGO_URL}
              alt="BURGERIZZ"
              className="w-12 h-12 rounded-full object-cover border border-white/15"
            />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#D6282F]">
                Restricted Management Portal
              </p>
              <h1 className="font-display text-3xl text-white tracking-wide">
                BURGERIZZ CONTROL
              </h1>
            </div>
          </div>

          {user && !checkingAdmin && !isAdmin && (
            <div className="p-4 bg-[#B51E24]/15 border border-[#B51E24]/50 space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-white">
                <AlertCircle className="w-4 h-4 text-[#D6282F] shrink-0 mt-0.5" />
                <p>
                  Signed in as <span className="font-semibold">{user.email}</span>,
                  which does not have verified BURGERIZZ administrator privileges.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#0B0B0C] border border-white/20 text-xs uppercase tracking-wider text-white hover:border-[#B51E24]"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out &amp; Switch Account
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleLogin}
            className="w-full py-3.5 px-4 bg-white hover:bg-neutral-200 text-[#0B0B0C] text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50"
          >
            <ShieldCheck className="w-4 h-4 text-[#B51E24]" />
            Continue with Google Admin Account
          </button>

          <div className="relative flex items-center justify-center gap-3">
            <span className="border-t border-white/10 flex-1" />
            <span className="px-2 bg-[#141416] text-[11px] uppercase tracking-widest text-[#A1A1AA] whitespace-nowrap shrink-0">
              Or Email Sign-In
            </span>
            <span className="border-t border-white/10 flex-1" />
          </div>

          <form onSubmit={handleEmailLogin} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@burgerizz.com"
                className="w-full px-3.5 py-2.5 bg-[#0B0B0C] border border-white/15 text-sm text-white placeholder:text-white/30"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs uppercase tracking-wider text-[#A1A1AA] mb-1.5"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 bg-[#0B0B0C] border border-white/15 text-sm text-white placeholder:text-white/30"
              />
            </div>

            {error && (
              <p className="text-xs text-[#D6282F] bg-[#B51E24]/15 border border-[#B51E24]/40 p-3">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-[#B51E24] hover:bg-[#99181D] text-white text-xs font-bold uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              {submitting ? 'Signing In...' : 'Sign In to Dashboard'}
            </button>
          </form>

          <div className="pt-2 border-t border-white/10">
            <button
              type="button"
              aria-expanded={showGuide}
              onClick={() => setShowGuide((v) => !v)}
              className="w-full flex items-center justify-between text-xs uppercase tracking-wider text-[#A1A1AA] hover:text-white py-1"
            >
              <span>Admin Access Setup Guide</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  showGuide ? 'rotate-180' : ''
                }`}
              />
            </button>
            {showGuide && (
              <div className="mt-3 text-xs text-[#A1A1AA] space-y-2 leading-relaxed bg-[#0B0B0C] border border-white/10 p-4">
                <p>
                  1. Sign in with the authorized BURGERIZZ administrator Google
                  account to manage orders, menu items, and contact settings.
                </p>
                <p>
                  2. Additional staff admins require verified emails and a
                  matching UID document (
                  <code className="text-white">
                    {'{ email, role: "admin", createdAt }'}
                  </code>
                  ) in the Firestore <code className="text-white">admins</code>{' '}
                  collection.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
