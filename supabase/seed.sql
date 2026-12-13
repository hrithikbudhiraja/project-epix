-- Seed: CBSE Class 10 Mathematics (NCERT, 2026–27) chapters + placeholder sessions.
-- Idempotent: safe to re-run. Apply with `pnpm db:seed` (runs this, then seed_questions.sql).

begin;

insert into public.chapters (subject, title, order_index) values
  ('Mathematics', 'Real Numbers',                               1),
  ('Mathematics', 'Polynomials',                                2),
  ('Mathematics', 'Pair of Linear Equations in Two Variables',  3),
  ('Mathematics', 'Quadratic Equations',                        4),
  ('Mathematics', 'Arithmetic Progressions',                    5),
  ('Mathematics', 'Triangles',                                  6),
  ('Mathematics', 'Coordinate Geometry',                        7),
  ('Mathematics', 'Introduction to Trigonometry',               8),
  ('Mathematics', 'Some Applications of Trigonometry',          9),
  ('Mathematics', 'Circles',                                   10),
  ('Mathematics', 'Areas Related to Circles',                  11),
  ('Mathematics', 'Surface Areas and Volumes',                 12),
  ('Mathematics', 'Statistics',                                13),
  ('Mathematics', 'Probability',                               14)
on conflict (subject, order_index) do update set title = excluded.title;

-- Chapter 4 used to have 3 placeholder sessions; it now has 2. Drop the stale
-- third one (only while it is still the untouched placeholder) so a database
-- seeded from the older file converges to the same state.
delete from public.sessions ss
using public.chapters c
where ss.chapter_id = c.id
  and c.subject = 'Mathematics' and c.order_index = 4
  and ss.order_index = 3 and ss.title = 'Nature of Roots & Applications';

-- (chapter order_index, session order_index, title, summary)
with s (chapter_order, session_order, title, summary_md) as (values
  (1, 1, 'Fundamental Theorem of Arithmetic', 'Prime factorisation and its uniqueness; finding HCF and LCM via prime factors.'),
  (1, 2, 'Irrational Numbers & Proofs',       'Proving irrationality of $\sqrt{2}$, $\sqrt{3}$, $\sqrt{5}$ and related expressions by contradiction.'),

  (2, 1, 'Zeroes of a Polynomial',             'Geometrical meaning of zeroes of linear, quadratic and cubic polynomials.'),
  (2, 2, 'Zeroes & Coefficients',              'Relationship between zeroes and coefficients of a quadratic polynomial.'),

  (3, 1, 'Graphical Method',                   'Representing a pair of linear equations graphically; consistency and number of solutions.'),
  (3, 2, 'Substitution Method',                'Solving a pair of linear equations by substitution.'),
  (3, 3, 'Elimination Method & Word Problems', 'Solving by elimination and modelling real-life situations as linear equations.'),

  (4, 1, 'Solving by Factorization & Formula', 'Writing equations in the form $ax^2 + bx + c = 0$, solving by splitting the middle term, and using $x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$ when factorisation is hard.'),
  (4, 2, 'Nature of Roots & Applications',     'Using the discriminant $D = b^2 - 4ac$ and solving word problems.'),

  (5, 1, 'nth Term of an AP',                  'Identifying APs and finding $a_n = a + (n-1)d$.'),
  (5, 2, 'Sum of First n Terms',               'Using $S_n = \frac{n}{2}[2a + (n-1)d]$ and its applications.'),

  (6, 1, 'Similar Figures & BPT',              'Similarity of figures and the Basic Proportionality Theorem with its converse.'),
  (6, 2, 'Criteria for Similarity',            'AAA, SSS and SAS similarity criteria and their applications.'),

  (7, 1, 'Distance Formula',                   'Distance between two points in the Cartesian plane.'),
  (7, 2, 'Section Formula',                    'Coordinates of a point dividing a segment internally in a given ratio; midpoint.'),

  (8, 1, 'Trigonometric Ratios',               'Defining sin, cos, tan and their reciprocals for acute angles.'),
  (8, 2, 'Ratios of Specific Angles',          'Values at $0^\circ, 30^\circ, 45^\circ, 60^\circ, 90^\circ$.'),
  (8, 3, 'Trigonometric Identities',           'Proving and applying $\sin^2\theta + \cos^2\theta = 1$ and related identities.'),

  (9, 1, 'Heights and Distances',              'Angles of elevation and depression; solving height-and-distance problems.'),

  (10, 1, 'Tangent to a Circle',               'Tangent at a point is perpendicular to the radius.'),
  (10, 2, 'Tangents from an External Point',   'Lengths of tangents drawn from an external point are equal.'),

  (11, 1, 'Sectors and Segments',              'Areas of sectors and segments of a circle.'),
  (11, 2, 'Combinations of Plane Figures',     'Areas of regions combining circles with other plane figures.'),

  (12, 1, 'Surface Area of Combined Solids',   'Surface areas of combinations of cubes, cuboids, spheres, hemispheres, cylinders and cones.'),
  (12, 2, 'Volume of Combined Solids',         'Volumes of combinations of standard solids.'),

  (13, 1, 'Mean of Grouped Data',              'Direct, assumed-mean and step-deviation methods.'),
  (13, 2, 'Mode and Median of Grouped Data',   'Computing mode and median for grouped frequency distributions.'),

  (14, 1, 'Classical Probability',             'Theoretical probability of events; complementary events.'),
  (14, 2, 'Probability Problems',              'Problems with coins, dice, cards and everyday situations.')
)
insert into public.sessions (chapter_id, title, order_index, duration_mins, summary_md)
select c.id, s.title, s.session_order, 30, s.summary_md
from s
join public.chapters c on c.subject = 'Mathematics' and c.order_index = s.chapter_order
on conflict (chapter_id, order_index) do update
  set title = excluded.title, summary_md = excluded.summary_md;


-- Practice questions live in supabase/seed_questions.sql (run after this file).

commit;
