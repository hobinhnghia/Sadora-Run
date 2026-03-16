
import React, { useState, useEffect } from 'react';
import { Home, Users, User, Activity } from 'lucide-react';
import HomeTab from './components/HomeTab';
import TeamTab from './components/TeamTab';
import MeTab from './components/MeTab';
import { UserProfile } from './types';
import { supabase } from './lib/supabase';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'home' | 'team' | 'me'>('home');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchUserProfile(session.user.id);
      else setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth event:', event);
      setSession(session);
      
      if (event === 'PASSWORD_RECOVERY') {
        setIsResettingPassword(true);
        setActiveTab('me');
      }

      if (session) {
        setLoading(true);
        await fetchUserProfile(session.user.id);
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      if (data) setUser(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7fee7] flex items-center justify-center">
        <Activity className="w-8 h-8 text-[#064e3b] animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#f7fee7] text-slate-900 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white border-b border-lime-100 px-4 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="bg-[#bef264] p-1.5 rounded-lg border border-[#064e3b]/10">
            <Activity className="w-5 h-5 text-[#064e3b]" />
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-800 uppercase">
            SAD<span className="text-[#064e3b]">O</span>RA <span className="text-[#064e3b] font-bold">RUNNING</span>
          </h1>
        </div>
        {session && user && (
          <button onClick={() => setActiveTab('me')} className="w-8 h-8 rounded-full overflow-hidden border-2 border-lime-200 bg-slate-100">
            <img 
              src={user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`} 
              alt="Hồ sơ" 
              className="w-full h-full object-cover" 
            />
          </button>
        )}
      </header>

      {/* Main Content Area */}
      <main 
        key={session?.user?.id || 'unauthenticated'}
        className="flex-1 max-w-md mx-auto w-full p-4 overflow-y-auto hide-scrollbar"
      >
        {!session ? (
          <MeTab 
            isAuthenticated={false} 
            user={null}
            setUser={setUser}
            isResettingPassword={isResettingPassword}
            setIsResettingPassword={setIsResettingPassword}
          />
        ) : (
          <>
            {activeTab === 'home' && <HomeTab />}
            {activeTab === 'team' && <TeamTab />}
            {activeTab === 'me' && (
              <MeTab 
                isAuthenticated={true} 
                user={user}
                setUser={setUser}
                userId={session?.user?.id}
                isResettingPassword={isResettingPassword}
                setIsResettingPassword={setIsResettingPassword}
              />
            )}
          </>
        )}
      </main>

      {/* Bottom Navigation */}
      {session && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-lime-100 px-6 py-3 safe-bottom z-50">
          <div className="max-w-md mx-auto flex justify-between items-center">
            <button 
              onClick={() => setActiveTab('home')}
              className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'home' ? 'text-[#064e3b]' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <Home className="w-6 h-6" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Trang chủ</span>
            </button>
            
            <button 
              onClick={() => setActiveTab('team')}
              className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'team' ? 'text-[#064e3b]' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <Users className="w-6 h-6" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Đội nhóm</span>
            </button>
            
            <button 
              onClick={() => setActiveTab('me')}
              className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'me' ? 'text-[#064e3b]' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <User className="w-6 h-6" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Cá nhân</span>
            </button>
          </div>
        </nav>
      )}
    </div>
  );
};

export default App;
