import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Receipt,
  Scale,
  Activity,
  Settings,
  Plus,
  LogOut,
  Download,
  WifiOff,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar } from '@/components/ui/avatar';
import { SettlrLogo } from '@/components/ui/logo';
import { SettlrBuddy } from '@/components/common/SettlrBuddy';
import { cn, getDisplayName } from '@/lib/utils';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const desktopNav = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/groups', label: 'My Groups', icon: Users },
  { to: '/expenses', label: 'Expenses', icon: Receipt },
  { to: '/balances', label: 'Balances', icon: Scale },
  { to: '/activity', label: 'Activity', icon: Activity },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell() {
  const { profile, user, signOut } = useAuth();
  const navigate = useNavigate();
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [cmdOpen, setCmdOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
      } else if (!isTyping && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        navigate('/expenses/new');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  const displayName = getDisplayName({
    name: profile?.name || (user?.user_metadata?.name as string | undefined),
    full_name:
      profile?.full_name ||
      (user?.user_metadata?.full_name as string | undefined),
    email: profile?.email || user?.email,
  });

  return (
    <div className="min-h-screen bg-[#0B0D0E] text-[#F5F7F8] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-[#262B31] bg-[#0B0D0E]">
        <div className="flex items-center justify-between h-16 px-5 border-b border-[#262B31]">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center cursor-pointer"
          >
            <SettlrLogo size="sm" />
          </button>
        </div>

        <div className="p-4">
          <button
            onClick={() => navigate('/expenses/new')}
            className="w-full flex items-center justify-center gap-2 h-10 rounded-xl bg-[#C8FF29] hover:bg-[#D8FF61] text-[#0B0D0E] font-semibold text-sm transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Add Expense
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {desktopNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-[#14171A] text-[#C8FF29] border border-[#262B31]'
                    : 'text-[#939CA6] hover:text-[#F5F7F8] hover:bg-[#14171A]/60'
                )
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {installPrompt && (
          <div className="px-3 pb-2">
            <button
              onClick={handleInstall}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl border border-[#C8FF29]/30 bg-[#C8FF29]/10 text-[#C8FF29] text-xs font-medium hover:bg-[#C8FF29]/15 transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Install SETTLR App
            </button>
          </div>
        )}

        <div className="p-3 border-t border-[#262B31]">
          <div className="flex items-center gap-3 p-2 rounded-xl bg-[#14171A] border border-[#262B31]">
            <button
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
            >
              <Avatar name={displayName} src={profile?.avatar_url} size="sm" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#F5F7F8] truncate">
                  {displayName}
                </div>
                <div className="text-[11px] text-[#939CA6] truncate">
                  {user?.email}
                </div>
              </div>
            </button>
            <button
              onClick={signOut}
              title="Sign out"
              className="p-1.5 rounded-lg text-[#939CA6] hover:text-[#FF5C5C] hover:bg-[#1B1F24] transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* Mobile Top Bar */}
        <header className="md:hidden sticky top-0 z-30 h-16 px-4 border-b border-white/[0.08] bg-[#090B0C]/95 backdrop-blur-xl flex items-center justify-between">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center cursor-pointer"
          >
            <SettlrLogo size="sm" />
          </button>
          <div className="flex items-center gap-2.5">
            {installPrompt && (
              <button
                onClick={handleInstall}
                className="px-2.5 py-1.5 rounded-xl bg-[#C8FF29]/15 text-[#C8FF29] text-xs font-medium flex items-center gap-1"
              >
                <Download className="h-3.5 w-3.5" />
                Install
              </button>
            )}
            <button
              onClick={() => navigate('/activity')}
              aria-label="Activity"
              className="p-2 rounded-xl border border-white/[0.08] bg-[#111417] text-[#8B949E] hover:text-[#F5F7F8]"
            >
              <Activity className="h-4 w-4" />
            </button>
            <button onClick={() => navigate('/profile')} className="cursor-pointer">
              <Avatar name={displayName} src={profile?.avatar_url} size="sm" />
            </button>
          </div>
        </header>

        {isOffline && (
          <div className="bg-[#FBBF24]/15 border-b border-[#FBBF24]/30 px-4 py-2 text-xs text-[#FBBF24] flex items-center justify-center gap-2">
            <WifiOff className="h-3.5 w-3.5" />
            You are offline. Showing cached app shell — financial writes require an internet connection to prevent conflicts.
          </div>
        )}

        <main className="flex-1 p-4 md:p-8 pb-24 md:pb-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-[68px] pb-[env(safe-area-inset-bottom)] border-t border-white/[0.08] bg-[#090B0C]/95 backdrop-blur-xl px-2 flex items-center justify-around">
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            cn(
              'flex flex-col items-center justify-center gap-1 px-3 py-1 rounded-xl text-[11px] font-medium',
              isActive ? 'text-[#C8FF29]' : 'text-[#939CA6]'
            )
          }
        >
          <LayoutDashboard className="h-5 w-5" />
          Home
        </NavLink>

        <NavLink
          to="/groups"
          className={({ isActive }) =>
            cn(
              'flex flex-col items-center justify-center gap-1 px-3 py-1 rounded-xl text-[11px] font-medium',
              isActive ? 'text-[#C8FF29]' : 'text-[#939CA6]'
            )
          }
        >
          <Users className="h-5 w-5" />
          Groups
        </NavLink>

        <button
          onClick={() => navigate('/expenses/new')}
          className="-mt-5 h-12 w-12 rounded-2xl bg-[#C8FF29] text-[#0B0D0E] shadow-lg shadow-[#C8FF29]/20 flex items-center justify-center hover:bg-[#D8FF61] transition-transform active:scale-95 cursor-pointer"
          aria-label="Add Expense"
        >
          <Plus className="h-6 w-6 stroke-[2.5]" />
        </button>

        <NavLink
          to="/balances"
          className={({ isActive }) =>
            cn(
              'flex flex-col items-center justify-center gap-1 px-3 py-1 rounded-xl text-[11px] font-medium',
              isActive ? 'text-[#C8FF29]' : 'text-[#939CA6]'
            )
          }
        >
          <Scale className="h-5 w-5" />
          Balances
        </NavLink>

        <NavLink
          to="/profile"
          className={({ isActive }) =>
            cn(
              'flex flex-col items-center justify-center gap-1 px-3 py-1 rounded-xl text-[11px] font-medium',
              isActive ? 'text-[#C8FF29]' : 'text-[#939CA6]'
            )
          }
        >
          <UserIcon className="h-5 w-5" />
          Profile
        </NavLink>
      </nav>

      {/* Command-K Quick Palette */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center pt-24 px-4"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#12161A] p-3 shadow-2xl space-y-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8B949E] flex items-center justify-between">
              <span>Quick Jump</span>
              <span className="font-mono text-[10px] text-[#656E78]">ESC</span>
            </div>
            {[
              { label: 'Add Expense', to: '/expenses/new' },
              { label: 'Settle Up', to: '/settle' },
              { label: 'Overview', to: '/dashboard' },
              { label: 'My Groups', to: '/groups' },
              { label: 'Balances', to: '/balances' },
              { label: 'Activity', to: '/activity' },
              { label: 'Profile & UPI ID', to: '/profile' },
            ].map((item) => (
              <button
                key={item.to}
                type="button"
                onClick={() => {
                  setCmdOpen(false);
                  navigate(item.to);
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-[#F5F7F8] hover:bg-[#C8FF29]/15 hover:text-[#C8FF29] transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
      <SettlrBuddy />
    </div>
  );
}
