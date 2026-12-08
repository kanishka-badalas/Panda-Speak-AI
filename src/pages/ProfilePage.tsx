import React, { useState } from 'react';
import { User, LanguageMode } from '../types';
import { PandaMascot } from '../components/mascot/PandaMascot';
import { Button } from '../components/ui/Button';
import { Flame, Gem, Shield, Heart, Globe, LogOut } from 'lucide-react';

interface ProfilePageProps {
  user: User | null;
  onLogout: () => void;
  onUpdateLanguage: (lang: LanguageMode) => void;
  onOpenAuth: () => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  onLogout,
  onUpdateLanguage,
  onOpenAuth,
}) => {
  const [isUpdating, setIsUpdating] = useState(false);

  if (!user) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-8 space-y-4">
        <PandaMascot size="lg" emotion="encouraging" />
        <h2 className="font-display text-2xl font-black text-white">Create a Free Account</h2>
        <p className="text-sm text-gray-400 max-w-sm text-center">
          Save your streaks, track pronunciation progress, and unlock higher leagues.
        </p>
        <Button variant="green" size="lg" onClick={onOpenAuth}>
          Log In or Sign Up
        </Button>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-panda-bg p-4 md:p-8 space-y-8">
      {/* Profile Header */}
      <div className="flex flex-col sm:flex-row items-center gap-6 rounded-3xl border-2 border-panda-border bg-panda-card p-6 md:p-8 shadow-duo-card">
        <PandaMascot size="md" emotion="happy" />

        <div className="space-y-2 text-center sm:text-left flex-1">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <h1 className="font-display text-2xl md:text-3xl font-black text-white">
              {user.name}
            </h1>
            <span className="rounded-full bg-panda-green/20 px-3 py-1 text-xs font-black text-panda-green">
              Level {user.level}
            </span>
          </div>
          <p className="text-xs font-semibold text-gray-400">{user.email}</p>

          <div className="pt-2 flex flex-wrap justify-center sm:justify-start gap-4 text-xs font-bold">
            <span className="flex items-center gap-1.5 text-panda-orange">
              <Flame className="h-4 w-4 fill-panda-orange" />
              {user.streakCount} Day Streak
            </span>
            <span className="flex items-center gap-1.5 text-panda-blue">
              <Gem className="h-4 w-4 fill-panda-blue" />
              {user.gems} Gems
            </span>
            <span className="flex items-center gap-1.5 text-panda-yellow">
              <Shield className="h-4 w-4" />
              {user.league} League
            </span>
          </div>
        </div>

        <Button variant="outline" size="sm" onClick={onLogout} className="flex items-center gap-1.5">
          <LogOut className="h-4 w-4" />
          <span>Log Out</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
        {/* English Speaking Focus */}
        <div className="rounded-2xl border-2 border-panda-border bg-panda-card p-6 shadow-duo-card space-y-4">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-panda-green" />
            <h2 className="text-sm font-extrabold text-white">Speaking &amp; Voice Mode</h2>
          </div>
          <p className="text-xs text-gray-400">
            100% immersive English fluency, pronunciation clarity, and tongue twister training.
          </p>

          <div className="rounded-xl border-2 border-panda-green bg-panda-green/15 p-3.5 text-left">
            <p className="text-xs font-black text-panda-green">Proper English (Active)</p>
            <p className="text-[11px] text-gray-300 mt-0.5">
              Clear articulation, natural rhythm, and live acoustic fluency scoring.
            </p>
          </div>
        </div>

        {/* Learning Statistics */}
        <div className="rounded-2xl border-2 border-panda-border bg-panda-card p-6 shadow-duo-card space-y-4">
          <h2 className="text-sm font-extrabold text-white">Learning Stats</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-panda-border bg-panda-bg p-3 text-center">
              <span className="text-xl font-black text-panda-blue">{user.xp}</span>
              <span className="text-[10px] block uppercase text-gray-400 font-bold">Total XP</span>
            </div>
            <div className="rounded-xl border border-panda-border bg-panda-bg p-3 text-center">
              <span className="text-xl font-black text-panda-orange">{user.streakCount}</span>
              <span className="text-[10px] block uppercase text-gray-400 font-bold">Max Streak</span>
            </div>
            <div className="rounded-xl border border-panda-border bg-panda-bg p-3 text-center">
              <span className="text-xl font-black text-panda-red">{user.hearts}/5</span>
              <span className="text-[10px] block uppercase text-gray-400 font-bold">Active Hearts</span>
            </div>
            <div className="rounded-xl border border-panda-border bg-panda-bg p-3 text-center">
              <span className="text-xl font-black text-panda-green">{user.level}</span>
              <span className="text-[10px] block uppercase text-gray-400 font-bold">Player Level</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

