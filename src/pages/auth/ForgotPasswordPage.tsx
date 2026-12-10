import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, CheckCircle2 } from 'lucide-react';
import { AuthShell } from './AuthShell';
import { Button } from '@/components/ui/Button';
import { authService } from '@/services/auth/authService';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError('Please enter your registered email address.');
      return;
    }
    setLoading(true);
    const res = await authService.resetPasswordForEmail(email);
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setSent(true);
  };

  return (
    <AuthShell title="Reset your password" subtitle="We will send a secure password recovery link to your email.">
      {sent ? (
        <div className="text-center space-y-4 py-2">
          <div className="w-12 h-12 rounded-xl bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6 text-[#10B981]" />
          </div>
          <p className="text-sm text-[#F5F7F6]">
            If an account exists for <span className="font-medium text-[#14DCC0]">{email}</span>, a recovery link
            has been sent.
          </p>
          <Link to="/login" className="inline-block">
            <Button variant="secondary" size="sm">
              Return to Sign In
            </Button>
          </Link>
        </div>
      ) : (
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
          <Button type="submit" loading={loading} className="w-full" size="lg">
            Send Recovery Link
          </Button>
          <p className="text-center text-xs text-[#94A39C]">
            <Link to="/login" className="text-[#14DCC0] hover:underline">
              Back to Sign In
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
