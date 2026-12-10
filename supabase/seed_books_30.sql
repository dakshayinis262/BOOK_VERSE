-- BookVerse: Schema-Adaptive, Idempotent Book Catalog Seed & Metadata Restoration Script
-- Run in Supabase SQL Editor.
-- Matches your live public.books columns:
--   title, author, description, subject, category, reading_level, language,
--   cover_image, availability, publication_year
-- Also supports schema.sql columns (cover_url, subjects, difficulty, published_year, total_copies, available_copies, isbn).
-- Updates existing seeded books that have NULL cover_image/subject/reading_level, and inserts missing books without duplicates.
-- Does NOT insert fake borrowings, reviews, or user activity.
-- Does NOT disable RLS.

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

do $$
declare
  has_category boolean;
  has_description boolean;
  has_isbn boolean;
  has_published_year boolean;
  has_publication_year boolean;
  has_cover_url boolean;
  has_cover_image boolean;
  has_total_copies boolean;
  has_available_copies boolean;
  has_availability boolean;
  has_subjects boolean;
  has_subject boolean;
  has_difficulty boolean;
  has_reading_level boolean;
  has_language boolean;
  has_average_rating boolean;
  has_total_reviews boolean;

  col_list text;
  val_placeholders text;
  update_sets text;
  rec record;
  exists_already boolean;
