import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import { demoStore } from '@/services/demoStore';
import type { AIRecommendation, Book, RecommendationQuery, ServiceResult } from '@/types';

const GEMINI_FUNCTION_NAME =
  (import.meta.env.VITE_GEMINI_FUNCTION_NAME as string | undefined) || 'recommend-books';

/**
 * Fallback deterministic recommendation engine using subject, category, difficulty, and interest scoring.
 * Never claims Gemini was called when it wasn't.
 */
function buildFallbackRecommendations(
  books: Book[],
  query: RecommendationQuery,
  limit = 6
): AIRecommendation[] {
  const tokens = [
    ...query.subjects,
    ...query.interests,
    ...query.categories,
    ...query.goals.split(/\s+/),
    ...query.objectives.split(/\s+/),
    ...query.skills.split(/\s+/),
  ]
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length > 2);

  const scored = books.map((book) => {
    let score = 0;
    const matchedSubjects: string[] = [];

    if (query.categories.includes(book.category)) score += 6;
    if (query.difficulty !== 'Any' && book.difficulty === query.difficulty) score += 4;

    if (query.mode === 'Beginner Learning' && book.difficulty === 'Beginner') score += 5;
    if (query.mode === 'Advanced Learning' && book.difficulty === 'Advanced') score += 5;
    if (query.mode === 'Self Improvement' && book.category === 'Self Improvement') score += 6;
    if (
      query.mode === 'Career Growth' &&
      ['Programming', 'Engineering', 'Business', 'Computer Science'].includes(book.category)
    ) {
      score += 4;
    }
    if (query.mode === 'Explore Something New' && !query.categories.includes(book.category)) {
      score += 3.5;
    }

    for (const subject of book.subjects) {
      if (tokens.some((tok) => subject.toLowerCase().includes(tok) || tok.includes(subject.toLowerCase()))) {
        score += 4;
        matchedSubjects.push(subject);
      }
    }

    const haystack = `${book.title} ${book.description} ${book.category}`.toLowerCase();
    for (const tok of tokens) {
      if (haystack.includes(tok)) score += 1.5;
    }

    score += book.average_rating * 0.5;
    return { book, score, matchedSubjects };
  });

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map(({ book, matchedSubjects }) => {
    const similar = books
      .filter((b) => b.id !== book.id && b.category === book.category)
      .slice(0, 2)
      .map((b) => b.title);

    return {
      id: `rec-fallback-${book.id}`,
      book_id: book.id,
      title: book.title,
      author: book.author,
      cover_url: book.cover_url,
      reason: `Matched on ${book.category}${
        matchedSubjects.length ? ` (${matchedSubjects.slice(0, 2).join(', ')})` : ''
      } and aligned with your ${query.mode.toLowerCase()} focus${
        query.difficulty !== 'Any' ? ` at ${query.difficulty} level` : ''
      }.`,
      difficulty_level: book.difficulty ?? 'Intermediate',
      relevant_subjects: matchedSubjects.length ? matchedSubjects : book.subjects.slice(0, 3),
      learning_benefits: [
        `Builds strong foundation in ${book.subjects[0] ?? book.category}`,
        `Rated ${book.average_rating.toFixed(1)}/5 by ${book.total_reviews} readers`,
      ],
      similar_titles: similar,
      in_catalog: true,
      available_copies: book.available_copies,
      source: 'fallback',
    };
  });
}

export const recommendationService = {
  async generateRecommendations(
    query: RecommendationQuery,
    catalogBooks: Book[]
  ): Promise<ServiceResult<{ recommendations: AIRecommendation[]; usedGemini: boolean; fallbackReason?: string }>> {
    // Attempt secure Supabase Edge Function (which holds the Gemini API key server-side)
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.functions.invoke(GEMINI_FUNCTION_NAME, {
          body: { query },
        });

        if (!error && data && Array.isArray(data.recommendations)) {
          const validated: AIRecommendation[] = data.recommendations
            .filter((item: Record<string, unknown>) => typeof item.title === 'string' && typeof item.author === 'string')
            .map((item: Record<string, unknown>, idx: number) => {
              const catalogMatch = catalogBooks.find(
                (b) =>
                  b.title.toLowerCase() === String(item.title).toLowerCase() ||
                  (item.book_id && b.id === String(item.book_id))
              );
              return {
                id: `rec-gemini-${idx}-${Date.now()}`,
                book_id: catalogMatch?.id,
                title: catalogMatch ? catalogMatch.title : String(item.title),
                author: catalogMatch ? catalogMatch.author : String(item.author),
                cover_url: catalogMatch?.cover_url,
                reason: String(item.reason ?? 'Recommended based on your learning profile.'),
                difficulty_level:
                  item.difficulty_level === 'Beginner' ||
                  item.difficulty_level === 'Intermediate' ||
                  item.difficulty_level === 'Advanced'
                    ? item.difficulty_level
                    : 'Intermediate',
                relevant_subjects: Array.isArray(item.relevant_subjects)
                  ? item.relevant_subjects.map(String)
                  : [],
                learning_benefits: Array.isArray(item.learning_benefits)
                  ? item.learning_benefits.map(String)
                  : [],
                similar_titles: Array.isArray(item.similar_titles) ? item.similar_titles.map(String) : [],
                in_catalog: Boolean(catalogMatch),
                available_copies: catalogMatch?.available_copies,
                source: 'gemini',
              };
            });

          if (validated.length > 0) {
            return {
              data: { recommendations: validated, usedGemini: true },
              error: null,
              isDemo: false,
            };
          }
        }

        const fallback = buildFallbackRecommendations(catalogBooks, query);
        return {
          data: {
            recommendations: fallback,
            usedGemini: false,
            fallbackReason: error?.message ?? 'Gemini Edge Function unavailable; showing catalog-matched recommendations.',
          },
          error: null,
          isDemo: false,
        };
      } catch (err) {
        const fallback = buildFallbackRecommendations(catalogBooks, query);
        return {
          data: {
            recommendations: fallback,
            usedGemini: false,
            fallbackReason:
              err instanceof Error
                ? err.message
                : 'Gemini Edge Function unreachable; showing catalog-matched recommendations.',
          },
          error: null,
          isDemo: false,
        };
      }
    }

    // Demo / offline mode: explicitly use local catalog matching algorithm
    const books = catalogBooks.length > 0 ? catalogBooks : demoStore.getBooks();
    const fallback = buildFallbackRecommendations(books, query);
    return {
      data: {
        recommendations: fallback,
        usedGemini: false,
        fallbackReason: 'Running in Demo Mode without Gemini Edge Function; using subject & interest matching.',
      },
      error: null,
      isDemo: true,
    };
  },
};
