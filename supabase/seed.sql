-- Seed: CBSE Class 10 Mathematics (NCERT, 2026–27) chapters + placeholder sessions.
-- Idempotent: safe to re-run. Apply with `pnpm db:seed` (hosted) or the SQL editor.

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

-- ---------------------------------------------------------------------------
-- Sample questions: Ch. 4 Quadratic Equations → "Solving by Factorization & Formula"
-- 2 per tier. Fixed UUIDs keep re-seeding idempotent.
-- Conventions (see lib/types/domain.ts):
--   prompt_latex   plain text with inline math in $...$
--   options_json   [{key, text_latex}] for MCQ, null for short answer
--   correct_answer option key for MCQ, canonical value(s) otherwise
--   storyboard     SolutionStoryboardSchema (JSON strings, so LaTeX backslashes are doubled)
-- Strings use dollar quoting ($q$ / $j$) so $-math and apostrophes need no escaping.
-- ---------------------------------------------------------------------------
with q (id, tier, concept_tag, prompt_latex, options_json, correct_answer, solution_storyboard_json) as (values

  -- Tier 1 · Foundation ------------------------------------------------------
  ('5eed0004-0001-4000-8000-000000000001'::uuid, 1::smallint, 'factorisation_splitting_middle_term',
   $q$Solve by factorisation: $x^2 - 5x + 6 = 0$.$q$,
   $j$[{"key":"A","text_latex":"2,\\ 3"},{"key":"B","text_latex":"-2,\\ -3"},
       {"key":"C","text_latex":"1,\\ 6"},{"key":"D","text_latex":"-1,\\ -6"}]$j$::jsonb,
   'A',
   $j${"version":1,"method":"Splitting the middle term",
     "steps":[
       {"latex":"x^2 - 5x + 6 = 0","narration":"We need two numbers whose product is plus six and whose sum is minus five. Those numbers are minus two and minus three.","duration_s":6},
       {"latex":"x^2 - 2x - 3x + 6 = 0","narration":"So we split the middle term, minus five x, as minus two x minus three x.","highlight":"- 2x - 3x","duration_s":5},
       {"latex":"x(x - 2) - 3(x - 2) = 0","narration":"Take x common from the first pair, and minus three common from the second pair.","duration_s":5},
       {"latex":"(x - 2)(x - 3) = 0","narration":"Now x minus two is common to both, so we get x minus two, into x minus three, equals zero.","duration_s":5},
       {"latex":"x = 2 \\quad \\text{or} \\quad x = 3","narration":"Setting each factor equal to zero, x equals two or x equals three.","duration_s":4}],
     "final_answer_latex":"x = 2,\\ 3",
     "common_mistakes":[
       {"mistake_tag":"sign_error_in_factors","description":"Picks +2 and +3 (sum +5 instead of -5), giving roots -2 and -3."},
       {"mistake_tag":"product_sum_confusion","description":"Chooses numbers that add to 6 and multiply to -5, or similar mix-up of product and sum."}]}$j$::jsonb),

  ('5eed0004-0001-4000-8000-000000000002'::uuid, 1::smallint, 'quadratic_formula',
   $q$Using the quadratic formula, find the roots of $2x^2 - 7x + 3 = 0$.$q$,
   $j$[{"key":"A","text_latex":"3,\\ -\\tfrac{1}{2}"},{"key":"B","text_latex":"3,\\ \\tfrac{1}{2}"},
       {"key":"C","text_latex":"-3,\\ -\\tfrac{1}{2}"},{"key":"D","text_latex":"\\tfrac{1}{3},\\ 2"}]$j$::jsonb,
   'B',
   $j${"version":1,"method":"Quadratic formula",
     "steps":[
       {"latex":"a = 2,\\quad b = -7,\\quad c = 3","narration":"Compare with a x squared plus b x plus c. Here a is two, b is minus seven, and c is three.","duration_s":5},
       {"latex":"D = b^2 - 4ac = (-7)^2 - 4(2)(3) = 49 - 24 = 25","narration":"First find the discriminant. Minus seven squared is forty nine. Subtract twenty four, and we get twenty five.","highlight":"25","duration_s":7},
       {"latex":"x = \\frac{-b \\pm \\sqrt{D}}{2a} = \\frac{7 \\pm 5}{4}","narration":"Put the values in the formula. Minus b is plus seven, root of twenty five is five, and two a is four.","duration_s":7},
       {"latex":"x = \\frac{12}{4} = 3 \\quad \\text{or} \\quad x = \\frac{2}{4} = \\frac{1}{2}","narration":"Taking the plus sign gives twelve by four, which is three. Taking the minus sign gives two by four, which is one by two.","duration_s":7}],
     "final_answer_latex":"x = 3,\\ \\tfrac{1}{2}",
     "common_mistakes":[
       {"mistake_tag":"sign_of_b","description":"Uses b = 7 instead of -7, so -b becomes -7 and the roots come out as -3 and -1/2."},
       {"mistake_tag":"denominator_a_not_2a","description":"Divides by a instead of 2a in the quadratic formula."}]}$j$::jsonb),

  -- Tier 2 · Standard --------------------------------------------------------
  ('5eed0004-0001-4000-8000-000000000003'::uuid, 2::smallint, 'factorisation_irrational_coefficients',
   $q$Solve by factorisation: $\sqrt{3}\,x^2 + 10x + 7\sqrt{3} = 0$.$q$,
   $j$[{"key":"A","text_latex":"-\\sqrt{3},\\ -\\tfrac{7}{\\sqrt{3}}"},{"key":"B","text_latex":"\\sqrt{3},\\ \\tfrac{7}{\\sqrt{3}}"},
       {"key":"C","text_latex":"-\\sqrt{3},\\ \\tfrac{7}{\\sqrt{3}}"},{"key":"D","text_latex":"-7,\\ -\\sqrt{3}"}]$j$::jsonb,
   'A',
   $j${"version":1,"method":"Splitting the middle term (irrational coefficients)",
     "steps":[
       {"latex":"\\sqrt{3}\\,x^2 + 10x + 7\\sqrt{3} = 0","narration":"Multiply the first and last coefficients. Root three into seven root three is seven into three, which is twenty one.","duration_s":7},
       {"latex":"21 = 7 \\times 3, \\quad 7 + 3 = 10","narration":"We need two numbers with product twenty one and sum ten. Seven and three work.","duration_s":5},
       {"latex":"\\sqrt{3}\\,x^2 + 7x + 3x + 7\\sqrt{3} = 0","narration":"So we split ten x as seven x plus three x.","highlight":"7x + 3x","duration_s":4},
       {"latex":"x(\\sqrt{3}\\,x + 7) + \\sqrt{3}(\\sqrt{3}\\,x + 7) = 0","narration":"Take x common from the first two terms. From the last two, take root three common, because three x is root three into root three x.","duration_s":8},
       {"latex":"(\\sqrt{3}\\,x + 7)(x + \\sqrt{3}) = 0","narration":"Now root three x plus seven is the common factor.","duration_s":5},
       {"latex":"x = -\\frac{7}{\\sqrt{3}} \\quad \\text{or} \\quad x = -\\sqrt{3}","narration":"Setting each factor to zero, x equals minus seven by root three, or x equals minus root three.","duration_s":6}],
     "final_answer_latex":"x = -\\sqrt{3},\\ -\\tfrac{7}{\\sqrt{3}}",
     "common_mistakes":[
       {"mistake_tag":"wrong_product_ac","description":"Uses 7 or 7√3 as the product instead of √3 × 7√3 = 21."},
       {"mistake_tag":"common_factor_error","description":"Takes 3 common instead of √3 from 3x + 7√3, so the brackets do not match."}]}$j$::jsonb),

  ('5eed0004-0001-4000-8000-000000000004'::uuid, 2::smallint, 'reducible_to_quadratic',
   $q$Find the roots of $x - \dfrac{1}{x} = 3$, where $x \neq 0$.$q$,
   $j$[{"key":"A","text_latex":"\\frac{3 \\pm \\sqrt{13}}{2}"},{"key":"B","text_latex":"\\frac{-3 \\pm \\sqrt{13}}{2}"},
       {"key":"C","text_latex":"\\frac{3 \\pm \\sqrt{5}}{2}"},{"key":"D","text_latex":"3,\\ -\\tfrac{1}{3}"}]$j$::jsonb,
   'A',
   $j${"version":1,"method":"Reduce to standard form, then quadratic formula",
     "steps":[
       {"latex":"x - \\frac{1}{x} = 3","narration":"Since x is not zero, we can multiply both sides by x to clear the fraction.","duration_s":5},
       {"latex":"x^2 - 1 = 3x","narration":"This gives x squared minus one equals three x.","duration_s":4},
       {"latex":"x^2 - 3x - 1 = 0","narration":"Bring everything to one side to get the standard form. Here a is one, b is minus three, and c is minus one.","duration_s":6},
       {"latex":"D = (-3)^2 - 4(1)(-1) = 9 + 4 = 13","narration":"The discriminant is nine plus four, which is thirteen. It is not a perfect square, so we use the formula.","highlight":"13","duration_s":7},
       {"latex":"x = \\frac{3 \\pm \\sqrt{13}}{2}","narration":"So x equals three plus or minus root thirteen, all divided by two.","duration_s":5}],
     "final_answer_latex":"x = \\frac{3 \\pm \\sqrt{13}}{2}",
     "common_mistakes":[
       {"mistake_tag":"sign_error_clearing_fraction","description":"Writes x² + 1 = 3x after multiplying by x, which leads to (3 ± √5)/2."},
       {"mistake_tag":"c_sign_in_discriminant","description":"Uses c = +1 in the discriminant, getting 9 − 4 = 5."}]}$j$::jsonb),

  -- Tier 3 · Mastery ---------------------------------------------------------
  ('5eed0004-0001-4000-8000-000000000005'::uuid, 3::smallint, 'word_problem_numbers',
   $q$The product of two consecutive positive integers is $306$. Find the two integers.$q$,
   null,
   '17, 18',
   $j${"version":1,"method":"Form a quadratic, factorise, reject the invalid root",
     "steps":[
       {"latex":"x(x + 1) = 306","narration":"Let the smaller integer be x. Then the next integer is x plus one, and their product is three hundred and six.","duration_s":6},
       {"latex":"x^2 + x - 306 = 0","narration":"Expanding, we get x squared plus x minus three hundred and six equals zero.","duration_s":5},
       {"latex":"x^2 + 18x - 17x - 306 = 0","narration":"We need two numbers with product minus three hundred and six and sum one. Eighteen and minus seventeen work.","highlight":"18x - 17x","duration_s":7},
       {"latex":"(x + 18)(x - 17) = 0","narration":"Factorising gives x plus eighteen, into x minus seventeen, equals zero.","duration_s":5},
       {"latex":"x = 17 \\quad (x = -18 \\text{ is rejected})","narration":"So x is seventeen or minus eighteen. The integers must be positive, so we reject minus eighteen.","duration_s":6},
       {"latex":"17 \\times 18 = 306 \\checkmark","narration":"The integers are seventeen and eighteen. Quick check: seventeen into eighteen is three hundred and six.","duration_s":5}],
     "final_answer_latex":"17,\\ 18",
     "common_mistakes":[
       {"mistake_tag":"not_rejecting_negative_root","description":"Also reports -18 and -17, ignoring the word positive."},
       {"mistake_tag":"consecutive_setup_error","description":"Uses x and x + 2 (consecutive odd or even) instead of x and x + 1."}]}$j$::jsonb),

  ('5eed0004-0001-4000-8000-000000000006'::uuid, 3::smallint, 'word_problem_speed_time',
   $q$Case study: A train travels $360$ km at a uniform speed. If the speed had been $5$ km/h more, it would have taken $1$ hour less for the same journey. Find the original speed of the train (in km/h).$q$,
   null,
   '40',
   $j${"version":1,"method":"Time = distance / speed, then factorise",
     "steps":[
       {"latex":"\\frac{360}{x} - \\frac{360}{x + 5} = 1","narration":"Let the original speed be x kilometres per hour. Time is distance by speed. The time at the slower speed, minus the time at the faster speed, is one hour.","duration_s":9},
       {"latex":"360(x + 5) - 360x = x(x + 5)","narration":"Multiply both sides by x into x plus five, to clear the fractions.","duration_s":5},
       {"latex":"x^2 + 5x - 1800 = 0","narration":"On the left, three sixty x cancels, leaving eighteen hundred. Rearranging, x squared plus five x minus eighteen hundred equals zero.","duration_s":7},
       {"latex":"(x + 45)(x - 40) = 0","narration":"Two numbers with product minus eighteen hundred and sum five are forty five and minus forty.","duration_s":6},
       {"latex":"x = 40 \\quad (x = -45 \\text{ is rejected})","narration":"Speed cannot be negative, so we reject minus forty five. The speed of the train is forty kilometres per hour.","duration_s":6},
       {"latex":"\\frac{360}{40} - \\frac{360}{45} = 9 - 8 = 1 \\checkmark","narration":"Check: at forty it takes nine hours, at forty five it takes eight hours. The difference is exactly one hour.","duration_s":6}],
     "final_answer_latex":"40 \\text{ km/h}",
     "common_mistakes":[
       {"mistake_tag":"time_difference_reversed","description":"Writes 360/(x + 5) − 360/x = 1, which has no positive solution."},
       {"mistake_tag":"not_rejecting_negative_root","description":"Reports -45 as a possible speed."}]}$j$::jsonb)
)
insert into public.questions
  (id, session_id, tier, concept_tag, prompt_latex, options_json, correct_answer, solution_storyboard_json, is_verified)
select q.id, ss.id, q.tier, q.concept_tag, q.prompt_latex, q.options_json, q.correct_answer, q.solution_storyboard_json, true
from q
join public.chapters c  on c.subject = 'Mathematics' and c.order_index = 4
join public.sessions ss on ss.chapter_id = c.id and ss.order_index = 1
on conflict (id) do update set
  session_id               = excluded.session_id,
  tier                     = excluded.tier,
  concept_tag              = excluded.concept_tag,
  prompt_latex             = excluded.prompt_latex,
  options_json             = excluded.options_json,
  correct_answer           = excluded.correct_answer,
  solution_storyboard_json = excluded.solution_storyboard_json,
  is_verified              = excluded.is_verified;

commit;
