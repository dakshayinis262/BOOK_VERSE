import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  Compass,
  FileCheck2,
  Home,
  LogOut,
  Menu,
  Search,
  Settings,
  Shield,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Badge } from '@/components/ui/Badge';
import { notificationService } from '@/services/notifications/notificationService';
import { bookService } from '@/services/books/bookService';
import { demoStore } from '@/services/demoStore';
import { cn, formatDate } from '@/utils/format';
import type { Book, NotificationItem } from '@/types';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const STUDENT_NAV: NavItem[] = [
  { to: '/dashboard', label: 'Home', icon: Home, end: true },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/my-library', label: 'My Library', icon: BookMarked },
  { to: '/reading-activity', label: 'Reading Activity', icon: Activity },
  { to: '/account', label: 'Account', icon: UserCog },
];

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Overview', icon: Home, end: true },
  { to: '/admin/books', label: 'Catalog', icon: BookOpen },
  { to: '/admin/requests', label: 'Requests', icon: FileCheck2 },
  { to: '/admin/students', label: 'Users', icon: Users },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export function DashboardLayout({
  children,
  mode = 'student',
  title,
  subtitle,
}: {
  children: React.ReactNode;
  mode?: 'student' | 'admin';
  title?: string;
  subtitle?: string;
}) {
  const { user, isDemo, signOut } = useAuth();
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [allBooks, setAllBooks] = useState<Book[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);

  const searchWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setRecentSearches(demoStore.getRecentSearches());
    bookService.listBooks({}).then((res) => setAllBooks(res.data ?? []));
  }, []);

  useEffect(() => {
    if (!user) return;
    notificationService.listMyNotifications(user.id).then((res) => {
      setNotifications(res.data ?? []);
    });
  }, [user]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allBooks
      .filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [allBooks, searchQuery]);

  const navItems = mode === 'admin' ? ADMIN_NAV : STUDENT_NAV;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    demoStore.addRecentSearch(searchQuery.trim());
    setRecentSearches(demoStore.getRecentSearches());
    setSearchFocused(false);
    navigate(`/discover?q=${encodeURIComponent(searchQuery.trim())}`);
    setSearchQuery('');
  };

  const handleMarkAllRead = async () => {
    if (!user) return;
    await notificationService.markAllAsRead(user.id);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0A100E] border-r border-white/[0.08]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.08]">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#10B981]/15 border border-[#10B981]/40 flex items-center justify-center">
            <BookOpen className="w-4 h-4 text-[#14DCC0]" />
          </div>
          <div>
            <span className="font-semibold tracking-wider text-sm text-[#F5F7F6] block leading-none">
              BOOKVERSE
            </span>
            <span className="font-mono-tech text-[10px] text-[#14DCC0] uppercase">
              {mode === 'admin' ? 'Admin Console' : 'Student Portal'}
            </span>
          </div>
        </Link>
        <button
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-1.5 text-[#94A39C] hover:text-[#F5F7F6]"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav aria-label="Sidebar navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all',
                  isActive
                    ? 'bg-[#10B981]/15 text-[#14DCC0] border border-[#10B981]/25'
                    : 'text-[#94A39C] hover:text-[#F5F7F6] hover:bg-white/[0.04] border border-transparent'
                )
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}

        {user?.role === 'admin' && (
          <div className="pt-4 mt-4 border-t border-white/[0.08]">
            <Link
              to={mode === 'admin' ? '/dashboard' : '/admin'}
              onClick={() => setDrawerOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium text-[#14DCC0] bg-[#14DCC0]/10 border border-[#14DCC0]/20 hover:bg-[#14DCC0]/15 transition-colors"
            >
              <Shield className="w-4 h-4 shrink-0" />
              <span>{mode === 'admin' ? 'Switch to Student View' : 'Open Admin Console'}</span>
            </Link>
          </div>
        )}
      </nav>

      <div className="p-3 border-t border-white/[0.08] space-y-2">
        <div className="flex items-center gap-3 px-2.5 py-2 rounded-lg bg-[#0E1714] border border-white/[0.06]">
          <div className="w-8 h-8 rounded-full bg-[#10B981]/20 border border-[#10B981]/40 flex items-center justify-center text-xs font-semibold text-[#14DCC0] shrink-0">
            {user?.full_name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[#F5F7F6] truncate">{user?.full_name || 'Student'}</p>
            <p className="text-[11px] text-[#94A39C] truncate">
              {user ? user.email || 'Signed in' : 'Not signed in'}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#94A39C] hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#050807] text-[#F5F7F6] flex">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            <SidebarContent />
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col pb-16 lg:pb-0">
        <header className="sticky top-0 z-30 h-16 bg-[#050807]/85 backdrop-blur-xl border-b border-white/[0.08] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-[#0E1714] border border-white/[0.08] text-[#94A39C] hover:text-[#F5F7F6]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div ref={searchWrapRef} className="hidden sm:block relative w-64 md:w-96">
              <form onSubmit={handleSearch}>
                <Search className="w-4 h-4 text-[#94A39C] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title, author, ISBN, subject..."
                  aria-label="Global catalog search"
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#0E1714] border border-white/[0.08] text-xs text-[#F5F7F6] placeholder-[#94A39C]/60 focus:outline-none focus:border-[#10B981]"
                />
              </form>

              {searchFocused && (searchSuggestions.length > 0 || recentSearches.length > 0) && (
                <div className="absolute left-0 right-0 mt-2 glass-panel rounded-xl border border-white/[0.1] p-2 shadow-2xl z-50 space-y-2">
                  {searchSuggestions.length > 0 ? (
                    <div>
                      <p className="px-2 py-1 text-[10px] font-mono-tech uppercase text-[#94A39C]">
                        Catalog Matches
                      </p>
                      {searchSuggestions.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            setSearchFocused(false);
                            setSearchQuery('');
                            navigate(`/books/${b.id}`);
                          }}
                          className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-white/[0.05] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#F5F7F6] truncate">{b.title}</p>
                            <p className="text-[11px] text-[#94A39C] truncate">{b.author}</p>
                          </div>
                          <span className="text-[10px] font-mono-tech text-[#14DCC0] shrink-0">
                            {b.category}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div>
                      <p className="px-2 py-1 text-[10px] font-mono-tech uppercase text-[#94A39C]">
                        Recent & Popular Searches
                      </p>
                      <div className="flex flex-wrap gap-1.5 px-2 pb-1">
                        {recentSearches.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => {
                              setSearchFocused(false);
                              navigate(`/discover?q=${encodeURIComponent(term)}`);
                            }}
                            className="px-2.5 py-1 rounded-md bg-[#050807] border border-white/[0.08] text-[11px] text-[#94A39C] hover:text-[#14DCC0] cursor-pointer"
                          >
                            {term}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isDemo && <Badge variant="amber">Demo Mode</Badge>}

            <div className="relative">
              <button
                onClick={() => setShowNotifs((v) => !v)}
                className="p-2 rounded-lg bg-[#0E1714] border border-white/[0.08] text-[#94A39C] hover:text-[#F5F7F6] relative cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#10B981] text-[#050807] text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifs && (
                <div className="absolute right-0 mt-2 w-80 glass-panel rounded-xl border border-white/[0.1] p-3.5 shadow-2xl z-40">
                  <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
                    <span className="text-xs font-semibold">Notifications</span>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-[11px] text-[#14DCC0] hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                      <Link
                        to="/notifications"
                        onClick={() => setShowNotifs(false)}
                        className="text-[11px] text-[#94A39C] hover:text-[#F5F7F6]"
                      >
                        Center
                      </Link>
                    </div>
                  </div>
                  <div className="pt-2.5 space-y-2 max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-[#94A39C] py-3 text-center">No notifications yet.</p>
                    ) : (
                      notifications.slice(0, 5).map((n) => (
                        <Link
                          key={n.id}
                          to={n.link || '/notifications'}
                          onClick={() => setShowNotifs(false)}
                          className={cn(
                            'block p-2.5 rounded-lg border text-xs transition-colors',
                            n.read
                              ? 'bg-[#050807]/50 border-white/[0.05] text-[#94A39C]'
                              : 'bg-[#10B981]/10 border-[#10B981]/25 text-[#F5F7F6]'
                          )}
                        >
                          <p className="font-medium">{n.title}</p>
                          <p className="text-[11px] text-[#94A39C] mt-0.5 line-clamp-2">{n.message}</p>
                          <p className="text-[10px] font-mono-tech text-[#94A39C]/70 mt-1">
                            {formatDate(n.created_at)}
                          </p>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link
              to={mode === 'admin' ? '/admin/settings' : '/account'}
              className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg bg-[#0E1714] border border-white/[0.08] hover:border-[#10B981]/40 transition-colors"
            >
              <div className="w-6 h-6 rounded-full bg-[#10B981]/20 flex items-center justify-center text-[11px] font-semibold text-[#14DCC0]">
                {user?.full_name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <span className="hidden md:inline text-xs font-medium text-[#F5F7F6] max-w-[120px] truncate">
                {user?.full_name || 'Account'}
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {(title || subtitle) && (
            <div>
              {title && <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{title}</h1>}
              {subtitle && <p className="text-sm text-[#94A39C] mt-1">{subtitle}</p>}
            </div>
          )}
          {children}
        </main>
      </div>

      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-[#0A100E]/95 backdrop-blur-xl border-t border-white/[0.08] flex items-center justify-around px-2"
      >
        {(mode === 'admin' ? ADMIN_NAV.slice(0, 4) : STUDENT_NAV.slice(0, 4)).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-md text-[10px]',
                  isActive ? 'text-[#14DCC0]' : 'text-[#94A39C]'
                )
              }
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[64px]">{item.label.split(' ')[0]}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
