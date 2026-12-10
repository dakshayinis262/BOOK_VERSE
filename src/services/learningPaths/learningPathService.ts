import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import { demoStore } from '@/services/demoStore';
import type { Book, LearningMilestone, LearningPath, ServiceResult } from '@/types';

const PRESET_PATHS: Record<string, string[]> = {
  'Learn Python': ['Fluent Python', 'Eloquent JavaScript', 'Clean Code'],
  'Learn Artificial Intelligence': [
    'Life 3.0: Being Human in the Age of Artificial Intelligence',
    'Artificial Intelligence: A Modern Approach',
    'Reinforcement Learning: An Introduction',
  ],
  'Learn Machine Learning': [
    'Mathematics for Machine Learning',
    'Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow',
    'Pattern Recognition and Machine Learning',
  ],
  'Improve Communication': ['Deep Work', 'Atomic Habits', 'Thinking, Fast and Slow'],
  'Learn Business Fundamentals': ['Zero to One', 'The Lean Startup', 'Good Strategy Bad Strategy'],
};

function buildMilestones(
  goal: string,
  skillLevel: 'Beginner' | 'Intermediate' | 'Advanced',
  books: Book[]
): LearningMilestone[] {
  const presetTitles = PRESET_PATHS[goal];
  let chosen: Book[] = [];

  if (presetTitles) {
    chosen = presetTitles
      .map((t) => books.find((b) => b.title.toLowerCase().includes(t.toLowerCase())))
      .filter((b): b is Book => Boolean(b));
  }

  if (chosen.length < 3) {
    const tokens = goal
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2);
    const ranked = [...books]
      .map((b) => {
        let score = 0;
        if (b.difficulty === skillLevel) score += 4;
        const hay = `${b.title} ${b.category} ${b.subjects.join(' ')} ${b.description}`.toLowerCase();
        for (const tok of tokens) {
          if (hay.includes(tok)) score += 3;
        }
        return { b, score };
      })
      .sort((a, b) => b.score - a.score || b.b.average_rating - a.b.average_rating)
      .slice(0, 3)
      .map((x) => x.b);
    chosen = ranked;
  }

  return chosen.map((b, idx) => ({
    id: `m-${Date.now()}-${idx}`,
    book_id: b.id,
    title: b.title,
    author: b.author,
    step_order: idx + 1,
    focus_area: b.subjects[0] || b.category,
    completed: false,
  }));
}

export const learningPathService = {
  async listMyPaths(userId: string): Promise<ServiceResult<LearningPath[]>> {
    if (!isSupabaseConfigured || !supabase) {
      const list = demoStore
        .getLearningPaths()
        .filter((p) => p.user_id === userId)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      return { data: list, error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('learning_paths')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: (data as LearningPath[]) ?? [], error: null, isDemo: false };
  },

  async createPath(
    userId: string,
    goal: string,
    skillLevel: 'Beginner' | 'Intermediate' | 'Advanced',
    catalogBooks: Book[]
  ): Promise<ServiceResult<LearningPath>> {
    const milestones = buildMilestones(goal, skillLevel, catalogBooks);
    const path: LearningPath = {
      id: `path-${Date.now()}`,
      user_id: userId,
      goal: goal.trim(),
      skill_level: skillLevel,
      milestones,
      source: 'curated',
      created_at: new Date().toISOString(),
    };

    if (!isSupabaseConfigured || !supabase) {
      demoStore.setLearningPaths([path, ...demoStore.getLearningPaths()]);
      return { data: path, error: null, isDemo: true };
    }

    const { data, error } = await supabase
      .from('learning_paths')
      .insert({
        user_id: userId,
        goal: path.goal,
        skill_level: path.skill_level,
        milestones: path.milestones,
        source: path.source,
      })
      .select()
      .single();

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: data as LearningPath, error: null, isDemo: false };
  },

  async toggleMilestone(
    pathId: string,
    milestoneId: string,
    userId: string
  ): Promise<ServiceResult<LearningPath>> {
    if (!isSupabaseConfigured || !supabase) {
      const paths = demoStore.getLearningPaths();
      const idx = paths.findIndex((p) => p.id === pathId && p.user_id === userId);
      if (idx === -1) return { data: null, error: 'Learning path not found.', isDemo: true };
      paths[idx] = {
        ...paths[idx],
        milestones: paths[idx].milestones.map((m) =>
          m.id === milestoneId ? { ...m, completed: !m.completed } : m
        ),
      };
      demoStore.setLearningPaths(paths);
      return { data: paths[idx], error: null, isDemo: true };
    }

    const { data: existing, error: fetchErr } = await supabase
      .from('learning_paths')
      .select('*')
      .eq('id', pathId)
      .eq('user_id', userId)
      .single();

    if (fetchErr || !existing) {
      return { data: null, error: fetchErr?.message ?? 'Path not found', isDemo: false };
    }

    const updatedMilestones = ((existing as LearningPath).milestones ?? []).map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );

    const { data, error } = await supabase
      .from('learning_paths')
      .update({ milestones: updatedMilestones })
      .eq('id', pathId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) return { data: null, error: error.message, isDemo: false };
    return { data: data as LearningPath, error: null, isDemo: false };
  },
};
