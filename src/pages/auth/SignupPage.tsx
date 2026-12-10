import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { AuthShell } from './AuthShell';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';

export function SignupPage() {
  const { signUp } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !email.trim() || !password) {
      setError('All fields are required.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const res = await signUp(fullName, email, password);
    setLoading(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    toast({
      type: 'success',
      title: 'Account created',
      description: 'Welcome to BookVerse! Your student account is ready.',
    });
    navigate('/dashboard');
  };

  return (
    <AuthShell title="Create student account" subtitle="Join BookVerse to borrow books and get AI study recommendations.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#94A39C] mb-1.5">Full Name</label>
          <div className="relative">
            <User className="w-4 h-4 text-[#94A39C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Alex Chen"
              className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] placeholder-[#94A39C]/50 focus:outline-none focus:border-[#10B981]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#94A39C] mb-1.5">University Email</label>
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
          <label className="block text-xs font-medium text-[#94A39C] mb-1.5">Password</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#94A39C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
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

        <div>
          <label className="block text-xs font-medium text-[#94A39C] mb-1.5">Confirm Password</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#94A39C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPass ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] placeholder-[#94A39C]/50 focus:outline-none focus:border-[#10B981]"
            />
          </div>
        </div>

        <Button type="submit" loading={loading} className="w-full" size="lg">
          Create Student Account
        </Button>

        <p className="text-center text-xs text-[#94A39C] pt-2">
          Already have an account?{' '}
          <Link to="/login" className="text-[#14DCC0] hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
