import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { BOOK_CATEGORIES } from '@/data/seedBooks';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { profileService } from '@/services/profile/profileService';

export function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [college, setCollege] = useState(user?.college || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [academicYear, setAcademicYear] = useState(user?.academic_year || '');
  const [subjectsText, setSubjectsText] = useState((user?.preferred_subjects || []).join(', '));
  const [interestsText, setInterestsText] = useState((user?.reading_interests || []).join(', '));
  const [favoriteCategories, setFavoriteCategories] = useState<string[]>(user?.favorite_categories || []);
  const [readingGoals, setReadingGoals] = useState(user?.reading_goals || '');
  const [saving, setSaving] = useState(false);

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
      toast({ type: 'error', title: 'Failed to update profile', description: res.error });
      return;
    }

    await refreshProfile();
    toast({ type: 'success', title: 'Profile updated', description: 'Your academic preferences are saved.' });
  };

  return (
    <DashboardLayout
      title="Academic Profile & Preferences"
      subtitle="Keep your subjects and goals updated to improve AI book recommendations."
    >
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
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A39C] mb-1.5">College / School</label>
            <input
              type="text"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              placeholder="School of Engineering"
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A39C] mb-1.5">Department</label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Computer Science"
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A39C] mb-1.5">Academic Year</label>
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              placeholder="Junior (3rd Year)"
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#94A39C] mb-1.5">
              Preferred Subjects (comma separated)
            </label>
            <input
              type="text"
              value={subjectsText}
              onChange={(e) => setSubjectsText(e.target.value)}
              placeholder="Machine Learning, Algorithms, Linear Algebra"
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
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
              placeholder="AI Safety, Sci-Fi, Focus"
              className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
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
                      : 'bg-[#050807] border-white/[0.08] text-[#94A39C] hover:text-[#F5F7F6]'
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
            placeholder="Describe your learning or reading objectives for this semester..."
            className="w-full px-3 py-2 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6] focus:outline-none focus:border-[#10B981]"
          />
        </div>

        <Button type="submit" loading={saving}>
          <Save className="w-4 h-4" />
          Save Profile
        </Button>
      </form>
    </DashboardLayout>
  );
}
