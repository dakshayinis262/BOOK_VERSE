-- BookVerse: Safe, Idempotent 30-Book Catalog Seed Script
-- Run in Supabase SQL Editor.
-- Preserves existing tables, profiles, auth, constraints, and RLS policies.
-- Does NOT insert fake borrowings, reviews, or user activity.

-- 1. Ensure secure SELECT access for catalog books (RLS remains enabled)
grant usage on schema public to anon, authenticated;
grant select on table public.books to anon, authenticated;
grant insert, update, delete on table public.books to authenticated;

alter table public.books enable row level security;

drop policy if exists "Anyone can read books" on public.books;
create policy "Anyone can read books"
  on public.books
  for select
  to anon, authenticated
  using (true);

-- 2. Insert 30 realistic sample books using core schema columns
-- (idempotent: skips any existing title + author)
insert into public.books (
  title,
  author,
  category,
  description,
  isbn,
  published_year,
  cover_url,
  total_copies,
  available_copies
)
select
  v.title,
  v.author,
  v.category,
  v.description,
  v.isbn,
  v.published_year,
  v.cover_url,
  v.total_copies,
  v.available_copies
from (
  values
    (
      'Artificial Intelligence: A Modern Approach',
      'Stuart Russell & Peter Norvig',
      'Artificial Intelligence',
      'Comprehensive textbook on the theory and practice of artificial intelligence, covering intelligent agents, search, logic, planning, and modern machine learning.',
      '9780134610993',
      2020,
      'https://covers.openlibrary.org/b/isbn/9780134610993-L.jpg?default=false',
      8, 6
    ),
    (
      'Reinforcement Learning: An Introduction',
      'Richard S. Sutton & Andrew G. Barto',
      'Artificial Intelligence',
      'Classic textbook on reinforcement learning, covering tabular methods, function approximation, and temporal-difference learning.',
      '9780262039246',
      2018,
      'https://covers.openlibrary.org/b/isbn/9780262039246-L.jpg?default=false',
      5, 4
    ),
    (
      'Human Compatible',
      'Stuart Russell',
      'Artificial Intelligence',
      'Proposes a foundation for AI in which machines are provably beneficial and deferential to human preferences.',
      '9780525558613',
      2019,
      'https://covers.openlibrary.org/b/isbn/9780525558613-L.jpg?default=false',
      4, 3
    ),
    (
      'Deep Learning',
      'Ian Goodfellow, Yoshua Bengio & Aaron Courville',
      'Machine Learning',
      'Authoritative mathematical and conceptual introduction to deep learning for graduate students and practitioners.',
      '9780262035613',
      2016,
      'https://covers.openlibrary.org/b/isbn/9780262035613-L.jpg?default=false',
      6, 4
    ),
    (
      'Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow',
      'Aurélien Géron',
      'Machine Learning',
      'Practical, code-first guide to building end-to-end machine learning and deep learning systems using modern Python libraries.',
      '9781098125974',
      2022,
      'https://covers.openlibrary.org/b/isbn/9781098125974-L.jpg?default=false',
      10, 8
    ),
    (
      'Pattern Recognition and Machine Learning',
      'Christopher M. Bishop',
      'Machine Learning',
      'Rigorous treatment of pattern recognition and machine learning from a Bayesian perspective.',
      '9780387310732',
      2006,
      'https://covers.openlibrary.org/b/isbn/9780387310732-L.jpg?default=false',
      5, 3
    ),
    (
      'The Hundred-Page Machine Learning Book',
      'Andriy Burkov',
      'Machine Learning',
      'Concise yet thorough overview of core machine learning algorithms, intuition, and practical workflows.',
      '9781999579500',
      2019,
      'https://covers.openlibrary.org/b/isbn/9781999579500-L.jpg?default=false',
      8, 6
    ),
    (
      'Designing Data-Intensive Applications',
      'Martin Kleppmann',
      'Computer Science',
      'Deep dive into the architecture of modern data systems, covering replication, partitioning, consensus, and stream processing.',
      '9781449373320',
      2017,
      'https://covers.openlibrary.org/b/isbn/9781449373320-L.jpg?default=false',
      9, 7
    ),
    (
      'Introduction to Algorithms',
      'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest & Clifford Stein',
      'Computer Science',
      'Standard university reference (CLRS) for algorithm design and analysis, balancing mathematical rigor with clear pseudocode.',
      '9780262046305',
      2022,
      'https://covers.openlibrary.org/b/isbn/9780262046305-L.jpg?default=false',
      12, 9
    ),
    (
      'Structure and Interpretation of Computer Programs',
      'Harold Abelson & Gerald Jay Sussman',
      'Computer Science',
      'Classic exploration of foundational principles of computation, abstraction, recursion, and metalinguistic design.',
      '9780262510875',
      1996,
      'https://covers.openlibrary.org/b/isbn/9780262510875-L.jpg?default=false',
      5, 5
    ),
    (
      'Computer Networking: A Top-Down Approach',
      'James F. Kurose & Keith W. Ross',
      'Computer Science',
      'Teaches computer networking from the application layer down to the physical layer using real-world Internet protocols.',
      '9780136681557',
      2021,
      'https://covers.openlibrary.org/b/isbn/9780136681557-L.jpg?default=false',
      6, 4
    ),
    (
      'Clean Code',
      'Robert C. Martin',
      'Programming',
      'Practical handbook of agile software craftsmanship detailing principles and heuristics for writing readable, maintainable code.',
      '9780132350884',
      2008,
      'https://covers.openlibrary.org/b/isbn/9780132350884-L.jpg?default=false',
      8, 0
    ),
    (
      'The Pragmatic Programmer',
      'David Thomas & Andrew Hunt',
      'Programming',
      'Timeless lessons on software development pragmatism, debugging, orthogonality, and continuous learning.',
      '9780135957059',
      2019,
      'https://covers.openlibrary.org/b/isbn/9780135957059-L.jpg?default=false',
      7, 5
    ),
    (
      'Fluent Python',
      'Luciano Ramalho',
      'Programming',
      'Learn how to write idiomatic, high-performance Python by leveraging its data model, iterators, decorators, and async capabilities.',
      '9781492056355',
      2022,
      'https://covers.openlibrary.org/b/isbn/9781492056355-L.jpg?default=false',
      6, 4
    ),
    (
      'Eloquent JavaScript',
      'Marijn Haverbeke',
      'Programming',
      'Modern introduction to programming in JavaScript, covering language fundamentals, the DOM, and Node.js.',
      '9781593279509',
      2018,
      'https://covers.openlibrary.org/b/isbn/9781593279509-L.jpg?default=false',
      8, 6
    ),
    (
      'Programming TypeScript',
      'Boris Cherny',
      'Programming',
      'Master TypeScript type systems, generics, type inference, and error handling for large-scale web applications.',
      '9781492037651',
      2019,
      'https://covers.openlibrary.org/b/isbn/9781492037651-L.jpg?default=false',
      6, 5
    ),
    (
      'Linear Algebra Done Right',
      'Sheldon Axler',
      'Mathematics',
      'Conceptual, determinant-free approach to linear algebra designed to build deep intuition for abstract vector spaces.',
      '9783319110790',
      2015,
      'https://covers.openlibrary.org/b/isbn/9783319110790-L.jpg?default=false',
      7, 5
    ),
    (
      'Mathematics for Machine Learning',
      'Marc Peter Deisenroth, A. Aldo Faisal & Cheng Soon Ong',
      'Mathematics',
      'Bridges the gap between foundational university mathematics and modern machine learning algorithms.',
      '9781108455145',
      2020,
      'https://covers.openlibrary.org/b/isbn/9781108455145-L.jpg?default=false',
      9, 7
    ),
    (
      'Introduction to Probability',
      'Joseph K. Blitzstein & Jessica Hwang',
      'Mathematics',
      'Acclaimed textbook developing deep probabilistic intuition through conditioning, distributions, and rigorous proofs.',
      '9781138369917',
      2019,
      'https://covers.openlibrary.org/b/isbn/9781138369917-L.jpg?default=false',
      6, 4
    ),
    (
      'A Brief History of Time',
      'Stephen Hawking',
      'Science',
      'Landmark popular science exploration of the universe, spacetime, black holes, and the quest for a unified theory of physics.',
      '9780553380163',
      1998,
      'https://covers.openlibrary.org/b/isbn/9780553380163-L.jpg?default=false',
      8, 6
    ),
    (
      'Cosmos',
      'Carl Sagan',
      'Science',
      'Poetic and scientific journey through 15 billion years of cosmic evolution and human curiosity.',
      '9780345539434',
      2013,
      'https://covers.openlibrary.org/b/isbn/9780345539434-L.jpg?default=false',
      6, 4
    ),
    (
      'Sapiens: A Brief History of Humankind',
      'Yuval Noah Harari',
      'Science',
      'Traces how Homo sapiens evolved from an insignificant ape to the dominant force shaping planet Earth.',
      '9780062316097',
      2015,
      'https://covers.openlibrary.org/b/isbn/9780062316097-L.jpg?default=false',
      9, 7
    ),
    (
      'Dune',
      'Frank Herbert',
      'Fiction',
      'Set on the desert planet Arrakis, this epic science fiction masterpiece explores power, ecology, and human destiny.',
      '9780441172719',
      1965,
      'https://covers.openlibrary.org/b/isbn/9780441172719-L.jpg?default=false',
      10, 8
    ),
    (
      'Project Hail Mary',
      'Andy Weir',
      'Fiction',
      'A lone astronaut wakes up on an interstellar mission to save Earth, relying on science, ingenuity, and an unexpected ally.',
      '9780593135204',
      2021,
      'https://covers.openlibrary.org/b/isbn/9780593135204-L.jpg?default=false',
      8, 5
    ),
    (
      'Zero to One',
      'Peter Thiel & Blake Masters',
      'Business',
      'Notes on how to build companies that create genuinely new value rather than competing in saturated markets.',
      '9780804139298',
      2014,
      'https://covers.openlibrary.org/b/isbn/9780804139298-L.jpg?default=false',
      7, 5
    ),
    (
      'The Lean Startup',
      'Eric Ries',
      'Business',
      'Systematic framework for building products under extreme uncertainty through rapid experimentation and customer feedback.',
      '9780307887894',
      2011,
      'https://covers.openlibrary.org/b/isbn/9780307887894-L.jpg?default=false',
      6, 4
    ),
    (
      'Atomic Habits',
      'James Clear',
      'Self Improvement',
      'Actionable system for compounding tiny daily improvements into remarkable long-term academic and personal results.',
      '9780735211292',
      2018,
      'https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg?default=false',
      12, 9
    ),
    (
      'Deep Work',
      'Cal Newport',
      'Self Improvement',
      'Rules for focused success in a distracted world—essential for students mastering complex technical subjects.',
      '9781455586691',
      2016,
      'https://covers.openlibrary.org/b/isbn/9781455586691-L.jpg?default=false',
      9, 6
    ),
    (
      'The Design of Everyday Things',
      'Don Norman',
      'Engineering',
      'Foundational text on human-centered design, explaining why some products delight users while others frustrate them.',
      '9780465050659',
      2013,
      'https://covers.openlibrary.org/b/isbn/9780465050659-L.jpg?default=false',
      7, 5
    ),
    (
      'Thinking, Fast and Slow',
      'Daniel Kahneman',
      'Psychology',
      'Reveals the two systems that drive how we think, judge, and make decisions.',
      '9780374533557',
      2011,
      'https://covers.openlibrary.org/b/isbn/9780374533557-L.jpg?default=false',
      8, 5
    )
) as v(
  title,
  author,
  category,
  description,
  isbn,
  published_year,
  cover_url,
  total_copies,
  available_copies
)
where not exists (
  select 1
  from public.books b
  where b.title = v.title
    and b.author = v.author
);
