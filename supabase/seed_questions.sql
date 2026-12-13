-- Seed: practice questions for Ch. 4 Quadratic Equations → Session 1
-- ("Solving by Factorization & Formula"). 12 NCERT questions, 4 per tier.
-- Run AFTER seed.sql (needs the chapter + session). Idempotent: fixed UUIDs + upsert.
--
-- Conventions (validated by lib/types/domain.ts):
--   prompt_latex              plain text with inline math in $...$
--   options_json              4 MCQ options [{ "key": "A".."D", "text_latex": "..." }]
--   correct_answer            the key of the right option
--   solution_storyboard_json  [{ "step_number": 1.., "equation_latex": "...", "spoken_text": "..." }]
-- Strings use dollar quoting ($q$ / $j$) so $-math and apostrophes need no escaping.
-- Inside JSON, LaTeX backslashes are doubled (\\frac) because JSON itself treats \ as an escape.
--
-- Sources: "NCERT" = current (rationalised) NCERT Class 10 Maths, Ch. 4.
-- "NCERT (pre-2023)" = the quadratic-formula exercise in the earlier edition; the
-- formula itself is in the 2026–27 CBSE syllabus.

begin;

-- Retire the 6 earlier sample questions (old storyboard format). Delete them if
-- no student has attempted them; otherwise just hide them from selection.
delete from public.questions q
where q.id in (
    '5eed0004-0001-4000-8000-000000000001', '5eed0004-0001-4000-8000-000000000002',
    '5eed0004-0001-4000-8000-000000000003', '5eed0004-0001-4000-8000-000000000004',
    '5eed0004-0001-4000-8000-000000000005', '5eed0004-0001-4000-8000-000000000006')
  and not exists (select 1 from public.attempt_logs a where a.question_id = q.id);

update public.questions set is_verified = false
where id in (
    '5eed0004-0001-4000-8000-000000000001', '5eed0004-0001-4000-8000-000000000002',
    '5eed0004-0001-4000-8000-000000000003', '5eed0004-0001-4000-8000-000000000004',
    '5eed0004-0001-4000-8000-000000000005', '5eed0004-0001-4000-8000-000000000006');

