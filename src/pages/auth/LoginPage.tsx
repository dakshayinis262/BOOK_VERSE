import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { AuthShell } from './AuthShell';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';

export function LoginPage() {
  const { signIn, signInDemo, isDemo } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }
    setLoading(true);
    const res = await signIn(email, password);
    setLoading(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    toast({ type: 'success', title: 'Welcome back', description: 'Signed in to BookVerse.' });
    navigate('/dashboard');
  };

  const handleDemo = async (role: 'student' | 'admin') => {
    await signInDemo(role);
    toast({
      type: 'info',
      title: `Demo Mode: ${role === 'admin' ? 'Librarian Admin' : 'Student'}`,
      description: 'Using local sample data. Connect Supabase in .env for live persistence.',
    });
    navigate(role === 'admin' ? '/admin' : '/dashboard');
  };

  return (
    <AuthShell title="Sign in to BookVerse" subtitle="Access your library dashboard, borrowings, and AI recommendations.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#94A39C] mb-1.5">Email Address</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#94A39C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@university.edu"
              className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] placeholder-[#94A39C]/50 focus:outline-none focus:border-[#10B981]"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-[#94A39C]">Password</label>
            <Link to="/forgot-password" className="text-xs text-[#14DCC0] hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#94A39C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-9 pr-10 py-2.5 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] placeholder-[#94A39C]/50 focus:outline-none focus:border-[#10B981]"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A39C] hover:text-[#F5F7F6]"
              aria-label={showPass ? 'Hide password' : 'Show password'}
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <Button type="submit" loading={loading} className="w-full" size="lg">
          Sign In
        </Button>

        {isDemo && (
          <div className="pt-4 border-t border-white/[0.08] space-y-2.5">
            <p className="text-[11px] text-center text-[#94A39C]">
              Supabase is not configured yet. Explore immediately with Demo Mode:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => handleDemo('student')}>
                Demo Student
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={() => handleDemo('admin')}>
                Demo Admin
              </Button>
            </div>
          </div>
        )}

        <p className="text-center text-xs text-[#94A39C] pt-2">
          New to BookVerse?{' '}
          <Link to="/signup" className="text-[#14DCC0] hover:underline font-medium">
            Create a student account
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
