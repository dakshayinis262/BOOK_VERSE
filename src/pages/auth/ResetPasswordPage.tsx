import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { AuthShell } from './AuthShell';
import { Button } from '@/components/ui/Button';
import { authService } from '@/services/auth/authService';
import { useToast } from '@/contexts/ToastContext';

export function ResetPasswordPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    const res = await authService.updatePassword(password);
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    toast({ type: 'success', title: 'Password updated', description: 'You can now sign in with your new password.' });
    navigate('/login');
  };

  return (
    <AuthShell title="Set new password" subtitle="Choose a strong password for your BookVerse account.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
            {error}
          </div>
        )}
        <div>
          <label className="block text-xs font-medium text-[#94A39C] mb-1.5">New Password</label>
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
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#94A39C] mb-1.5">Confirm New Password</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#94A39C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPass ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter password"
              className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] placeholder-[#94A39C]/50 focus:outline-none focus:border-[#10B981]"
            />
          </div>
        </div>
        <Button type="submit" loading={loading} className="w-full" size="lg">
          Update Password
        </Button>
      </form>
    </AuthShell>
  );
}
