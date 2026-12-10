import { ShieldCheck, Database, KeyRound } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/contexts/AuthContext';
import { isSupabaseConfigured } from '@/services/supabase/client';

export function SettingsPage({ mode = 'student' }: { mode?: 'student' | 'admin' }) {
  const { user } = useAuth();

  return (
    <DashboardLayout
      mode={mode}
      title="Settings"
      subtitle="Environment status, security posture, and account configuration."
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
        <div className="glass-panel rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-[#14DCC0]" />
              <h2 className="text-sm font-semibold">Backend Connection</h2>
            </div>
            <Badge variant={isSupabaseConfigured ? 'emerald' : 'amber'}>
              {isSupabaseConfigured ? 'Supabase Connected' : 'Demo Mode'}
            </Badge>
          </div>
          <p className="text-xs text-[#94A39C] leading-relaxed">
            {isSupabaseConfigured
              ? 'BookVerse is connected to your live Supabase project for authentication, catalog, borrowing RPCs, and Edge Functions.'
              : 'No VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY detected. Running in isolated local Demo Mode.'}
          </p>
        </div>

        <div className="glass-panel rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#10B981]" />
              <h2 className="text-sm font-semibold">Security & Role</h2>
            </div>
            <Badge variant="teal">{user?.role || 'guest'}</Badge>
          </div>
          <p className="text-xs text-[#94A39C] leading-relaxed">
            Role permissions are enforced via Supabase Row Level Security (RLS) policies and server-side RPCs.
            Gemini API keys remain strictly on the backend Edge Function.
          </p>
        </div>

        <div className="glass-panel rounded-xl p-6 space-y-3 md:col-span-2">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#14DCC0]" />
            <h2 className="text-sm font-semibold">Session Details</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-1">
            <div className="p-3 rounded-lg bg-[#050807] border border-white/[0.06]">
              <p className="text-[#94A39C]">Account ID</p>
              <p className="font-mono-tech text-[#F5F7F6] mt-1 truncate">{user?.id}</p>
            </div>
            <div className="p-3 rounded-lg bg-[#050807] border border-white/[0.06]">
              <p className="text-[#94A39C]">Email</p>
              <p className="text-[#F5F7F6] mt-1 truncate">{user?.email}</p>
            </div>
            <div className="p-3 rounded-lg bg-[#050807] border border-white/[0.06]">
              <p className="text-[#94A39C]">Access Tier</p>
              <p className="font-mono-tech text-[#14DCC0] mt-1 uppercase">{user?.role}</p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
