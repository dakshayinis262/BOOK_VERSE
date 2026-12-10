import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Badge } from '@/components/ui/Badge';

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const { isDemo } = useAuth();

  return (
    <div className="min-h-screen bg-[#050807] text-[#F5F7F6] flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      <div className="fixed inset-0 tech-grid pointer-events-none opacity-80" />
      <div className="fixed top-[-140px] left-1/2 -translate-x-1/2 w-[620px] h-[300px] rounded-full bg-[#10B981]/[0.1] blur-[110px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#10B981]/15 border border-[#10B981]/40 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-[#14DCC0]" />
            </div>
            <span className="font-semibold tracking-wider text-base text-[#F5F7F6]">BOOKVERSE</span>
          </Link>
          {isDemo && (
            <div className="pt-1">
              <Badge variant="amber">Demo Mode — Local Sandbox</Badge>
            </div>
          )}
          <h1 className="text-2xl font-bold pt-2">{title}</h1>
          <p className="text-sm text-[#94A39C]">{subtitle}</p>
        </div>

        <div className="glass-panel rounded-2xl p-6 sm:p-7 border border-white/[0.08] shadow-2xl">
          {children}
        </div>
      </div>
    </div>
  );
}
