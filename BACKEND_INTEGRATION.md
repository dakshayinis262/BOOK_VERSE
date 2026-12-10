# BookVerse — Backend Integration Guide (Supabase + Gemini)

This document specifies the exact database schema, Row Level Security (RLS) policies, atomic RPC functions, and Edge Function contract expected by the BookVerse frontend.

## 1. Environment Variables (Frontend & Vercel)

Create a `.env.local` file in the project root (and configure the exact same variables in **Vercel → Project Settings → Environment Variables**):

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
VITE_GEMINI_FUNCTION_NAME=recommend-books
```

---

## 2. Database Tables (`supabase/schema.sql`)

Run `supabase/schema.sql` in the Supabase SQL Editor to create:

- `profiles`: Linked to `auth.users(id)`. Stores `full_name`, `role` (`'student'` | `'admin'`), `college`, `department`, `academic_year`, `preferred_subjects`, `reading_interests`, `favorite_categories`, `reading_goals`.
- `books`: Catalog holdings (`title`, `author`, `category`, `subjects`, `description`, `isbn`, `published_year`, `cover_url`, `total_copies`, `available_copies`, `average_rating`, `total_reviews`, `difficulty`).
- `borrowings`: Loan lifecycle (`user_id`, `book_id`, `status`: `'pending' | 'active' | 'return_requested' | 'returned' | 'overdue' | 'rejected'`, `borrow_date`, `due_date`, `return_date`).
- `wishlists`: Per-user saved books with unique `(user_id, book_id)` constraint, `priority`, and `custom_tag`.
- `reviews`: Per-user book reviews with unique `(user_id, book_id)` constraint and `helpful_votes`.
- `reservations`: Queue-ordered reservations (`waiting`, `available`, `fulfilled`, `cancelled`, `expired`) for checked-out books.
- `notifications`: Per-user read/unread notification records.
- `learning_paths`: Sequential reading milestones (`jsonb`) tied to a student's skill level and goal.
- `collections`: Curated & faculty course reading lists.
- `book_requests`: Student acquisition requests (`pending`, `approved`, `ordered`, `acquired`, `rejected`).

---

## 3. Required RPC Functions (Atomic Stock & Role Security)

The frontend **never** updates `books.available_copies` directly from the browser. Instead, it calls:

1. `borrow_book(p_book_id uuid)`
   - Verifies `auth.uid()` is authenticated.
   - Prevents duplicate active/pending borrowing for the same book.
   - Locks the `books` row (`FOR UPDATE`), checks `available_copies > 0`, decrements `available_copies`, and inserts into `borrowings`.
2. `request_return_book(p_borrowing_id uuid)`
   - Updates `borrowings.status` to `'return_requested'` for the owning student.
3. `approve_borrow_request(p_borrowing_id uuid)` *(Admin only)*
   - Verifies `profiles.role = 'admin'`, transitions `'pending'` to `'active'`.
4. `reject_borrow_request(p_borrowing_id uuid)` *(Admin only)*
   - Verifies `profiles.role = 'admin'`, transitions `'pending'` to `'rejected'` and restores stock if needed.
5. `process_book_return(p_borrowing_id uuid)` *(Admin only)*
   - Verifies `profiles.role = 'admin'`, marks borrowing `'returned'` with `return_date = now()`, and atomically increments `books.available_copies` (capped at `total_copies`).

---

## 4. Gemini Edge Function (`recommend-books`)

Deploy a Supabase Edge Function named `recommend-books` (with `GEMINI_API_KEY` stored in Supabase Secrets, **never** in the frontend).

### Request Payload
```json
{
  "query": {
    "mode": "Beginner Friendly",
    "subjects": ["Machine Learning"],
    "interests": ["Artificial Intelligence"],
    "skills": "Python basics",
    "goals": "I want to learn machine learning from beginner level.",
    "difficulty": "Beginner",
    "categories": ["Machine Learning"],
    "objectives": "Build strong intuition"
  }
}
```

### Expected JSON Response
```json
{
  "recommendations": [
    {
      "title": "Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow",
      "author": "Aurélien Géron",
      "reason": "Practical Python-first introduction matching your beginner ML goal.",
      "difficulty_level": "Beginner",
      "relevant_subjects": ["Python", "Scikit-Learn", "Applied ML"],
      "learning_benefits": ["End-to-end ML project workflow"],
      "similar_titles": ["The Hundred-Page Machine Learning Book"]
    }
  ]
}
```

---

## 5. Seeding the 50 Books

Run the seed script once `VITE_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set:

```bash
node scripts/seedBooks.mjs
```
