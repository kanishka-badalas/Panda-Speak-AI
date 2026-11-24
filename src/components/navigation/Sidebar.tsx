import React from 'react';
import { Compass, MessageSquare, Mic, Trophy, User } from 'lucide-react';

export type TabType = 'learn' | 'conversation' | 'pronunciation' | 'leaderboard' | 'profile';

interface SidebarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange }) => {
  const navItems: Array<{ id: TabType; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'learn', label: 'Learn', icon: Compass },
    { id: 'conversation', label: 'AI Coach', icon: MessageSquare },
    { id: 'pronunciation', label: 'Pronunciation', icon: Mic },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 flex-col border-r-2 border-panda-border bg-panda-bg px-4 py-6 justify-between flex-shrink-0 min-h-screen sticky top-0">
        <div className="space-y-6">
          {/* Logo Branding */}
          <div className="flex items-center gap-3 px-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-panda-card border-2 border-panda-border text-2xl shadow-duo-sm">
              🐼
            </div>
            <div>
              <h1 className="font-display text-xl font-black tracking-tight text-white">
                Panda<span className="text-panda-green">Speak</span>
              </h1>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-panda-green">
                AI English Coach
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  className={`flex w-full items-center gap-4 rounded-2xl px-4 py-3.5 text-sm font-extrabold tracking-wide transition-all ${
                    isActive
                      ? 'border-2 border-panda-green bg-panda-green/15 text-panda-green shadow-duo-sm'
                      : 'border-2 border-transparent text-gray-400 hover:border-panda-border hover:bg-panda-card hover:text-gray-200'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${isActive ? 'text-panda-green' : 'text-gray-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Mascot Mini Card */}
        <div className="rounded-2xl border-2 border-panda-border bg-panda-card p-4 shadow-duo-card">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🎋</span>
            <div>
              <p className="text-xs font-bold text-white">Coach Bao</p>
              <p className="text-[11px] text-gray-400">"Speak 10 minutes daily to build natural fluency!"</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 z-40 flex h-16 w-full items-center justify-around border-t-2 border-panda-border bg-panda-bg/95 px-2 backdrop-blur-lg lg:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl px-3 py-1.5 transition-colors ${
                isActive ? 'text-panda-green font-extrabold' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px]">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};

