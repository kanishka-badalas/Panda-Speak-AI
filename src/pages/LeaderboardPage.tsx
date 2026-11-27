import React, { useState, useEffect } from 'react';
import { Trophy, Flame, Shield, Sparkles } from 'lucide-react';
import { User } from '../types';
import { PandaMascot } from '../components/mascot/PandaMascot';

interface LeaderboardPageProps {
  currentUser: User | null;
}

const FALLBACK_LEADERBOARD: User[] = [
  { id: 'demo-user-2', name: 'Priya Patel', email: 'priya@example.com', avatar: 'panda_runner', languageMode: 'hinglish', xp: 780, gems: 320, streakCount: 14, lastActiveDate: '', streakFreeze: 2, hearts: 5, maxHearts: 5, level: 5, league: 'Gold', createdAt: '' },
  { id: 'demo-user-1', name: 'Rohan Sharma', email: 'rohan@example.com', avatar: 'panda_student', languageMode: 'hinglish', xp: 420, gems: 150, streakCount: 5, lastActiveDate: '', streakFreeze: 1, hearts: 5, maxHearts: 5, level: 3, league: 'Silver', createdAt: '' },
  { id: 'demo-user-3', name: 'Amit Verma', email: 'amit@example.com', avatar: 'panda_pilot', languageMode: 'hinglish', xp: 290, gems: 80, streakCount: 3, lastActiveDate: '', streakFreeze: 0, hearts: 4, maxHearts: 5, level: 2, league: 'Bronze', createdAt: '' },
];

export const LeaderboardPage: React.FC<LeaderboardPageProps> = ({ currentUser }) => {
  const [leaderboard, setLeaderboard] = useState<User[]>(FALLBACK_LEADERBOARD);
  const [activeLeague, setActiveLeague] = useState<'Bronze' | 'Silver' | 'Gold' | 'Diamond'>(
    currentUser?.league || 'Silver'
  );

  useEffect(() => {
    fetch('/api/gamification/leaderboard')
      .then((res) => res.json())
      .then((data) => {
        if (data.leaderboard) {
          setLeaderboard(data.leaderboard);
        }
      })
      .catch((err) => console.error('Failed to load leaderboard:', err));
  }, []);

  const leagues: Array<'Bronze' | 'Silver' | 'Gold' | 'Diamond'> = [
    'Bronze',
    'Silver',
    'Gold',
    'Diamond',
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-panda-bg p-4 md:p-8 space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-6 border-b-2 border-panda-border pb-6">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-widest text-panda-yellow">
            Global Rankings
          </span>
          <h1 className="font-display text-2xl md:text-3xl font-black text-white">
            PandaSpeak League
          </h1>
          <p className="text-sm font-semibold text-gray-400">
            Compete with learners across India. Top 3 advance to the higher league every Sunday!
          </p>
        </div>

        <PandaMascot size="sm" emotion="celebrating" />
      </div>

      {/* League Selection Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {leagues.map((league) => (
          <button
            key={league}
            onClick={() => setActiveLeague(league)}
            className={`flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-extrabold transition-all ${
              activeLeague === league
                ? 'border-2 border-panda-yellow bg-panda-yellow/20 text-panda-yellow shadow-duo-sm'
                : 'border-2 border-panda-border bg-panda-card text-gray-400 hover:border-gray-500 hover:text-white'
            }`}
          >
            <Shield className="h-4 w-4" />
            <span>{league} League</span>
          </button>
        ))}
      </div>

      {/* Leaderboard Table Card */}
      <div className="max-w-3xl rounded-3xl border-2 border-panda-border bg-panda-card p-4 md:p-6 shadow-duo-card space-y-4">
        {/* Promotion banner */}
        <div className="rounded-xl border border-panda-green/40 bg-panda-green/10 p-3 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 font-bold text-panda-green-light">
            <Sparkles className="h-4 w-4 text-panda-green" />
            <span>Promotion Zone: Top 3 learners rank up to next tier!</span>
          </div>
          <span className="text-[10px] text-gray-400">Resets in 3 days</span>
        </div>

        {/* User Rows */}
        <div className="divide-y divide-panda-border/60">
          {leaderboard.map((u, index) => {
            const rank = index + 1;
            const isSelf = currentUser?.id === u.id;

            return (
              <div
                key={u.id}
                className={`flex items-center justify-between p-3.5 rounded-2xl transition-all ${
                  isSelf
                    ? 'border-2 border-panda-green bg-panda-green/15 font-black text-white'
                    : 'text-gray-200 hover:bg-panda-bg/40'
                }`}
              >
                {/* Rank & User Info */}
                <div className="flex items-center gap-4">
                  <div className="w-8 text-center font-display text-lg font-black">
                    {rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`}
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-panda-border bg-panda-bg text-xl shadow-duo-sm">
                    🐼
                  </div>

                  <div>
                    <p className="text-sm font-extrabold flex items-center gap-2">
                      <span>{u.name}</span>
                      {isSelf && (
                        <span className="rounded-full bg-panda-green px-2 py-0.5 text-[9px] font-black uppercase text-white">
                          You
                        </span>
                      )}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-gray-400 font-semibold">
                      <span className="flex items-center gap-1 text-panda-orange">
                        <Flame className="h-3.5 w-3.5 fill-panda-orange" />
                        {u.streakCount} streak
                      </span>
                      <span>Level {u.level}</span>
                    </div>
                  </div>
                </div>

                {/* XP Count */}
                <div className="text-right">
                  <span className="font-display text-base font-black text-panda-blue">
                    {u.xp} XP
                  </span>
                  <span className="text-[10px] text-gray-400 block font-bold">Total Earned</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

