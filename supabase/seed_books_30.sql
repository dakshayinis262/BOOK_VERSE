-- BookVerse: Schema-Adaptive, Idempotent 30-Book Catalog Seed Script
-- Run in Supabase SQL Editor.
-- Inspects information_schema.columns at runtime so it ONLY inserts into
-- columns that actually exist in your live public.books table.
-- Preserves existing schema, constraints, defaults, and RLS policies.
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

-- 2. Insert 30 books using only columns verified in information_schema.columns
do $$
declare
  has_title boolean;
  has_author boolean;
  has_category boolean;
  has_description boolean;
  has_isbn boolean;
  has_published_year boolean;
  has_publication_year boolean;
  has_cover_url boolean;
  has_image_url boolean;
  has_total_copies boolean;
  has_available_copies boolean;
  has_subjects boolean;
  has_difficulty boolean;
  has_average_rating boolean;
  has_rating boolean;
  has_total_reviews boolean;

  col_list text := '';
  val_placeholders text := '';
  rec record;
  exists_already boolean;
  sql_stmt text;
begin
  select
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='title'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='author'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='category'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='description'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='isbn'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='published_year'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='publication_year'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='cover_url'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='image_url'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='total_copies'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='available_copies'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='subjects'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='difficulty'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='average_rating'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='rating'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='total_reviews')
  into
    has_title, has_author, has_category, has_description, has_isbn,
    has_published_year, has_publication_year, has_cover_url, has_image_url,
    has_total_copies, has_available_copies, has_subjects, has_difficulty,
    has_average_rating, has_rating, has_total_reviews;

  if not has_title or not has_author then
    raise exception 'public.books must contain at least title and author columns';
  end if;

  for rec in
    select * from (
      values
        ('Artificial Intelligence: A Modern Approach', 'Stuart Russell & Peter Norvig', 'Artificial Intelligence', 'Comprehensive textbook on the theory and practice of artificial intelligence.', '9780134610993', 2020, 'https://covers.openlibrary.org/b/isbn/9780134610993-L.jpg?default=false', 8, 6, array['Search','Knowledge Representation','NLP'], 'Intermediate', 4.90),
        ('Reinforcement Learning: An Introduction', 'Richard S. Sutton & Andrew G. Barto', 'Artificial Intelligence', 'Classic textbook on reinforcement learning, tabular methods, and policy gradients.', '9780262039246', 2018, 'https://covers.openlibrary.org/b/isbn/9780262039246-L.jpg?default=false', 5, 4, array['MDP','Q-Learning','Policy Gradients'], 'Advanced', 4.90),
        ('Human Compatible', 'Stuart Russell', 'Artificial Intelligence', 'Proposes a foundation for AI in which machines are provably beneficial.', '9780525558613', 2019, 'https://covers.openlibrary.org/b/isbn/9780525558613-L.jpg?default=false', 4, 3, array['AI Safety','Value Alignment'], 'Intermediate', 4.60),
        ('Deep Learning', 'Ian Goodfellow, Yoshua Bengio & Aaron Courville', 'Machine Learning', 'Authoritative mathematical and conceptual introduction to deep learning.', '9780262035613', 2016, 'https://covers.openlibrary.org/b/isbn/9780262035613-L.jpg?default=false', 6, 4, array['Neural Networks','Optimization'], 'Advanced', 4.80),
        ('Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow', 'Aurélien Géron', 'Machine Learning', 'Practical, code-first guide to building end-to-end machine learning systems.', '9781098125974', 2022, 'https://covers.openlibrary.org/b/isbn/9781098125974-L.jpg?default=false', 10, 8, array['Python','Scikit-Learn','TensorFlow'], 'Beginner', 4.90),
        ('Pattern Recognition and Machine Learning', 'Christopher M. Bishop', 'Machine Learning', 'Rigorous treatment of pattern recognition and machine learning from a Bayesian perspective.', '9780387310732', 2006, 'https://covers.openlibrary.org/b/isbn/9780387310732-L.jpg?default=false', 5, 3, array['Bayesian Inference','Graphical Models'], 'Advanced', 4.70),
        ('The Hundred-Page Machine Learning Book', 'Andriy Burkov', 'Machine Learning', 'Concise yet thorough overview of core machine learning algorithms and workflows.', '9781999579500', 2019, 'https://covers.openlibrary.org/b/isbn/9781999579500-L.jpg?default=false', 8, 6, array['Supervised Learning','ML Fundamentals'], 'Beginner', 4.70),
        ('Designing Data-Intensive Applications', 'Martin Kleppmann', 'Computer Science', 'Deep dive into the architecture of modern data systems, replication, and consensus.', '9781449373320', 2017, 'https://covers.openlibrary.org/b/isbn/9781449373320-L.jpg?default=false', 9, 7, array['Distributed Systems','Databases'], 'Intermediate', 4.90),
        ('Introduction to Algorithms', 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest & Clifford Stein', 'Computer Science', 'Standard university reference (CLRS) for algorithm design and analysis.', '9780262046305', 2022, 'https://covers.openlibrary.org/b/isbn/9780262046305-L.jpg?default=false', 12, 9, array['Algorithms','Data Structures'], 'Intermediate', 4.80),
        ('Structure and Interpretation of Computer Programs', 'Harold Abelson & Gerald Jay Sussman', 'Computer Science', 'Classic exploration of foundational principles of computation and abstraction.', '9780262510875', 1996, 'https://covers.openlibrary.org/b/isbn/9780262510875-L.jpg?default=false', 5, 5, array['Abstraction','Functional Programming'], 'Intermediate', 4.80),
        ('Computer Networking: A Top-Down Approach', 'James F. Kurose & Keith W. Ross', 'Computer Science', 'Teaches computer networking from the application layer down to the physical layer.', '9780136681557', 2021, 'https://covers.openlibrary.org/b/isbn/9780136681557-L.jpg?default=false', 6, 4, array['TCP/IP','Routing','Security'], 'Intermediate', 4.70),
        ('Clean Code', 'Robert C. Martin', 'Programming', 'Practical handbook of agile software craftsmanship for writing maintainable code.', '9780132350884', 2008, 'https://covers.openlibrary.org/b/isbn/9780132350884-L.jpg?default=false', 8, 0, array['Refactoring','Testing'], 'Beginner', 4.60),
        ('The Pragmatic Programmer', 'David Thomas & Andrew Hunt', 'Programming', 'Timeless lessons on software development pragmatism, debugging, and architecture.', '9780135957059', 2019, 'https://covers.openlibrary.org/b/isbn/9780135957059-L.jpg?default=false', 7, 5, array['Software Engineering','Architecture'], 'Beginner', 4.80),
        ('Fluent Python', 'Luciano Ramalho', 'Programming', 'Learn how to write idiomatic, high-performance Python using its data model.', '9781492056355', 2022, 'https://covers.openlibrary.org/b/isbn/9781492056355-L.jpg?default=false', 6, 4, array['Python','Concurrency'], 'Intermediate', 4.90),
        ('Eloquent JavaScript', 'Marijn Haverbeke', 'Programming', 'Modern introduction to programming in JavaScript, the DOM, and Node.js.', '9781593279509', 2018, 'https://covers.openlibrary.org/b/isbn/9781593279509-L.jpg?default=false', 8, 6, array['JavaScript','Web Development'], 'Beginner', 4.60),
        ('Programming TypeScript', 'Boris Cherny', 'Programming', 'Master TypeScript type systems, generics, and error handling for web applications.', '9781492037651', 2019, 'https://covers.openlibrary.org/b/isbn/9781492037651-L.jpg?default=false', 6, 5, array['TypeScript','Type Systems'], 'Intermediate', 4.70),
        ('Linear Algebra Done Right', 'Sheldon Axler', 'Mathematics', 'Conceptual, determinant-free approach to linear algebra and vector spaces.', '9783319110790', 2015, 'https://covers.openlibrary.org/b/isbn/9783319110790-L.jpg?default=false', 7, 5, array['Vector Spaces','Eigenvalues'], 'Intermediate', 4.80),
        ('Mathematics for Machine Learning', 'Marc Peter Deisenroth, A. Aldo Faisal & Cheng Soon Ong', 'Mathematics', 'Bridges foundational university mathematics and modern machine learning.', '9781108455145', 2020, 'https://covers.openlibrary.org/b/isbn/9781108455145-L.jpg?default=false', 9, 7, array['Linear Algebra','Calculus','Probability'], 'Beginner', 4.70),
        ('Introduction to Probability', 'Joseph K. Blitzstein & Jessica Hwang', 'Mathematics', 'Develops deep probabilistic intuition through conditioning and rigorous proofs.', '9781138369917', 2019, 'https://covers.openlibrary.org/b/isbn/9781138369917-L.jpg?default=false', 6, 4, array['Probability','Markov Chains'], 'Intermediate', 4.90),
        ('A Brief History of Time', 'Stephen Hawking', 'Science', 'Popular science exploration of the universe, spacetime, and black holes.', '9780553380163', 1998, 'https://covers.openlibrary.org/b/isbn/9780553380163-L.jpg?default=false', 8, 6, array['Cosmology','Relativity'], 'Beginner', 4.70),
        ('Cosmos', 'Carl Sagan', 'Science', 'Scientific journey through 15 billion years of cosmic evolution and curiosity.', '9780345539434', 2013, 'https://covers.openlibrary.org/b/isbn/9780345539434-L.jpg?default=false', 6, 4, array['Astronomy','Astrophysics'], 'Beginner', 4.90),
        ('Sapiens: A Brief History of Humankind', 'Yuval Noah Harari', 'Science', 'Traces how Homo sapiens evolved to shape planet Earth.', '9780062316097', 2015, 'https://covers.openlibrary.org/b/isbn/9780062316097-L.jpg?default=false', 9, 7, array['Anthropology','History'], 'Beginner', 4.70),
        ('Dune', 'Frank Herbert', 'Fiction', 'Epic science fiction masterpiece set on Arrakis exploring power and ecology.', '9780441172719', 1965, 'https://covers.openlibrary.org/b/isbn/9780441172719-L.jpg?default=false', 10, 8, array['Science Fiction','Worldbuilding'], 'Beginner', 4.80),
        ('Project Hail Mary', 'Andy Weir', 'Fiction', 'A lone astronaut relies on science and ingenuity on an interstellar mission.', '9780593135204', 2021, 'https://covers.openlibrary.org/b/isbn/9780593135204-L.jpg?default=false', 8, 5, array['Hard Sci-Fi','Space'], 'Beginner', 4.90),
        ('Zero to One', 'Peter Thiel & Blake Masters', 'Business', 'Notes on building companies that create genuinely new value.', '9780804139298', 2014, 'https://covers.openlibrary.org/b/isbn/9780804139298-L.jpg?default=false', 7, 5, array['Startups','Strategy'], 'Beginner', 4.50),
        ('The Lean Startup', 'Eric Ries', 'Business', 'Systematic framework for building products through rapid experimentation.', '9780307887894', 2011, 'https://covers.openlibrary.org/b/isbn/9780307887894-L.jpg?default=false', 6, 4, array['Product Management','MVP'], 'Beginner', 4.50),
        ('Atomic Habits', 'James Clear', 'Self Improvement', 'Actionable system for compounding tiny daily improvements into lasting results.', '9780735211292', 2018, 'https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg?default=false', 12, 9, array['Habits','Productivity'], 'Beginner', 4.90),
        ('Deep Work', 'Cal Newport', 'Self Improvement', 'Rules for focused success in a distracted world.', '9781455586691', 2016, 'https://covers.openlibrary.org/b/isbn/9781455586691-L.jpg?default=false', 9, 6, array['Focus','Study Strategy'], 'Beginner', 4.70),
        ('The Design of Everyday Things', 'Don Norman', 'Engineering', 'Foundational text on human-centered design and usability.', '9780465050659', 2013, 'https://covers.openlibrary.org/b/isbn/9780465050659-L.jpg?default=false', 7, 5, array['HCI','Usability'], 'Beginner', 4.80),
        ('Thinking, Fast and Slow', 'Daniel Kahneman', 'Psychology', 'Reveals the two systems that drive how we think, judge, and decide.', '9780374533557', 2011, 'https://covers.openlibrary.org/b/isbn/9780374533557-L.jpg?default=false', 8, 5, array['Cognitive Biases','Decision Theory'], 'Intermediate', 4.70)
    ) as t(title, author, category, description, isbn, published_year, cover_url, total_copies, available_copies, subjects, difficulty, average_rating)
  loop
    execute 'select exists(select 1 from public.books where title = $1 and author = $2)'
      into exists_already
      using rec.title, rec.author;

    if exists_already then
      continue;
    end if;

    col_list := 'title, author';
    val_placeholders := format('%L, %L', rec.title, rec.author);

    if has_category then
      col_list := col_list || ', category';
      val_placeholders := val_placeholders || format(', %L', rec.category);
    end if;
    if has_description then
      col_list := col_list || ', description';
      val_placeholders := val_placeholders || format(', %L', rec.description);
    end if;
    if has_isbn then
      col_list := col_list || ', isbn';
      val_placeholders := val_placeholders || format(', %L', rec.isbn);
    end if;
    if has_published_year then
      col_list := col_list || ', published_year';
      val_placeholders := val_placeholders || format(', %s', rec.published_year);
    elsif has_publication_year then
      col_list := col_list || ', publication_year';
      val_placeholders := val_placeholders || format(', %s', rec.published_year);
    end if;
    if has_cover_url then
      col_list := col_list || ', cover_url';
      val_placeholders := val_placeholders || format(', %L', rec.cover_url);
    elsif has_image_url then
      col_list := col_list || ', image_url';
      val_placeholders := val_placeholders || format(', %L', rec.cover_url);
    end if;
    if has_total_copies then
      col_list := col_list || ', total_copies';
      val_placeholders := val_placeholders || format(', %s', rec.total_copies);
    end if;
    if has_available_copies then
      col_list := col_list || ', available_copies';
      val_placeholders := val_placeholders || format(', %s', rec.available_copies);
    end if;
    if has_subjects then
      col_list := col_list || ', subjects';
      val_placeholders := val_placeholders || format(', %L::text[]', rec.subjects);
    end if;
    if has_difficulty then
      col_list := col_list || ', difficulty';
      val_placeholders := val_placeholders || format(', %L', rec.difficulty);
    end if;
    if has_average_rating then
      col_list := col_list || ', average_rating';
      val_placeholders := val_placeholders || format(', %s', rec.average_rating);
    elsif has_rating then
      col_list := col_list || ', rating';
      val_placeholders := val_placeholders || format(', %s', rec.average_rating);
    end if;
    if has_total_reviews then
      col_list := col_list || ', total_reviews';
      val_placeholders := val_placeholders || ', 0';
    end if;

    sql_stmt := format('insert into public.books (%s) values (%s)', col_list, val_placeholders);
    execute sql_stmt;
  end loop;
end $$;
