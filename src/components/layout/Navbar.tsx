import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';

export function Navbar() {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath = user?.role === 'admin' ? '/admin' : '/dashboard';

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#050807]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-[#10B981]/15 border border-[#10B981]/40 flex items-center justify-center group-hover:shadow-[0_0_16px_rgba(16,185,129,0.4)] transition-shadow">
            <BookOpen className="w-4 h-4 text-[#14DCC0]" />
          </div>
          <span className="font-semibold tracking-wider text-sm text-[#F5F7F6]">BOOKVERSE</span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7 text-sm text-[#94A39C]">
          <Link to="/discover" className="hover:text-[#F5F7F6] transition-colors">
            Discover
          </Link>
          <a href="/#features" className="hover:text-[#F5F7F6] transition-colors">
            Features
          </a>
          <Link to="/recommendations" className="hover:text-[#F5F7F6] transition-colors">
            AI
          </Link>
          <a href="/#how-it-works" className="hover:text-[#F5F7F6] transition-colors">
            About
          </a>
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {user ? (
            <Link to={dashboardPath}>
              <Button size="sm">Open Dashboard</Button>
            </Link>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Login
                </Button>
              </Link>
              <Link to="/signup">
                <Button size="sm">Get Started</Button>
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="lg:hidden p-2 text-[#94A39C] hover:text-[#F5F7F6]"
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-white/[0.08] bg-[#0A100E] px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-2.5 text-sm text-[#94A39C]">
            <Link to="/discover" onClick={() => setMobileOpen(false)} className="hover:text-[#F5F7F6]">
              Discover
            </Link>
            <a href="/#features" onClick={() => setMobileOpen(false)} className="hover:text-[#F5F7F6]">
              Features
            </a>
            <Link to="/recommendations" onClick={() => setMobileOpen(false)} className="hover:text-[#F5F7F6]">
              AI
            </Link>
            <a href="/#how-it-works" onClick={() => setMobileOpen(false)} className="hover:text-[#F5F7F6]">
              About
            </a>
          </div>
          <div className="pt-3 border-t border-white/[0.08] flex gap-2">
            {user ? (
              <Link to={dashboardPath} className="w-full" onClick={() => setMobileOpen(false)}>
                <Button className="w-full" size="sm">
                  Open Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button variant="secondary" className="w-full" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/signup" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full" size="sm">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
