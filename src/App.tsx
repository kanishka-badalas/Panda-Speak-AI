import React, { useState, useEffect } from 'react';
import { User, LanguageMode } from './types';
import { TopNav } from './components/navigation/TopNav';
import { Sidebar, TabType } from './components/navigation/Sidebar';
import { DashboardPage } from './pages/DashboardPage';
import { ConversationPage } from './pages/ConversationPage';
import { PronunciationPage } from './pages/PronunciationPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { AuthModal } from './pages/AuthModal';

export const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('learn');
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [isLoadingUser, setIsLoadingUser] = useState<boolean>(true);

  // Load current user profile from token or create instant guest
  const loadUser = async () => {
    const token = localStorage.getItem('pandaspeak_token');
    if (token) {
      try {
        const res = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          setIsLoadingUser(false);
          return;
        }
      } catch (e) {
        console.warn('Failed to load user with token:', e);
      }
    }

    // Auto-create guest user if no active session
    try {
      const res = await fetch('/api/auth/guest', { method: 'POST' });
      if (!res.ok) throw new Error('Guest API failed');
      const data = await res.json();
      if (data.token) {
        localStorage.setItem('pandaspeak_token', data.token);
      }
      if (data.user) {
        setUser(data.user);
        return;
      }
      throw new Error('No user in response');
    } catch (e) {
      console.warn('Using offline guest profile:', e);
      setUser({
        id: 'guest-local',
        name: 'Explorer Panda',
        email: 'guest@pandaspeak.local',
        avatar: 'panda_explorer',
        languageMode: 'hinglish',
        xp: 100,
        gems: 120,
        streakCount: 3,
        lastActiveDate: new Date().toISOString().split('T')[0],
        streakFreeze: 1,
        hearts: 5,
        maxHearts: 5,
        level: 1,
        league: 'Bronze',
        createdAt: new Date().toISOString(),
      });
    } finally {
      setIsLoadingUser(false);
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  const handleAwardXP = (xp: number) => {
    if (!user) return;
    setUser((prev) => {
      if (!prev) return null;
      const newXp = prev.xp + xp;
      return {
        ...prev,
        xp: newXp,
        gems: prev.gems + Math.floor(xp / 10),
        level: Math.floor(newXp / 150) + 1,
      };
    });
  };

  const handleUpdateLanguage = async (newLang: LanguageMode) => {
    if (!user) return;
    setUser((prev) => (prev ? { ...prev, languageMode: newLang } : null));

    try {
      const token = localStorage.getItem('pandaspeak_token');
      await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ languageMode: newLang }),
      });
    } catch (e) {
      console.error('Failed to update language mode:', e);
    }
  };

  const handleRefillHearts = async () => {
    if (!user) return;
    if (user.hearts >= 5) {
      alert('Aapke paas already full hearts hain! (You already have full hearts!)');
      return;
    }
    if (user.gems < 50) {
      alert('Hearts refill karne ke liye kam se kam 50 gems chahiye! Practice lessons to earn more gems.');
      return;
    }

    try {
      const token = localStorage.getItem('pandaspeak_token');
      const res = await fetch('/api/gamification/refill-hearts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('pandaspeak_token');
    setUser(null);
    loadUser();
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-panda-bg text-gray-100">
      {/* Persistent Left Sidebar */}
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Main Workspace Frame */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Navbar */}
        <TopNav
          user={user}
          onOpenAuth={() => setAuthModalOpen(true)}
          onLanguageChange={handleUpdateLanguage}
          onRefillHearts={handleRefillHearts}
        />

        {/* Tab Views */}
        <main className="flex flex-1 overflow-hidden pb-16 lg:pb-0">
          {activeTab === 'learn' && (
            <DashboardPage
              user={user}
              onRefreshUser={loadUser}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'conversation' && (
            <ConversationPage user={user} onAwardXP={handleAwardXP} />
          )}

          {activeTab === 'pronunciation' && (
            <PronunciationPage user={user} onAwardXP={handleAwardXP} />
          )}

          {activeTab === 'leaderboard' && (
            <LeaderboardPage currentUser={user} />
          )}

          {activeTab === 'profile' && (
            <ProfilePage
              user={user}
              onLogout={handleLogout}
              onUpdateLanguage={handleUpdateLanguage}
              onOpenAuth={() => setAuthModalOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={(authenticatedUser) => {
          setUser(authenticatedUser);
          setAuthModalOpen(false);
        }}
      />
    </div>
  );
};

