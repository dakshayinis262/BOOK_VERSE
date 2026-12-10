import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, GraduationCap, Plus, Sparkles } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { bookService } from '@/services/books/bookService';
import { learningPathService } from '@/services/learningPaths/learningPathService';
import type { Book, LearningPath } from '@/types';

const PRESET_GOALS = [
  'Learn Machine Learning',
  'Learn Artificial Intelligence',
  'Learn Python',
  'Improve Communication',
  'Learn Business Fundamentals',
];

export function LearningPathsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [paths, setPaths] = useState<LearningPath[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [goal, setGoal] = useState('Learn Machine Learning');
  const [skillLevel, setSkillLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!user) return;
    Promise.all([learningPathService.listMyPaths(user.id), bookService.listBooks({})]).then(
      ([pRes, bRes]) => {
        setPaths(pRes.data ?? []);
        setBooks(bRes.data ?? []);
      }
    );
  }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !goal.trim()) return;
    setCreating(true);
    const res = await learningPathService.createPath(user.id, goal, skillLevel, books);
    setCreating(false);
    if (res.error || !res.data) {
      toast({ type: 'error', title: 'Could not generate pathway', description: res.error ?? undefined });
      return;
    }
    setPaths((prev) => [res.data!, ...prev]);
    toast({ type: 'success', title: 'Learning pathway created' });
  };

  const handleToggleMilestone = async (pathId: string, milestoneId: string) => {
    if (!user) return;
    const res = await learningPathService.toggleMilestone(pathId, milestoneId, user.id);
    if (res.data) {
      setPaths((prev) => prev.map((p) => (p.id === pathId ? res.data! : p)));
    }
  };

  return (
    <DashboardLayout
      title="Personalized Learning Paths"
      subtitle="Follow structured, sequential reading milestones tailored to your skill level."
    >
      <form onSubmit={handleCreate} className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap gap-2">
          {PRESET_GOALS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGoal(g)}
              className={`px-3 py-1.5 rounded-lg text-xs border cursor-pointer ${
                goal === g
                  ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#14DCC0]'
                  : 'bg-[#050807] border-white/[0.08] text-[#94A39C] hover:text-[#F5F7F6]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-7">
            <input
              type="text"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="Or enter a custom learning goal..."
              className="w-full px-3 py-2.5 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
            />
          </div>
          <div className="sm:col-span-3">
            <select
              value={skillLevel}
              onChange={(e) => setSkillLevel(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')}
              aria-label="Skill level"
              className="w-full px-3 py-2.5 rounded-lg bg-[#050807] border border-white/[0.1] text-sm text-[#F5F7F6]"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" loading={creating} className="w-full h-full">
              <Plus className="w-4 h-4" />
              Generate
            </Button>
          </div>
        </div>
      </form>

      {paths.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No learning paths yet"
          description="Select a learning goal above to generate a step-by-step book pathway."
        />
      ) : (
        <div className="space-y-5">
          {paths.map((path) => {
            const done = path.milestones.filter((m) => m.completed).length;
            const total = path.milestones.length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;

            return (
              <div key={path.id} className="glass-panel rounded-2xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#14DCC0]" />
                      <h2 className="text-lg font-semibold">{path.goal}</h2>
                      <Badge variant="teal">{path.skill_level}</Badge>
                    </div>
                    <p className="text-xs text-[#94A39C] mt-1">
                      {done} of {total} milestones completed ({pct}%)
                    </p>
                  </div>
                  <div className="w-full sm:w-48 h-2 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#10B981] to-[#14DCC0] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-2.5 pt-2">
                  {path.milestones.map((m) => (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-xl bg-[#050807]/70 border border-white/[0.06] flex items-center justify-between gap-4"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleMilestone(path.id, m.id)}
                        className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        {m.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0" />
                        ) : (
                          <Circle className="w-5 h-5 text-[#94A39C] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium truncate ${
                              m.completed ? 'line-through text-[#94A39C]' : 'text-[#F5F7F6]'
                            }`}
                          >
                            Step {m.step_order}: {m.title}
                          </p>
                          <p className="text-xs text-[#94A39C] truncate">
                            {m.author} • {m.focus_area}
                          </p>
                        </div>
                      </button>
                      {m.book_id && (
                        <Link to={`/books/${m.book_id}`}>
                          <Button variant="ghost" size="sm">
                            Open Book
                          </Button>
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