begin
  select
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='category'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='description'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='isbn'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='published_year'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='publication_year'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='cover_url'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='cover_image'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='total_copies'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='available_copies'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='availability'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='subjects'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='subject'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='difficulty'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='reading_level'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='language'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='average_rating'),
    exists(select 1 from information_schema.columns where table_schema='public' and table_name='books' and column_name='total_reviews')
  into
    has_category, has_description, has_isbn,
    has_published_year, has_publication_year,
    has_cover_url, has_cover_image,
    has_total_copies, has_available_copies, has_availability,
    has_subjects, has_subject,
    has_difficulty, has_reading_level, has_language,
    has_average_rating, has_total_reviews;

  for rec in
    select * from (
      values
        ('Artificial Intelligence: A Modern Approach', 'Stuart Russell & Peter Norvig', 'Artificial Intelligence', 'The definitive, comprehensive textbook on the theory and practice of artificial intelligence, covering intelligent agents, search, logic, planning, and modern machine learning.', '9780134610993', 2020, 'https://covers.openlibrary.org/b/isbn/9780134610993-L.jpg?default=false', 8, 5, 'Search, Knowledge Representation, Probabilistic Reasoning, NLP', array['Search','Knowledge Representation','Probabilistic Reasoning','NLP'], 'Intermediate'),
        ('Reinforcement Learning: An Introduction', 'Richard S. Sutton & Andrew G. Barto', 'Artificial Intelligence', 'The classic textbook on reinforcement learning, covering tabular methods, function approximation, and temporal-difference learning.', '9780262039246', 2018, 'https://covers.openlibrary.org/b/isbn/9780262039246-L.jpg?default=false', 5, 3, 'Markov Decision Processes, Q-Learning, Policy Gradients', array['Markov Decision Processes','Q-Learning','Policy Gradients'], 'Advanced'),
        ('Human Compatible', 'Stuart Russell', 'Artificial Intelligence', 'Stuart Russell proposes a new foundation for AI in which machines are provably beneficial and deferential to human preferences.', '9780525558613', 2019, 'https://covers.openlibrary.org/b/isbn/9780525558613-L.jpg?default=false', 4, 2, 'AI Safety, Value Alignment, Control Problem', array['AI Safety','Value Alignment','Control Problem'], 'Intermediate'),
        ('Deep Learning', 'Ian Goodfellow, Yoshua Bengio & Aaron Courville', 'Machine Learning', 'An authoritative mathematical and conceptual introduction to deep learning, written by pioneers of the field for graduate students and practitioners.', '9780262035613', 2016, 'https://covers.openlibrary.org/b/isbn/9780262035613-L.jpg?default=false', 6, 3, 'Neural Networks, Optimization, Deep Generative Models', array['Neural Networks','Optimization','Deep Generative Models'], 'Advanced'),
        ('Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow', 'Aurélien Géron', 'Machine Learning', 'A practical, code-first guide to building end-to-end machine learning and deep learning systems using modern Python libraries.', '9781098125974', 2022, 'https://covers.openlibrary.org/b/isbn/9781098125974-L.jpg?default=false', 10, 6, 'Python, Scikit-Learn, TensorFlow, Applied ML', array['Python','Scikit-Learn','TensorFlow','Applied ML'], 'Beginner'),
        ('Pattern Recognition and Machine Learning', 'Christopher M. Bishop', 'Machine Learning', 'A rigorous treatment of pattern recognition and machine learning from a Bayesian perspective, rich with mathematical derivations.', '9780387310732', 2006, 'https://covers.openlibrary.org/b/isbn/9780387310732-L.jpg?default=false', 5, 2, 'Bayesian Inference, Graphical Models, Statistical Learning', array['Bayesian Inference','Graphical Models','Statistical Learning'], 'Advanced'),
        ('The Hundred-Page Machine Learning Book', 'Andriy Burkov', 'Machine Learning', 'A remarkably concise yet thorough overview of core machine learning algorithms, intuition, and practical workflows.', '9781999579500', 2019, 'https://covers.openlibrary.org/b/isbn/9781999579500-L.jpg?default=false', 8, 6, 'Supervised Learning, Unsupervised Learning, ML Fundamentals', array['Supervised Learning','Unsupervised Learning','ML Fundamentals'], 'Beginner'),
        ('Designing Data-Intensive Applications', 'Martin Kleppmann', 'Computer Science', 'A deep dive into the architecture of modern data systems, covering replication, partitioning, consensus, and batch vs. stream processing.', '9781449373320', 2017, 'https://covers.openlibrary.org/b/isbn/9781449373320-L.jpg?default=false', 9, 4, 'Distributed Systems, Databases, Stream Processing, Reliability', array['Distributed Systems','Databases','Stream Processing','Reliability'], 'Intermediate'),
        ('Introduction to Algorithms', 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest & Clifford Stein', 'Computer Science', 'The standard university reference (CLRS) for algorithm design and analysis, balancing mathematical rigor with clear pseudocode.', '9780262046305', 2022, 'https://covers.openlibrary.org/b/isbn/9780262046305-L.jpg?default=false', 12, 7, 'Algorithms, Data Structures, Graph Theory, Dynamic Programming', array['Algorithms','Data Structures','Graph Theory','Dynamic Programming'], 'Intermediate'),
        ('Structure and Interpretation of Computer Programs', 'Harold Abelson & Gerald Jay Sussman', 'Computer Science', 'MIT classic exploring foundational principles of computation, abstraction, recursion, and metalinguistic design.', '9780262510875', 1996, 'https://covers.openlibrary.org/b/isbn/9780262510875-L.jpg?default=false', 5, 5, 'Abstraction, Functional Programming, Interpreters', array['Abstraction','Functional Programming','Interpreters'], 'Intermediate'),
        ('Computer Networking: A Top-Down Approach', 'James F. Kurose & Keith W. Ross', 'Computer Science', 'Teaches computer networking from the application layer down to the physical layer using real-world Internet protocols.', '9780136681557', 2021, 'https://covers.openlibrary.org/b/isbn/9780136681557-L.jpg?default=false', 6, 3, 'TCP/IP, HTTP, Routing, Network Security', array['TCP/IP','HTTP','Routing','Network Security'], 'Intermediate'),
        ('Clean Code', 'Robert C. Martin', 'Programming', 'A practical handbook of agile software craftsmanship detailing principles, patterns, and heuristics for writing readable, maintainable code.', '9780132350884', 2008, 'https://covers.openlibrary.org/b/isbn/9780132350884-L.jpg?default=false', 8, 0, 'Software Craftsmanship, Refactoring, Naming, Testing', array['Software Craftsmanship','Refactoring','Naming','Testing'], 'Beginner'),
        ('The Pragmatic Programmer', 'David Thomas & Andrew Hunt', 'Programming', 'Timeless lessons on software development pragmatism, debugging, orthogonality, and continuous learning for modern engineers.', '9780135957059', 2019, 'https://covers.openlibrary.org/b/isbn/9780135957059-L.jpg?default=false', 7, 4, 'Software Engineering, Career Craft, Architecture', array['Software Engineering','Career Craft','Architecture'], 'Beginner'),
        ('Fluent Python', 'Luciano Ramalho', 'Programming', 'Learn how to write idiomatic, high-performance Python by leveraging its data model, iterators, decorators, and async capabilities.', '9781492056355', 2022, 'https://covers.openlibrary.org/b/isbn/9781492056355-L.jpg?default=false', 6, 4, 'Python, Data Model, Concurrency, Metaprogramming', array['Python','Data Model','Concurrency','Metaprogramming'], 'Intermediate'),
        ('Eloquent JavaScript', 'Marijn Haverbeke', 'Programming', 'A modern, thorough introduction to programming in JavaScript, covering language fundamentals, the DOM, and Node.js.', '9781593279509', 2018, 'https://covers.openlibrary.org/b/isbn/9781593279509-L.jpg?default=false', 8, 6, 'JavaScript, Web Development, Functional Programming', array['JavaScript','Web Development','Functional Programming'], 'Beginner'),
        ('Programming TypeScript', 'Boris Cherny', 'Programming', 'Master TypeScript type systems, generics, type inference, and error handling for large-scale web applications.', '9781492037651', 2019, 'https://covers.openlibrary.org/b/isbn/9781492037651-L.jpg?default=false', 6, 5, 'TypeScript, Type Systems, Frontend Architecture', array['TypeScript','Type Systems','Frontend Architecture'], 'Intermediate'),
        ('Linear Algebra Done Right', 'Sheldon Axler', 'Mathematics', 'A conceptual, determinant-free approach to linear algebra designed to build deep intuition for abstract vector spaces and operators.', '9783319110790', 2015, 'https://covers.openlibrary.org/b/isbn/9783319110790-L.jpg?default=false', 7, 5, 'Vector Spaces, Eigenvalues, Inner Product Spaces', array['Vector Spaces','Eigenvalues','Inner Product Spaces'], 'Intermediate'),
        ('Mathematics for Machine Learning', 'Marc Peter Deisenroth, A. Aldo Faisal & Cheng Soon Ong', 'Mathematics', 'Bridges the gap between foundational university mathematics and modern machine learning algorithms.', '9781108455145', 2020, 'https://covers.openlibrary.org/b/isbn/9781108455145-L.jpg?default=false', 9, 6, 'Linear Algebra, Multivariate Calculus, Probability', array['Linear Algebra','Multivariate Calculus','Probability'], 'Beginner'),
        ('Introduction to Probability', 'Joseph K. Blitzstein & Jessica Hwang', 'Mathematics', 'Harvard Stat 110 textbook developing deep probabilistic intuition through stories, conditioning, and rigorous proofs.', '9781138369917', 2019, 'https://covers.openlibrary.org/b/isbn/9781138369917-L.jpg?default=false', 6, 4, 'Probability, Random Variables, Markov Chains', array['Probability','Random Variables','Markov Chains'], 'Intermediate'),
        ('A Brief History of Time', 'Stephen Hawking', 'Science', 'A landmark popular science exploration of the universe, spacetime, black holes, and the quest for a unified theory of physics.', '9780553380163', 1998, 'https://covers.openlibrary.org/b/isbn/9780553380163-L.jpg?default=false', 8, 6, 'Cosmology, Black Holes, Quantum Mechanics, Relativity', array['Cosmology','Black Holes','Quantum Mechanics','Relativity'], 'Beginner'),
        ('Cosmos', 'Carl Sagan', 'Science', 'A poetic and scientific journey through 15 billion years of cosmic evolution and human curiosity.', '9780345539434', 2013, 'https://covers.openlibrary.org/b/isbn/9780345539434-L.jpg?default=false', 6, 4, 'Astronomy, History of Science, Astrophysics', array['Astronomy','History of Science','Astrophysics'], 'Beginner'),
        ('Sapiens: A Brief History of Humankind', 'Yuval Noah Harari', 'Science', 'Traces how Homo sapiens evolved from an insignificant ape to the dominant force shaping planet Earth.', '9780062316097', 2015, 'https://covers.openlibrary.org/b/isbn/9780062316097-L.jpg?default=false', 9, 6, 'Anthropology, History, Cognitive Revolution', array['Anthropology','History','Cognitive Revolution'], 'Beginner'),
        ('Dune', 'Frank Herbert', 'Fiction', 'Set on the desert planet Arrakis, this epic science fiction masterpiece explores power, ecology, religion, and human destiny.', '9780441172719', 1965, 'https://covers.openlibrary.org/b/isbn/9780441172719-L.jpg?default=false', 10, 7, 'Science Fiction, Ecology, Politics, Worldbuilding', array['Science Fiction','Ecology','Politics','Worldbuilding'], 'Beginner'),
        ('Project Hail Mary', 'Andy Weir', 'Fiction', 'A lone astronaut wakes up on a desperate interstellar mission to save Earth, relying on science, ingenuity, and an unexpected ally.', '9780593135204', 2021, 'https://covers.openlibrary.org/b/isbn/9780593135204-L.jpg?default=false', 8, 3, 'Hard Sci-Fi, Space Exploration, Problem Solving', array['Hard Sci-Fi','Space Exploration','Problem Solving'], 'Beginner'),
        ('Zero to One', 'Peter Thiel & Blake Masters', 'Business', 'Notes on how to build companies that create genuinely new value rather than competing in saturated markets.', '9780804139298', 2014, 'https://covers.openlibrary.org/b/isbn/9780804139298-L.jpg?default=false', 7, 5, 'Startups, Innovation, Strategy, Technology', array['Startups','Innovation','Strategy','Technology'], 'Beginner'),
        ('The Lean Startup', 'Eric Ries', 'Business', 'A systematic framework for building products under extreme uncertainty through rapid experimentation and customer feedback.', '9780307887894', 2011, 'https://covers.openlibrary.org/b/isbn/9780307887894-L.jpg?default=false', 6, 4, 'Product Management, Validated Learning, MVP', array['Product Management','Validated Learning','MVP'], 'Beginner'),
        ('Atomic Habits', 'James Clear', 'Self Improvement', 'An actionable system for compounding tiny daily improvements into remarkable long-term academic and personal results.', '9780735211292', 2018, 'https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg?default=false', 12, 7, 'Habit Formation, Productivity, Behavioral Design', array['Habit Formation','Productivity','Behavioral Design'], 'Beginner'),
        ('Deep Work', 'Cal Newport', 'Self Improvement', 'Rules for focused success in a distracted world—essential for students mastering complex technical subjects.', '9781455586691', 2016, 'https://covers.openlibrary.org/b/isbn/9781455586691-L.jpg?default=false', 9, 5, 'Focus, Cognitive Performance, Study Strategy', array['Focus','Cognitive Performance','Study Strategy'], 'Beginner'),
        ('The Design of Everyday Things', 'Don Norman', 'Engineering', 'The foundational text on human-centered design, explaining why some products delight users while others frustrate them.', '9780465050659', 2013, 'https://covers.openlibrary.org/b/isbn/9780465050659-L.jpg?default=false', 7, 5, 'Human-Computer Interaction, Usability, Affordances', array['Human-Computer Interaction','Usability','Affordances'], 'Beginner'),
        ('Thinking, Fast and Slow', 'Daniel Kahneman', 'Psychology', 'Nobel laureate Daniel Kahneman reveals the two systems that drive how we think, judge, and make decisions.', '9780374533557', 2011, 'https://covers.openlibrary.org/b/isbn/9780374533557-L.jpg?default=false', 8, 4, 'Cognitive Biases, Decision Theory, Behavioral Economics', array['Cognitive Biases','Decision Theory','Behavioral Economics'], 'Intermediate')
    ) as t(title, author, category, description, isbn, published_year, cover_url, total_copies, available_copies, subject_text, subjects, difficulty)
  loop
    execute 'select exists(select 1 from public.books where title = $1 and author = $2)'
      into exists_already
      using rec.title, rec.author;

    if exists_already then
      update_sets := '';
      if has_cover_image then
        update_sets := update_sets || format('cover_image = coalesce(cover_image, %L)', rec.cover_url);
      elsif has_cover_url then
        update_sets := update_sets || format('cover_url = coalesce(nullif(cover_url, ''''), %L)', rec.cover_url);
      end if;
      if has_subject then
        if update_sets <> '' then update_sets := update_sets || ', '; end if;
        update_sets := update_sets || format('subject = coalesce(subject, %L)', rec.subject_text);
      end if;
      if has_reading_level then
        if update_sets <> '' then update_sets := update_sets || ', '; end if;
        update_sets := update_sets || format('reading_level = coalesce(reading_level, %L)', rec.difficulty);
      end if;
      if has_availability then
        if update_sets <> '' then update_sets := update_sets || ', '; end if;
        update_sets := update_sets || 'availability = ' || case when rec.available_copies > 0 then 'true' else 'false' end;
      end if;
      if update_sets <> '' then
        execute format('update public.books set %s where title = $1 and author = $2', update_sets)
          using rec.title, rec.author;
      end if;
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
    elsif has_cover_image then
      col_list := col_list || ', cover_image';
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
    if has_availability then
      col_list := col_list || ', availability';
      val_placeholders := val_placeholders || ', ' || case when rec.available_copies > 0 then 'true' else 'false' end;
    end if;
    if has_subjects then
      col_list := col_list || ', subjects';
      val_placeholders := val_placeholders || format(', %L::text[]', rec.subjects);
    elsif has_subject then
      col_list := col_list || ', subject';
      val_placeholders := val_placeholders || format(', %L', rec.subject_text);
    end if;
    if has_difficulty then
      col_list := col_list || ', difficulty';
      val_placeholders := val_placeholders || format(', %L', rec.difficulty);
    elsif has_reading_level then
      col_list := col_list || ', reading_level';
      val_placeholders := val_placeholders || format(', %L', rec.difficulty);
    end if;
    if has_language then
      col_list := col_list || ', language';
      val_placeholders := val_placeholders || ', ''English''';
    end if;
    if has_total_reviews then
      col_list := col_list || ', total_reviews';
      val_placeholders := val_placeholders || ', 0';
    end if;

    execute format('insert into public.books (%s) values (%s)', col_list, val_placeholders);
  end loop;
end $$;
