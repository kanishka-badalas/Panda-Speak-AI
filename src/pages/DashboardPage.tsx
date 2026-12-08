import React, { useState, useEffect } from 'react';
import { Flame, CheckCircle, Lock, Play, Star, Sparkles, BookOpen, Trophy } from 'lucide-react';
import { User, Unit, Lesson } from '../types';
import { CURRICULUM_DATA } from '../../server/curriculum';
import { PandaMascot } from '../components/mascot/PandaMascot';
import { BaoTongueTwisterCard } from '../components/mascot/BaoTongueTwisterCard';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { LessonModal } from './LessonModal';

interface DashboardPageProps {
  user: User | null;
  onRefreshUser: () => void;
  onNavigateTab: (tab: any) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  onRefreshUser,
  onNavigateTab,
}) => {
  const getLocalCompletedSet = (): Set<string> => {
    try {
      const raw = localStorage.getItem('pandaspeak_completed_lessons');
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  };

  const [units, setUnits] = useState<Unit[]>(() => {
    const done = getLocalCompletedSet();
    return CURRICULUM_DATA.map((u) => ({
      ...u,
      lessons: u.lessons.map((l) => ({ ...l, isCompleted: done.has(l.id), isUnlocked: true })),
    }));
  });
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const fetchUnits = () => {
    fetch('/api/curriculum/units', {
      headers: {
        ...(localStorage.getItem('pandaspeak_token')
          ? { Authorization: `Bearer ${localStorage.getItem('pandaspeak_token')}` }
          : {}),
      },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.units) {
          setUnits(data.units);
        }
      })
      .catch((err) => console.error('Failed to load units:', err))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    fetchUnits();
  }, []);

  const handleLessonComplete = async (xpEarned: number) => {
    if (!activeLesson) return;

    // Persist locally immediately so progress survives Vercel cold starts
    const done = getLocalCompletedSet();
    done.add(activeLesson.id);
    localStorage.setItem('pandaspeak_completed_lessons', JSON.stringify(Array.from(done)));
    setUnits((prev) =>
      prev.map((u) => ({
        ...u,
        lessons: u.lessons.map((l) => (l.id === activeLesson.id ? { ...l, isCompleted: true } : l)),
      }))
    );

    try {
      await fetch('/api/curriculum/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(localStorage.getItem('pandaspeak_token')
            ? { Authorization: `Bearer ${localStorage.getItem('pandaspeak_token')}` }
            : {}),
        },
        body: JSON.stringify({
          lessonId: activeLesson.id,
          score: 100,
          accuracy: 95,
          xp: xpEarned,
        }),
      });
      onRefreshUser();
      fetchUnits();
    } catch (e) {
      console.error(e);
    }
  };

  const levelProgress = user ? ((user.xp % 150) / 150) * 100 : 30;

  return (
    <div className="flex-1 overflow-y-auto bg-panda-bg p-4 md:p-8">
      {/* Active Lesson Modal */}
      {activeLesson && (
        <LessonModal
          lesson={activeLesson}
          user={user}
          onClose={() => setActiveLesson(null)}
          onComplete={(xp) => {
            handleLessonComplete(xp);
          }}
        />
      )}

      <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: The Duolingo Learning Trail */}
        <div className="lg:col-span-2 space-y-10">
          {/* Welcome Banner */}
          <div className="relative overflow-hidden rounded-3xl border-2 border-panda-border bg-gradient-to-r from-panda-card to-panda-card/70 p-6 md:p-8 shadow-duo-card">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
              <div className="space-y-2 text-center md:text-left">
                <span className="text-xs font-black uppercase tracking-widest text-panda-green">
                  Welcome to PandaSpeak AI
                </span>
                <h1 className="font-display text-2xl md:text-3xl font-black text-white">
                  Namaste, {user?.name.split(' ')[0] || 'Friend'}! 🎋
                </h1>
                <p className="text-sm font-medium text-gray-300 max-w-md">
                  Practice bite-sized lessons with Bao. Every lesson strengthens your spontaneous English conversation skills!
                </p>
                <div className="pt-2 flex flex-wrap justify-center md:justify-start gap-3">
                  <Button
                    variant="green"
                    size="sm"
                    onClick={() => {
                      const firstLesson = units[0]?.lessons[0];
                      if (firstLesson) setActiveLesson(firstLesson);
                    }}
                  >
                    Start Today's Lesson
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onNavigateTab('pronunciation')}
                  >
                    Pronunciation Clinic
                  </Button>
                </div>
              </div>

              <PandaMascot size="md" emotion="happy" />
            </div>

            {/* Background Decorative Rings */}
            <div className="absolute -right-12 -bottom-12 w-48 h-48 rounded-full bg-panda-green/10 blur-2xl pointer-events-none" />
          </div>

          {/* Unit Stream */}
          {(() => {
            let globalLevelNum = 0;
            const firstIncompleteId = units.flatMap((u) => u.lessons).find((l) => !l.isCompleted)?.id;
            return units.map((unit, uIdx) => {
              const completedInUnit = unit.lessons.filter((l) => l.isCompleted).length;
              const unitPct = unit.lessons.length > 0 ? Math.round((completedInUnit / unit.lessons.length) * 100) : 0;

              return (
                <div key={unit.id} className="space-y-6">
                  {/* Unit Header Card */}
                  <div className="rounded-2xl border-2 border-panda-green-dark bg-panda-green p-5 text-white shadow-duo-green space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-black uppercase tracking-wider text-emerald-100">
                          Unit {uIdx + 1} • {completedInUnit}/{unit.lessons.length} Levels
                        </span>
                        <h2 className="font-display text-xl font-black text-white">
                          {unit.title}
                        </h2>
                        <p className="text-xs font-semibold text-emerald-100">
                          {unit.description}
                        </p>
                      </div>
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 text-2xl shadow-inner">
                        🎋
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-full bg-black/20 overflow-hidden">
                      <div
                        className="h-2 rounded-full bg-white transition-all duration-500"
                        style={{ width: `${unitPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Learning Nodes Path (Curved Zig-Zag Flow) */}
                  <div className="flex flex-col items-center space-y-7 py-4">
                    {unit.lessons.map((lesson, lIdx) => {
                      globalLevelNum += 1;
                      const currentLevel = globalLevelNum;
                      const isCompleted = lesson.isCompleted;
                      const isNextUp = lesson.id === firstIncompleteId;
                      const offsets = ['translate-x-0', 'translate-x-8', 'translate-x-0', '-translate-x-8'];
                      const offsetClass = offsets[lIdx % offsets.length];

                      return (
                        <div
                          key={lesson.id}
                          className={`relative flex flex-col items-center ${offsetClass} transition-transform`}
                        >
                          {isNextUp && (
                            <div className="mb-2 animate-bounce rounded-xl border-2 border-panda-green bg-panda-card px-3 py-1 text-[10px] font-black uppercase tracking-wider text-panda-green shadow-duo-sm">
                              Start Level {currentLevel}
                            </div>
                          )}

                          {/* Node Button */}
                          <button
                            onClick={() => setActiveLesson(lesson)}
                            className={`group relative flex h-20 w-20 items-center justify-center rounded-full border-b-4 transition-all duration-150 active:translate-y-1 active:border-b-0 ${
                              isCompleted
                                ? 'border-panda-yellow-dark bg-panda-yellow text-white shadow-duo-orange'
                                : isNextUp
                                ? 'border-panda-green-dark bg-panda-green text-white ring-4 ring-panda-green/35 hover:scale-105 shadow-duo-green'
                                : 'border-panda-green-dark bg-panda-green text-white hover:scale-105 shadow-duo-green'
                            }`}
                          >
                            {isCompleted ? (
                              <CheckCircle className="h-9 w-9 text-white stroke-[2.5]" />
                            ) : (
                              <Star className="h-9 w-9 fill-white text-white" />
                            )}

                            {/* Level Number Badge */}
                            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full border border-panda-border bg-panda-bg px-2 py-0.5 text-[9px] font-black text-white whitespace-nowrap shadow-duo-sm">
                              LVL {currentLevel}
                            </div>

                            {/* Floating XP badge */}
                            <div className="absolute -top-2 -right-2 rounded-full border border-panda-border bg-panda-card px-1.5 py-0.5 text-[10px] font-extrabold text-panda-yellow shadow-duo-sm">
                              +{lesson.xpReward} XP
                            </div>
                          </button>

                          {/* Lesson Title Tag */}
                          <div className="mt-3 text-center max-w-[175px]">
                            <p className="text-xs font-extrabold text-white">
                              {lesson.title}
                            </p>
                            <p className="text-[10px] font-semibold text-gray-400">
                              {lesson.description}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            });
          })()}
        </div>

        {/* Right Sidebar: Gamification, Streaks & Daily Quests */}
        <div className="space-y-6">
          {/* Daily Streak Card */}
          <div className="rounded-2xl border-2 border-panda-border bg-panda-card p-6 shadow-duo-card space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-panda-orange">
                Streak Flame
              </span>
              <Flame className="h-6 w-6 text-panda-orange fill-panda-orange animate-bounce" />
            </div>

            <div className="flex items-baseline gap-2">
              <span className="font-display text-4xl font-black text-white">
                {user?.streakCount || 1}
              </span>
              <span className="text-xs font-bold text-panda-orange">Days Streak!</span>
            </div>

            <p className="text-xs text-gray-400">
              Practice tomorrow to keep your flame blazing! Bao will protect your streak.
            </p>

            <div className="rounded-xl border border-panda-border bg-panda-bg/80 p-3 flex items-center justify-between text-xs">
              <span className="text-gray-300 font-bold">Streak Freeze Active:</span>
              <span className="font-extrabold text-panda-blue">{user?.streakFreeze || 0} left</span>
            </div>
          </div>

          {/* XP & Level Progress */}
          <div className="rounded-2xl border-2 border-panda-border bg-panda-card p-6 shadow-duo-card space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-panda-blue">
                Level {user?.level || 1} • {user?.league || 'Bronze'}
              </span>
              <Trophy className="h-5 w-5 text-panda-yellow" />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-gray-300">Total XP</span>
                <span className="text-panda-blue font-extrabold">{user?.xp || 0} XP</span>
              </div>
              <ProgressBar progress={levelProgress} color="blue" />
              <p className="text-[11px] text-gray-400 text-right">
                {150 - ((user?.xp || 0) % 150)} XP to next level
              </p>
            </div>
          </div>

          {/* Bao's Interactive Tongue Twister (replaces static daily tip) */}
          <BaoTongueTwisterCard />

          {/* Daily Quests */}
          <div className="rounded-2xl border-2 border-panda-border bg-panda-card p-6 shadow-duo-card space-y-4">
            <span className="text-xs font-black uppercase tracking-wider text-gray-400">
              Daily Quests
            </span>
            <div className="space-y-3">
              <div className="rounded-xl border border-panda-border bg-panda-bg/60 p-3 space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-white">Earn 30 XP today</span>
                  <span className="text-panda-green">1/1</span>
                </div>
                <ProgressBar progress={100} color="green" />
              </div>

              <div className="rounded-xl border border-panda-border bg-panda-bg/60 p-3 space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-white">Complete 1 Speech Drill</span>
                  <span className="text-panda-orange">0/1</span>
                </div>
                <ProgressBar progress={0} color="orange" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

