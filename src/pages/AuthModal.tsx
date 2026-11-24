import React, { useState } from 'react';
import { X, Sparkles, User as UserIcon, Lock, Mail, ArrowRight } from 'lucide-react';
import { User } from '../types';
import { Button } from '../components/ui/Button';
import { PandaMascot } from '../components/mascot/PandaMascot';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: User) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onAuthSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      if (data.token) {
        localStorage.setItem('pandaspeak_token', data.token);
      }
      onAuthSuccess(data.user);
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setError('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/guest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await res.json();
      if (data.token) {
        localStorage.setItem('pandaspeak_token', data.token);
      }
      onAuthSuccess(data.user);
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-md rounded-3xl border-2 border-panda-border bg-panda-card p-6 md:p-8 shadow-2xl">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl p-2 text-gray-400 hover:bg-panda-bg hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Mascot & Title */}
        <div className="flex flex-col items-center space-y-2 text-center">
          <PandaMascot size="sm" emotion="happy" />
          <h2 className="font-display text-2xl font-black text-white">
            {mode === 'login' ? 'Welcome Back!' : 'Join PandaSpeak AI'}
          </h2>
          <p className="text-xs text-gray-400">
            {mode === 'login'
              ? 'Log in to continue your streak with Bao'
              : 'Start your journey to speaking fluent English'}
          </p>
        </div>

        {/* Tab Toggle */}
        <div className="mt-6 flex rounded-2xl border-2 border-panda-border bg-panda-bg p-1">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 rounded-xl py-2 text-xs font-black transition-all ${
              mode === 'login'
                ? 'bg-panda-green text-white shadow-duo-sm'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 rounded-xl py-2 text-xs font-black transition-all ${
              mode === 'register'
                ? 'bg-panda-green text-white shadow-duo-sm'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-panda-red/50 bg-panda-red/10 p-3 text-xs font-bold text-panda-red">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {mode === 'register' && (
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                Your Name
              </label>
              <div className="mt-1 flex items-center rounded-xl border-2 border-panda-border bg-panda-bg px-3 py-2 text-white focus-within:border-panda-green">
                <UserIcon className="h-4 w-4 text-gray-400 mr-2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rohan Sharma"
                  className="w-full bg-transparent text-xs font-medium focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Email Address
            </label>
            <div className="mt-1 flex items-center rounded-xl border-2 border-panda-border bg-panda-bg px-3 py-2 text-white focus-within:border-panda-green">
              <Mail className="h-4 w-4 text-gray-400 mr-2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-transparent text-xs font-medium focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Password
            </label>
            <div className="mt-1 flex items-center rounded-xl border-2 border-panda-border bg-panda-bg px-3 py-2 text-white focus-within:border-panda-green">
              <Lock className="h-4 w-4 text-gray-400 mr-2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-transparent text-xs font-medium focus:outline-none"
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="green"
            size="md"
            fullWidth
            disabled={isLoading}
            className="mt-2"
          >
            {isLoading ? 'Processing...' : mode === 'login' ? 'Log In' : 'Create Free Account'}
          </Button>
        </form>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="h-px flex-1 bg-panda-border" />
          <span className="text-[10px] font-bold uppercase text-gray-500">OR</span>
          <div className="h-px flex-1 bg-panda-border" />
        </div>

        {/* 1-Click Guest Access */}
        <Button
          type="button"
          variant="outline"
          size="sm"
          fullWidth
          onClick={handleGuestLogin}
          disabled={isLoading}
          className="mt-4 flex items-center justify-center gap-2"
        >
          <Sparkles className="h-4 w-4 text-panda-yellow" />
          <span>Continue As Guest (Instant Try)</span>
        </Button>
      </div>
    </div>
  );
};

