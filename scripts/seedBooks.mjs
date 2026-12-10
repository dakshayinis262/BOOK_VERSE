/**
 * Seeds the 50 curated books into Supabase `books` table.
 * Usage:
 *   SUPABASE_URL=https://xxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=xxx node scripts/seedBooks.mjs
 */
import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import path from 'node:path';

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.');
  process.exit(1);
}

const seedPath = path.resolve(process.cwd(), 'src/data/seedBooks.ts');
const raw = fs.readFileSync(seedPath, 'utf8');
const match = raw.match(/export const SEED_BOOKS: Book\[\] = (\[[\s\S]*\]);/);
if (!match) {
  console.error('Could not parse SEED_BOOKS from src/data/seedBooks.ts');
  process.exit(1);
}

// Note: uses Function evaluation only on local static seed file
const coverByIsbn = (isbn) => `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`;
const books = new Function('coverByIsbn', `return ${match[1]}`)(coverByIsbn).map(
  ({ id: _id, created_at: _created, ...rest }) => rest
);

const supabase = createClient(url, key);
const { error } = await supabase.from('books').insert(books);

if (error) {
  console.error('Seed failed:', error.message);
  process.exit(1);
}

console.log(`Successfully seeded ${books.length} books into Supabase.`);
