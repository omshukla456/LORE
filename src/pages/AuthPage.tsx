import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, KeyRound, Loader2, Mail, ShieldCheck, User } from 'lucide-react';
import {
  isSupabaseConfigured,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
  updateUserPassword,
} from '../lib/supabase';
import { useLore } from '../context/LoreContext';

type AuthMode = 'signin' | 'signup' | 'reset' | 'update-password';

export const AuthPage: React.FC = () => {
  const { authUser, pushToast } = useLore();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const initialMode = (params.get('mode') as AuthMode) || 'signin';
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleGoogle = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    const { error: oauthErr } = await signInWithGoogle();
    setLoading(false);
    if (oauthErr) {
      setError(oauthErr.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);

    try {
      if (mode === 'signin') {
        const { error: err } = await signInWithEmail(email, password);
        if (err) throw err;
        pushToast('Welcome back!', 'Signed in to your LORE universe.', 'success');
        navigate('/discover');
      } else if (mode === 'signup') {
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }
        const { data, error: err } = await signUpWithEmail(
          email,
          password,
          displayName || email.split('@')[0],
          username || email.split('@')[0]
        );
        if (err) throw err;
        if (data?.session) {
          pushToast('Account created!', 'Welcome to LORE.', 'success');
          navigate('/discover');
        } else {
          setNotice('Check your inbox to verify your email address before signing in.');
        }
      } else if (mode === 'reset') {
        const { error: err } = await sendPasswordReset(email);
        if (err) throw err;
        setNotice(`Password reset link sent to ${email}.`);
      } else if (mode === 'update-password') {
        if (password.length < 6) throw new Error('Password must be at least 6 characters.');
        const { error: err } = await updateUserPassword(password);
        if (err) throw err;
        pushToast('Password updated', undefined, 'success');
        navigate('/discover');
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F5F5F7] flex flex-col justify-center items-center p-4 relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            'radial-gradient(circle at 25% 20%, rgba(157,124,255,0.18), transparent 45%), radial-gradient(circle at 80% 80%, rgba(232,160,191,0.14), transparent 45%)',
        }}
      />

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#9D7CFF] to-[#E8A0BF] font-display font-bold text-[#09090B]">
              L
            </div>
            <span className="font-display text-2xl font-bold tracking-tight">LORE</span>
          </Link>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            Sign in to sync your Universal Library & custom portfolio across devices.
          </p>
        </div>

        {authUser && (
          <div className="rounded-2xl border border-[#4ADE80]/40 bg-[#4ADE80]/10 p-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <CheckCircle2 className="h-4 w-4 text-[#4ADE80] shrink-0" />
              <span className="text-xs truncate">Signed in as {authUser.email}</span>
            </div>
            <Link to="/discover" className="text-xs font-semibold text-[#4ADE80] hover:underline shrink-0">
              Open App →
            </Link>
          </div>
        )}

        <div className="rounded-3xl border border-[#27272F] bg-[#111116]/95 backdrop-blur-xl p-6 sm:p-8 shadow-2xl space-y-5">
          {/* Google OAuth Button */}
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogle}
            className="w-full flex items-center justify-center gap-3 rounded-xl border border-[#27272F] bg-[#F5F5F7] py-3 px-4 text-sm font-semibold text-[#09090B] hover:bg-white transition-colors disabled:opacity-50"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="relative flex items-center justify-center">
            <span className="h-px w-full bg-[#27272F]" />
            <span className="bg-[#111116] px-3 text-[11px] uppercase tracking-wider text-[#A1A1AA]">
              or with email
            </span>
            <span className="h-px w-full bg-[#27272F]" />
          </div>

          {mode !== 'update-password' && (
            <div className="flex rounded-xl bg-[#09090B] p-1 border border-[#27272F]">
              {(
                [
                  { id: 'signin', label: 'Sign In' },
                  { id: 'signup', label: 'Create Account' },
                  { id: 'reset', label: 'Reset' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMode(m.id);
                    setError('');
                    setNotice('');
                  }}
                  className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    mode === m.id ? 'bg-[#191920] text-[#F5F5F7]' : 'text-[#A1A1AA] hover:text-[#F5F5F7]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Display Name</label>
                  <input
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Kael Vance"
                    className="w-full rounded-xl border border-[#27272F] bg-[#09090B] px-3.5 py-2.5 text-sm focus:border-[#9D7CFF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Username</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#A1A1AA]" />
                    <input
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                      placeholder="kael_vance"
                      className="w-full rounded-xl border border-[#27272F] bg-[#09090B] pl-8 pr-3 py-2.5 text-sm focus:border-[#9D7CFF] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {mode !== 'update-password' && (
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A1A1AA]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#27272F] bg-[#09090B] pl-10 pr-4 py-2.5 text-sm focus:border-[#9D7CFF] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {mode !== 'reset' && (
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
                  {mode === 'update-password' ? 'New Password' : 'Password'}
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A1A1AA]" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-xl border border-[#27272F] bg-[#09090B] pl-10 pr-4 py-2.5 text-sm focus:border-[#9D7CFF] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {error && (
              <p className="rounded-xl bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-400">
                {error}
              </p>
            )}

            {notice && (
              <p className="rounded-xl bg-[#4ADE80]/10 border border-[#4ADE80]/30 px-3 py-2 text-xs text-[#4ADE80]">
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#9D7CFF] py-3 text-sm font-semibold text-[#09090B] hover:bg-[#8A64FF] disabled:opacity-50"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === 'signin'
                ? 'Sign In'
                : mode === 'signup'
                ? 'Create Account'
                : mode === 'reset'
                ? 'Send Reset Link'
                : 'Update Password'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Cloud Auth Status & Guest Preview */}
          <div className="pt-4 border-t border-[#27272F] space-y-3">
            <div className="flex items-start gap-2 rounded-xl bg-[#09090B] p-3 text-[11px] text-[#A1A1AA]">
              <ShieldCheck
                className={`h-4 w-4 shrink-0 mt-0.5 ${
                  isSupabaseConfigured ? 'text-[#4ADE80]' : 'text-[#FBBF24]'
                }`}
              />
              <span>
                {isSupabaseConfigured
                  ? 'Live Cloud Auth Active: Google OAuth & PostgreSQL sync are connected.'
                  : 'Local Preview Mode: Set VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in .env to enable live Google & Email login.'}
              </span>
            </div>

            <Link
              to="/discover"
              className="block w-full text-center rounded-xl border border-[#27272F] bg-[#191920] py-2.5 text-xs font-medium text-[#F5F5F7] hover:border-[#9D7CFF]"
            >
              Continue as Guest in Local Mode →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