with q (id, tier, concept_tag, prompt_latex, options_json, correct_answer, solution_storyboard_json) as (values

  -- =========================================================================
  -- Tier 1 · Foundation: direct factorisation / formula
  -- =========================================================================

  -- NCERT Ex 4.2 Q1(i)
  ('5eed0004-0001-4000-8001-000000000001'::uuid, 1::smallint, 'factorisation_splitting_middle_term',
   $q$Find the roots of the quadratic equation $x^2 - 3x - 10 = 0$ by factorisation.$q$,
   $j$[{"key":"A","text_latex":"-5,\\ 2"},{"key":"B","text_latex":"5,\\ 2"},
       {"key":"C","text_latex":"5,\\ -2"},{"key":"D","text_latex":"-5,\\ -2"}]$j$::jsonb,
   'C',
   $j$[
     {"step_number":1,"equation_latex":"x^2 - 3x - 10 = 0","spoken_text":"We need two numbers whose product is minus ten and whose sum is minus three. Those numbers are minus five and plus two."},
     {"step_number":2,"equation_latex":"x^2 - 5x + 2x - 10 = 0","spoken_text":"So we split the middle term, minus three x, as minus five x plus two x."},
     {"step_number":3,"equation_latex":"x(x - 5) + 2(x - 5) = 0","spoken_text":"Take x common from the first pair, and two common from the second pair."},
     {"step_number":4,"equation_latex":"(x - 5)(x + 2) = 0","spoken_text":"Now x minus five is common, so we get x minus five, into x plus two, equals zero."},
     {"step_number":5,"equation_latex":"x = 5 \\quad \\text{or} \\quad x = -2","spoken_text":"Setting each factor equal to zero, the roots are five and minus two."}
   ]$j$::jsonb),

  -- NCERT Ex 4.2 Q1(ii)
  ('5eed0004-0001-4000-8001-000000000002'::uuid, 1::smallint, 'factorisation_splitting_middle_term',
   $q$Find the roots of the quadratic equation $2x^2 + x - 6 = 0$ by factorisation.$q$,
   $j$[{"key":"A","text_latex":"\\tfrac{3}{2},\\ -2"},{"key":"B","text_latex":"-\\tfrac{3}{2},\\ 2"},
       {"key":"C","text_latex":"\\tfrac{2}{3},\\ -2"},{"key":"D","text_latex":"3,\\ -2"}]$j$::jsonb,
   'A',
   $j$[
     {"step_number":1,"equation_latex":"2x^2 + x - 6 = 0","spoken_text":"Multiply the first and last coefficients. Two into minus six is minus twelve. We need two numbers with product minus twelve and sum one. They are four and minus three."},
     {"step_number":2,"equation_latex":"2x^2 + 4x - 3x - 6 = 0","spoken_text":"Split the middle term, x, as four x minus three x."},
     {"step_number":3,"equation_latex":"2x(x + 2) - 3(x + 2) = 0","spoken_text":"Take two x common from the first pair, and minus three common from the second pair."},
     {"step_number":4,"equation_latex":"(2x - 3)(x + 2) = 0","spoken_text":"x plus two is common, so we get two x minus three, into x plus two, equals zero."},
     {"step_number":5,"equation_latex":"x = \\frac{3}{2} \\quad \\text{or} \\quad x = -2","spoken_text":"So x equals three by two, or x equals minus two."}
   ]$j$::jsonb),

  -- NCERT Ex 4.2 Q1(v)
  ('5eed0004-0001-4000-8001-000000000003'::uuid, 1::smallint, 'factorisation_perfect_square',
   $q$Find the roots of the quadratic equation $100x^2 - 20x + 1 = 0$ by factorisation.$q$,
   $j$[{"key":"A","text_latex":"-\\tfrac{1}{10},\\ -\\tfrac{1}{10}"},{"key":"B","text_latex":"\\tfrac{1}{10},\\ -\\tfrac{1}{10}"},
       {"key":"C","text_latex":"\\tfrac{1}{100},\\ \\tfrac{1}{100}"},{"key":"D","text_latex":"\\tfrac{1}{10},\\ \\tfrac{1}{10}"}]$j$::jsonb,
   'D',
   $j$[
     {"step_number":1,"equation_latex":"100x^2 - 20x + 1 = 0","spoken_text":"The product of the first and last coefficients is one hundred. We need two numbers with product one hundred and sum minus twenty. Both are minus ten."},
     {"step_number":2,"equation_latex":"100x^2 - 10x - 10x + 1 = 0","spoken_text":"Split minus twenty x as minus ten x minus ten x."},
     {"step_number":3,"equation_latex":"10x(10x - 1) - 1(10x - 1) = 0","spoken_text":"Take ten x common from the first pair, and minus one common from the second pair."},
     {"step_number":4,"equation_latex":"(10x - 1)(10x - 1) = 0","spoken_text":"Both factors are the same, so this is a perfect square."},
     {"step_number":5,"equation_latex":"x = \\frac{1}{10},\\ \\frac{1}{10}","spoken_text":"So the equation has two equal roots, both equal to one by ten."}
   ]$j$::jsonb),

  -- NCERT (pre-2023) Ex 4.3 Q2(ii)
  ('5eed0004-0001-4000-8001-000000000004'::uuid, 1::smallint, 'quadratic_formula',
   $q$Find the roots of $2x^2 + x - 4 = 0$ using the quadratic formula.$q$,
   $j$[{"key":"A","text_latex":"\\frac{1 \\pm \\sqrt{33}}{4}"},{"key":"B","text_latex":"\\frac{-1 \\pm \\sqrt{33}}{4}"},
       {"key":"C","text_latex":"\\frac{-1 \\pm \\sqrt{31}}{4}"},{"key":"D","text_latex":"\\frac{-1 \\pm \\sqrt{33}}{2}"}]$j$::jsonb,
   'B',
   $j$[
     {"step_number":1,"equation_latex":"a = 2,\\quad b = 1,\\quad c = -4","spoken_text":"This does not factorise easily, so we use the quadratic formula. Comparing with a x squared plus b x plus c, a is two, b is one, and c is minus four."},
     {"step_number":2,"equation_latex":"D = b^2 - 4ac = 1 - 4(2)(-4) = 1 + 32 = 33","spoken_text":"The discriminant is one plus thirty two, which is thirty three. It is positive, so there are two distinct real roots."},
     {"step_number":3,"equation_latex":"x = \\frac{-b \\pm \\sqrt{D}}{2a}","spoken_text":"Now use the formula. x equals minus b, plus or minus root D, all over two a."},
     {"step_number":4,"equation_latex":"x = \\frac{-1 \\pm \\sqrt{33}}{4}","spoken_text":"Substituting the values, x equals minus one plus or minus root thirty three, all divided by four."}
   ]$j$::jsonb),

  -- =========================================================================
  -- Tier 2 · Standard: irrational coefficients, fractions, equal roots, reducible forms
  -- =========================================================================

  -- NCERT Ex 4.2 Q1(iii)
  ('5eed0004-0001-4000-8001-000000000005'::uuid, 2::smallint, 'factorisation_irrational_coefficients',
   $q$Find the roots of $\sqrt{2}\,x^2 + 7x + 5\sqrt{2} = 0$ by factorisation.$q$,
   $j$[{"key":"A","text_latex":"\\tfrac{5}{\\sqrt{2}},\\ \\sqrt{2}"},{"key":"B","text_latex":"-\\tfrac{5}{\\sqrt{2}},\\ -\\sqrt{2}"},
       {"key":"C","text_latex":"-\\tfrac{5}{\\sqrt{2}},\\ \\sqrt{2}"},{"key":"D","text_latex":"-\\tfrac{\\sqrt{2}}{5},\\ -\\sqrt{2}"}]$j$::jsonb,
   'B',
   $j$[
     {"step_number":1,"equation_latex":"\\sqrt{2}\\,x^2 + 7x + 5\\sqrt{2} = 0","spoken_text":"Multiply the first and last coefficients. Root two into five root two is ten. We need two numbers with product ten and sum seven. They are five and two."},
     {"step_number":2,"equation_latex":"\\sqrt{2}\\,x^2 + 5x + 2x + 5\\sqrt{2} = 0","spoken_text":"Split seven x as five x plus two x."},
     {"step_number":3,"equation_latex":"x(\\sqrt{2}\\,x + 5) + \\sqrt{2}(\\sqrt{2}\\,x + 5) = 0","spoken_text":"Take x common from the first pair. From the second pair, take root two common, because two x is root two into root two x."},
     {"step_number":4,"equation_latex":"(\\sqrt{2}\\,x + 5)(x + \\sqrt{2}) = 0","spoken_text":"Now root two x plus five is the common factor."},
     {"step_number":5,"equation_latex":"x = -\\frac{5}{\\sqrt{2}} \\quad \\text{or} \\quad x = -\\sqrt{2}","spoken_text":"Setting each factor to zero, x equals minus five by root two, or x equals minus root two."}
   ]$j$::jsonb),

  -- NCERT Ex 4.2 Q1(iv)
  ('5eed0004-0001-4000-8001-000000000006'::uuid, 2::smallint, 'clearing_fractions_then_factorise',
   $q$Find the roots of $2x^2 - x + \dfrac{1}{8} = 0$ by factorisation.$q$,
   $j$[{"key":"A","text_latex":"-\\tfrac{1}{4},\\ -\\tfrac{1}{4}"},{"key":"B","text_latex":"\\tfrac{1}{4},\\ -\\tfrac{1}{4}"},
       {"key":"C","text_latex":"\\tfrac{1}{2},\\ \\tfrac{1}{8}"},{"key":"D","text_latex":"\\tfrac{1}{4},\\ \\tfrac{1}{4}"}]$j$::jsonb,
   'D',
   $j$[
     {"step_number":1,"equation_latex":"2x^2 - x + \\frac{1}{8} = 0","spoken_text":"First, clear the fraction by multiplying every term by eight."},
     {"step_number":2,"equation_latex":"16x^2 - 8x + 1 = 0","spoken_text":"This gives sixteen x squared minus eight x plus one equals zero."},
     {"step_number":3,"equation_latex":"16x^2 - 4x - 4x + 1 = 0","spoken_text":"The product of the first and last coefficients is sixteen. Minus four and minus four multiply to sixteen and add to minus eight."},
     {"step_number":4,"equation_latex":"4x(4x - 1) - 1(4x - 1) = 0","spoken_text":"Take four x common from the first pair, and minus one common from the second pair."},
     {"step_number":5,"equation_latex":"(4x - 1)^2 = 0","spoken_text":"This is a perfect square: four x minus one, whole squared, equals zero."},
     {"step_number":6,"equation_latex":"x = \\frac{1}{4},\\ \\frac{1}{4}","spoken_text":"So both roots are equal to one by four."}
   ]$j$::jsonb),

  -- NCERT (pre-2023) Ex 4.3 Q2(iii)
  ('5eed0004-0001-4000-8001-000000000007'::uuid, 2::smallint, 'quadratic_formula_equal_roots',
   $q$Find the roots of $4x^2 + 4\sqrt{3}\,x + 3 = 0$ using the quadratic formula.$q$,
   $j$[{"key":"A","text_latex":"-\\tfrac{\\sqrt{3}}{2},\\ -\\tfrac{\\sqrt{3}}{2}"},{"key":"B","text_latex":"\\tfrac{\\sqrt{3}}{2},\\ \\tfrac{\\sqrt{3}}{2}"},
       {"key":"C","text_latex":"-\\tfrac{\\sqrt{3}}{2},\\ \\tfrac{\\sqrt{3}}{2}"},{"key":"D","text_latex":"\\text{No real roots}"}]$j$::jsonb,
   'A',
   $j$[
     {"step_number":1,"equation_latex":"a = 4,\\quad b = 4\\sqrt{3},\\quad c = 3","spoken_text":"Compare with a x squared plus b x plus c. Here a is four, b is four root three, and c is three."},
     {"step_number":2,"equation_latex":"D = (4\\sqrt{3})^2 - 4(4)(3) = 48 - 48 = 0","spoken_text":"Four root three, whole squared, is forty eight. Subtract forty eight, and the discriminant is zero. So the two roots are equal."},
     {"step_number":3,"equation_latex":"x = \\frac{-b \\pm \\sqrt{0}}{2a} = \\frac{-4\\sqrt{3}}{8}","spoken_text":"Since D is zero, x is simply minus b by two a, which is minus four root three by eight."},
     {"step_number":4,"equation_latex":"x = -\\frac{\\sqrt{3}}{2},\\ -\\frac{\\sqrt{3}}{2}","spoken_text":"Simplifying, both roots are minus root three by two."}
   ]$j$::jsonb),

  -- NCERT (pre-2023) Ex 4.3 Q3(ii)
  ('5eed0004-0001-4000-8001-000000000008'::uuid, 2::smallint, 'reducible_to_quadratic',
   $q$Find the roots of $\dfrac{1}{x+4} - \dfrac{1}{x-7} = \dfrac{11}{30}$, where $x \neq -4,\ 7$.$q$,
   $j$[{"key":"A","text_latex":"-1,\\ -2"},{"key":"B","text_latex":"4,\\ -7"},
       {"key":"C","text_latex":"1,\\ 2"},{"key":"D","text_latex":"1,\\ -2"}]$j$::jsonb,
   'C',
   $j$[
     {"step_number":1,"equation_latex":"\\frac{1}{x+4} - \\frac{1}{x-7} = \\frac{11}{30}","spoken_text":"Here x cannot be minus four or seven. Start by combining the two fractions on the left side."},
     {"step_number":2,"equation_latex":"\\frac{(x - 7) - (x + 4)}{(x + 4)(x - 7)} = \\frac{11}{30}","spoken_text":"The common denominator is x plus four, into x minus seven."},
     {"step_number":3,"equation_latex":"\\frac{-11}{(x + 4)(x - 7)} = \\frac{11}{30}","spoken_text":"The numerator simplifies to minus eleven."},
     {"step_number":4,"equation_latex":"(x + 4)(x - 7) = -30","spoken_text":"Cancel eleven from both sides and cross multiply. So x plus four, into x minus seven, equals minus thirty."},
     {"step_number":5,"equation_latex":"x^2 - 3x - 28 + 30 = 0 \\;\\Rightarrow\\; x^2 - 3x + 2 = 0","spoken_text":"Expanding and bringing thirty to the left side gives x squared minus three x plus two equals zero."},
     {"step_number":6,"equation_latex":"(x - 1)(x - 2) = 0 \\;\\Rightarrow\\; x = 1,\\ 2","spoken_text":"This factorises as x minus one, into x minus two. So x is one or two, and neither is minus four or seven, so both roots are valid."}
   ]$j$::jsonb),

  -- =========================================================================
  -- Tier 3 · Mastery: word problems with a root to reject
  -- =========================================================================

  -- NCERT Ex 4.2 Q5
  ('5eed0004-0001-4000-8001-000000000009'::uuid, 3::smallint, 'word_problem_geometry',
   $q$The altitude of a right triangle is $7$ cm less than its base. If the hypotenuse is $13$ cm, find the other two sides.$q$,
   $j$[{"key":"A","text_latex":"\\text{Base } 15 \\text{ cm, altitude } 8 \\text{ cm}"},{"key":"B","text_latex":"\\text{Base } 10 \\text{ cm, altitude } 3 \\text{ cm}"},
       {"key":"C","text_latex":"\\text{Base } 12 \\text{ cm, altitude } 5 \\text{ cm}"},{"key":"D","text_latex":"\\text{Base } 12 \\text{ cm, altitude } 19 \\text{ cm}"}]$j$::jsonb,
   'C',
   $j$[
     {"step_number":1,"equation_latex":"x^2 + (x - 7)^2 = 13^2","spoken_text":"Let the base be x centimetres. Then the altitude is x minus seven. By Pythagoras theorem, base squared plus altitude squared equals hypotenuse squared."},
     {"step_number":2,"equation_latex":"2x^2 - 14x + 49 = 169","spoken_text":"Expanding, we get two x squared minus fourteen x plus forty nine equals one hundred sixty nine."},
     {"step_number":3,"equation_latex":"x^2 - 7x - 60 = 0","spoken_text":"Subtract one hundred sixty nine from both sides and divide everything by two."},
     {"step_number":4,"equation_latex":"(x - 12)(x + 5) = 0","spoken_text":"We need two numbers with product minus sixty and sum minus seven. They are minus twelve and five."},
     {"step_number":5,"equation_latex":"x = 12 \\quad (x = -5 \\text{ is rejected})","spoken_text":"A length cannot be negative, so we reject minus five. The base is twelve centimetres."},
     {"step_number":6,"equation_latex":"\\text{Base} = 12 \\text{ cm}, \\quad \\text{Altitude} = 12 - 7 = 5 \\text{ cm}","spoken_text":"So the altitude is five centimetres. Check: twelve squared plus five squared is one hundred sixty nine, which is thirteen squared."}
   ]$j$::jsonb),

  -- NCERT Ex 4.2 Q6
  ('5eed0004-0001-4000-8001-000000000010'::uuid, 3::smallint, 'word_problem_cost',
   $q$A cottage industry produces a certain number of pottery articles in a day. On a particular day, the cost of production of each article (in rupees) was $3$ more than twice the number of articles produced on that day. If the total cost of production on that day was Rs $90$, find the number of articles produced and the cost of each article.$q$,
   $j$[{"key":"A","text_latex":"6 \\text{ articles, Rs } 15 \\text{ each}"},{"key":"B","text_latex":"15 \\text{ articles, Rs } 6 \\text{ each}"},
       {"key":"C","text_latex":"5 \\text{ articles, Rs } 18 \\text{ each}"},{"key":"D","text_latex":"6 \\text{ articles, Rs } 18 \\text{ each}"}]$j$::jsonb,
   'A',
   $j$[
     {"step_number":1,"equation_latex":"x(2x + 3) = 90","spoken_text":"Let the number of articles be x. Each article then costs two x plus three rupees, and the total cost is ninety rupees."},
     {"step_number":2,"equation_latex":"2x^2 + 3x - 90 = 0","spoken_text":"Expanding, two x squared plus three x minus ninety equals zero."},
     {"step_number":3,"equation_latex":"2x^2 + 15x - 12x - 90 = 0","spoken_text":"The product of the first and last coefficients is minus one hundred eighty. Fifteen and minus twelve multiply to minus one hundred eighty and add to three."},
     {"step_number":4,"equation_latex":"x(2x + 15) - 6(2x + 15) = 0 \\;\\Rightarrow\\; (2x + 15)(x - 6) = 0","spoken_text":"Take x common from the first pair and minus six from the second. Two x plus fifteen is the common factor."},
     {"step_number":5,"equation_latex":"x = 6 \\quad (x = -\\tfrac{15}{2} \\text{ is rejected})","spoken_text":"The number of articles cannot be negative, so x is six."},
     {"step_number":6,"equation_latex":"\\text{Cost per article} = 2(6) + 3 = 15","spoken_text":"Each article costs two into six plus three, which is fifteen rupees. Check: six articles at fifteen rupees each is ninety rupees."}
   ]$j$::jsonb),

  -- NCERT Ex 4.2 Q4
  ('5eed0004-0001-4000-8001-000000000011'::uuid, 3::smallint, 'word_problem_numbers',
   $q$Find two consecutive positive integers, the sum of whose squares is $365$.$q$,
   $j$[{"key":"A","text_latex":"12 \\text{ and } 13"},{"key":"B","text_latex":"14 \\text{ and } 15"},
       {"key":"C","text_latex":"-14 \\text{ and } -13"},{"key":"D","text_latex":"13 \\text{ and } 14"}]$j$::jsonb,
   'D',
   $j$[
     {"step_number":1,"equation_latex":"x^2 + (x + 1)^2 = 365","spoken_text":"Let the two integers be x and x plus one. The sum of their squares is three hundred sixty five."},
     {"step_number":2,"equation_latex":"2x^2 + 2x + 1 = 365","spoken_text":"Expanding gives two x squared plus two x plus one equals three hundred sixty five."},
     {"step_number":3,"equation_latex":"x^2 + x - 182 = 0","spoken_text":"Subtract three hundred sixty five from both sides and divide by two."},
     {"step_number":4,"equation_latex":"(x + 14)(x - 13) = 0","spoken_text":"Fourteen and minus thirteen multiply to minus one hundred eighty two and add to one."},
     {"step_number":5,"equation_latex":"x = 13 \\quad (x = -14 \\text{ is rejected})","spoken_text":"The integers must be positive, so we reject minus fourteen. That gives x equals thirteen."},
     {"step_number":6,"equation_latex":"13^2 + 14^2 = 169 + 196 = 365","spoken_text":"So the integers are thirteen and fourteen. Check: one hundred sixty nine plus one hundred ninety six is three hundred sixty five."}
   ]$j$::jsonb),

  -- NCERT (pre-2023) Ex 4.3
  ('5eed0004-0001-4000-8001-000000000012'::uuid, 3::smallint, 'word_problem_speed_time',
   $q$A motor boat whose speed in still water is $18$ km/h takes $1$ hour more to go $24$ km upstream than to return downstream to the same spot. Find the speed of the stream.$q$,
   $j$[{"key":"A","text_latex":"54 \\text{ km/h}"},{"key":"B","text_latex":"6 \\text{ km/h}"},
       {"key":"C","text_latex":"8 \\text{ km/h}"},{"key":"D","text_latex":"4 \\text{ km/h}"}]$j$::jsonb,
   'B',
   $j$[
     {"step_number":1,"equation_latex":"\\frac{24}{18 - x} - \\frac{24}{18 + x} = 1","spoken_text":"Let the speed of the stream be x kilometres per hour. Upstream speed is eighteen minus x, and downstream speed is eighteen plus x. The upstream time minus the downstream time is one hour."},
     {"step_number":2,"equation_latex":"24(18 + x) - 24(18 - x) = (18 - x)(18 + x)","spoken_text":"Multiply both sides by eighteen minus x, into eighteen plus x, to clear the fractions."},
     {"step_number":3,"equation_latex":"48x = 324 - x^2","spoken_text":"On the left, the twenty four into eighteen terms cancel, leaving forty eight x. On the right, we get three hundred twenty four minus x squared."},
     {"step_number":4,"equation_latex":"x^2 + 48x - 324 = 0","spoken_text":"Bring all the terms to one side."},
     {"step_number":5,"equation_latex":"(x + 54)(x - 6) = 0","spoken_text":"Fifty four and minus six multiply to minus three hundred twenty four and add to forty eight."},
     {"step_number":6,"equation_latex":"x = 6 \\quad (x = -54 \\text{ is rejected})","spoken_text":"Speed cannot be negative, so the speed of the stream is six kilometres per hour. Check: upstream takes two hours and downstream takes one hour."}
   ]$j$::jsonb)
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
