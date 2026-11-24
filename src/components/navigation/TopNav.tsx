import React from 'react';
import { Flame, Gem, Heart, Volume2, VolumeX, Globe, User as UserIcon } from 'lucide-react';
import { User, LanguageMode } from '../../types';
import { voiceService } from '../../lib/voice';

interface TopNavProps {
  user: User | null;
  onOpenAuth: () => void;
  onLanguageChange: (lang: LanguageMode) => void;
  onRefillHearts: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  user,
  onOpenAuth,
  onLanguageChange,
  onRefillHearts,
}) => {
  const [isMuted, setIsMuted] = React.useState(voiceService.getMuted());
  const [langMenuOpen, setLangMenuOpen] = React.useState(false);

  const handleToggleSound = () => {
    const muted = voiceService.toggleMute();
    setIsMuted(muted);
  };

  const currentLang = user?.languageMode || 'hinglish';

  const langLabels: Record<LanguageMode, { name: string; tag: string }> = {
    hinglish: { name: 'Hinglish', tag: 'Bilingual (English + Hindi)' },
    english: { name: 'English', tag: 'Pure English' },
    hindi: { name: 'Hindi', tag: 'Hindi Support' },
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b-2 border-panda-border bg-panda-bg/95 px-4 md:px-8 backdrop-blur-md">
      {/* Mobile Logo Branding */}
      <div className="flex items-center gap-3 lg:hidden">
        <span className="text-2xl">🐼</span>
        <span className="font-display text-lg font-bold tracking-tight text-white">
          Panda<span className="text-panda-green">Speak</span>
        </span>
      </div>

      {/* Center / Left spacer */}
      <div className="hidden lg:block">
        <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
          Learn English with Panda Bao
        </span>
      </div>

      {/* Gamification Stats & Controls */}
      <div className="flex items-center gap-3 md:gap-5">
        {/* Streak Flame */}
        <div
          title={`${user?.streakCount || 0} Day Streak!`}
          className="flex items-center gap-1.5 rounded-xl border-2 border-panda-border bg-panda-card px-3 py-1.5 shadow-duo-sm"
        >
          <Flame className="h-5 w-5 text-panda-orange fill-panda-orange animate-pulse" />
          <span className="text-sm font-extrabold text-panda-orange">
            {user?.streakCount || 0}
          </span>
        </div>

        {/* Gems */}
        <div
          title={`${user?.gems || 0} Gems`}
          className="flex items-center gap-1.5 rounded-xl border-2 border-panda-border bg-panda-card px-3 py-1.5 shadow-duo-sm"
        >
          <Gem className="h-5 w-5 text-panda-blue fill-panda-blue" />
          <span className="text-sm font-extrabold text-panda-blue">
            {user?.gems || 0}
          </span>
        </div>

        {/* Hearts with refill button */}
        <button
          onClick={onRefillHearts}
          title="Click to refill hearts with gems"
          className="flex items-center gap-1.5 rounded-xl border-2 border-panda-border bg-panda-card px-3 py-1.5 shadow-duo-sm transition-all hover:border-panda-red/50"
        >
          <Heart className="h-5 w-5 text-panda-red fill-panda-red" />
          <span className="text-sm font-extrabold text-panda-red">
            {user?.hearts ?? 5}
          </span>
        </button>

        {/* Language Mode Selector (Hinglish-First) */}
        <div className="relative">
          <button
            onClick={() => setLangMenuOpen(!langMenuOpen)}
            className="flex items-center gap-2 rounded-xl border-2 border-panda-border bg-panda-card px-3 py-1.5 text-xs font-bold text-gray-200 transition-colors hover:border-panda-green"
          >
            <Globe className="h-4 w-4 text-panda-green" />
            <span className="hidden sm:inline">{langLabels[currentLang].name}</span>
          </button>

          {langMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border-2 border-panda-border bg-panda-card p-2 shadow-2xl z-50">
              <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Conversation Language
              </div>
              {(['hinglish', 'english', 'hindi'] as LanguageMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => {
                    onLanguageChange(mode);
                    setLangMenuOpen(false);
                  }}
                  className={`flex w-full flex-col rounded-xl px-3 py-2 text-left transition-colors ${
                    currentLang === mode
                      ? 'bg-panda-green/20 text-panda-green font-bold'
                      : 'text-gray-300 hover:bg-panda-border/40'
                  }`}
                >
                  <span className="text-xs font-extrabold">{langLabels[mode].name}</span>
                  <span className="text-[10px] text-gray-400">{langLabels[mode].tag}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sound Mute Toggle */}
        <button
          onClick={handleToggleSound}
          title={isMuted ? 'Unmute Speech Voice' : 'Mute Speech Voice'}
          className="rounded-xl border-2 border-panda-border bg-panda-card p-2 text-gray-300 transition-colors hover:border-panda-blue hover:text-white"
        >
          {isMuted ? <VolumeX className="h-4 w-4 text-panda-red" /> : <Volume2 className="h-4 w-4 text-panda-green" />}
        </button>

        {/* User Account / Profile button */}
        {user ? (
          <button
            onClick={onOpenAuth}
            className="flex items-center gap-2 rounded-xl border-2 border-panda-border bg-panda-card p-1.5 pr-3 transition-colors hover:border-panda-green"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-panda-green/20 text-xs font-bold text-panda-green">
              🐼
            </div>
            <span className="hidden text-xs font-bold text-gray-200 md:inline">
              {user.name.split(' ')[0]}
            </span>
          </button>
        ) : (
          <button
            onClick={onOpenAuth}
            className="flex items-center gap-1.5 rounded-xl bg-panda-green px-3 py-1.5 text-xs font-extrabold text-white shadow-duo-green"
          >
            <UserIcon className="h-4 w-4" />
            <span>Login</span>
          </button>
        )}
      </div>
    </header>
  );
};

