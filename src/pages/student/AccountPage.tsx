import React, { useState } from 'react';
import { Bell, Database, KeyRound, Save, ShieldCheck } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { BOOK_CATEGORIES } from '@/data/seedBooks';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { profileService } from '@/services/profile/profileService';
import { isSupabaseConfigured } from '@/services/supabase/client';

export function AccountPage({ initialTab = 'profile' }: { initialTab?: 'profile' | 'preferences' | 'settings' }) {
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState<'profile' | 'preferences' | 'settings'>(initialTab);
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [college, setCollege] = useState(user?.college || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [academicYear, setAcademicYear] = useState(user?.academic_year || '');
  const [subjectsText, setSubjectsText] = useState((user?.preferred_subjects || []).join(', '));
  const [interestsText, setInterestsText] = useState((user?.reading_interests || []).join(', '));
  const [favoriteCategories, setFavoriteCategories] = useState<string[]>(user?.favorite_categories || []);
  const [readingGoals, setReadingGoals] = useState(user?.reading_goals || '');
  const [saving, setSaving] = useState(false);
  const [notifDueSoon, setNotifDueSoon] = useState(true);
  const [notifReservations, setNotifReservations] = useState(true);
  const [notifRecommendations, setNotifRecommendations] = useState(true);
  const [publicReviewsName, setPublicReviewsName] = useState(true);
  const [highContrastFocus, setHighContrastFocus] = useState(false);

  const toggleCategory = (cat: string) => {
    setFavoriteCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const res = await profileService.updateProfile(user.id, {
      full_name: fullName.trim() || user.full_name,
      college: college.trim(),
      department: department.trim(),
      academic_year: academicYear.trim(),
      preferred_subjects: subjectsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      reading_interests: interestsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      favorite_categories: favoriteCategories,
      reading_goals: readingGoals.trim(),
    });
    setSaving(false);

    if (res.error) {
      toast({ type: 'error', title: 'Update failed', description: res.error });
      return;
    }

    await refreshProfile();
    toast({ type: 'success', title: 'Account updated' });
  };

  return (
    <DashboardLayout
      title="Account"
      subtitle="Manage your academic profile, reading preferences, and backend security settings."
    >
      <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        {(
          [
            { key: 'profile', label: 'Profile' },
            { key: 'preferences', label: 'Reading Preferences' },
            { key: 'settings', label: 'Account Settings' },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
              tab === t.key
                ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#14DCC0]'
                : 'bg-[#0E1714] border-white/[0.08] text-[#94A39C]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <form onSubmit={handleSave} className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6 max-w-3xl">
          <div className="flex items-center gap-4 pb-6 border-b border-white/[0.08]">
            <div className="w-16 h-16 rounded-2xl bg-[#10B981]/20 border border-[#10B981]/40 flex items-center justify-center text-2xl font-bold text-[#14DCC0]">
              {user?.full_name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#F5F7F6]">{user?.full_name}</h2>
              <p className="text-xs text-[#94A39C]">{user?.email}</p>
              <p className="font-mono-tech text-[11px] text-[#14DCC0] uppercase mt-1">Role: {user?.role}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#94A39C] mb-1.5">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#94A39C] mb-1.5">College / School</label>
              <input
                type="text"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#94A39C] mb-1.5">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#94A39C] mb-1.5">Academic Year</label>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
              />
            </div>
          </div>

          <Button type="submit" loading={saving}>
            <Save className="w-4 h-4" />
            Save Profile
          </Button>
        </form>
      )}

      {tab === 'preferences' && (
        <form onSubmit={handleSave} className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6 max-w-3xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#94A39C] mb-1.5">
                Preferred Subjects (comma separated)
              </label>
              <input
                type="text"
                value={subjectsText}
                onChange={(e) => setSubjectsText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#94A39C] mb-1.5">
                Reading Interests (comma separated)
              </label>
              <input
                type="text"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A39C] mb-2">Favorite Categories</label>
            <div className="flex flex-wrap gap-2">
              {BOOK_CATEGORIES.map((cat) => {
                const active = favoriteCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#14DCC0]'
                        : 'bg-[#050807] border-white/[0.08] text-[#94A39C]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A39C] mb-1.5">Reading Goals</label>
            <textarea
              rows={3}
              value={readingGoals}
              onChange={(e) => setReadingGoals(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
            />
          </div>

          <Button type="submit" loading={saving}>
            <Save className="w-4 h-4" />
            Save Preferences
          </Button>
        </form>
      )}

      {tab === 'settings' && (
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
                ? 'Connected to live Supabase project with RLS and Edge Functions.'
                : 'No Supabase credentials detected. Running in isolated local Demo Mode.'}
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
              Role permissions are enforced via Supabase Row Level Security and server-side RPCs.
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

          <div className="glass-panel rounded-xl p-6 space-y-4 md:col-span-2">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#14DCC0]" />
              <h2 className="text-sm font-semibold">Notification, Privacy & Accessibility Controls</h2>
            </div>
            <div className="space-y-3 text-xs">
              {[
                {
                  label: 'Upcoming due date & overdue reminders',
                  checked: notifDueSoon,
                  toggle: () => setNotifDueSoon((v) => !v),
                },
                {
                  label: 'Reservation availability alerts',
                  checked: notifReservations,
                  toggle: () => setNotifReservations((v) => !v),
                },
                {
                  label: 'New AI recommendation & learning path updates',
                  checked: notifRecommendations,
                  toggle: () => setNotifRecommendations((v) => !v),
                },
                {
                  label: 'Privacy: Display my full name on public book reviews',
                  checked: publicReviewsName,
                  toggle: () => setPublicReviewsName((v) => !v),
                },
                {
                  label: 'Accessibility: High-visibility keyboard focus indicators',
                  checked: highContrastFocus,
                  toggle: () => setHighContrastFocus((v) => !v),
                },
              ].map((pref) => (
                <label
                  key={pref.label}
                  className="flex items-center justify-between p-3 rounded-lg bg-[#050807] border border-white/[0.06] cursor-pointer"
                >
                  <span className="text-[#F5F7F6]">{pref.label}</span>
                  <input
                    type="checkbox"
                    checked={pref.checked}
                    onChange={pref.toggle}
                    className="accent-[#10B981] w-4 h-4"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
