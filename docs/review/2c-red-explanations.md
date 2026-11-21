# 2c. Red explanations for wrong answers

**For your review. Nothing has been built from this.** Correct any wording.

There are **118 mistake labels** in the code today. Each row shows a real question, the wrong choice a student could pick, the right answer, and the red explanation that would appear. "Uses the problem's numbers: yes" means the wording is a template: the numbers shown come from the example and change with the problem.

**One thing that differs from the plan.** The plan says one red explanation per mistake label. That does not work for 12 labels, because the code uses the same label for different mistakes. For example `confuses_additive_and_multiplicative_inverse` is on "Subtracting 9 from the side with x only", on "Multiplying both sides by 2", and on "Dividing both sides by 20", which need three different explanations. For these labels there is one row per kind of mistake, and the app would pick the row by the kind of step. The labels are: `adds_instead_of_multiplies`, `arithmetic_slip`, `confuses_additive_and_multiplicative_inverse`, `confuses_and_with_or`, `flipped_the_operation`, `flipped_when_not_needed`, `forgot_final_operation`, `forgot_to_apply_operation`, `misplaced_number`, `misreads_inequality_direction`, `sign_error`, `targets_wrong_term_first`.

Please decide: keep it this way (several wordings under one label), or should I split these into separate labels in a later phase? Splitting changes what gets recorded in Phase 8, so it is worth settling before then.

| Mistake label | Step types using it | Example question (today) | Wrong choice | Right answer | Red explanation | Uses the problem's numbers |
|---|---|---|---|---|---|---|
| `added_denominators` | 1 | To subtract these fractions, they need a common denominator. What is the least common denominator of 3 and 4? | 7 | 12 | 3 and 4 do not divide into 7. | yes |
| `added_instead_of_multiplied` | 3 | What is 5/3 written with a denominator of 12? | 14/12 | 20/12 | Multiply the top by 4, the same as the bottom. Adding changes the value. | yes |
| `added_the_denominators` | 1 | Let's clear the fractions first. What is the least common denominator (LCD) of 5 and 2? | 7 | 10 | 5 and 2 do not divide into 7. | yes |
| `added_the_exponents` | 2 | Now combine each set of like terms. Combine the circled terms: what is −9x³ − 2x³ − x³? | −12x^6 | −12x³ | The exponent stays the same. Only the numbers in front combine. | no |
| `added_whole_number_to_numerator` | 1 | Let's rewrite the mixed number as an improper fraction first. What is 1 3/5 as an improper fraction? | 4/5 | 8/5 | Multiply the whole number by the denominator first: 1 · 5 + 3. | yes |
| `adds_instead_of_multiplies` | 5 | How do you start solving this proportion? | Add across: x + 100 = 30 + 120 | Cross multiply: x · 100 = 30 · 120 | A proportion uses multiplication. Adding across does not keep the ratios equal. | no |
| `adds_instead_of_multiplies` | 5 | What is x · 100? | 100 + x | 100x | The dot means multiply, not add. | no |
| `adds_instead_of_multiplies` | 5 | What are the factor pairs of 18? | 1 and 17, 2 and 16, 3 and 15 | 1 and 18, 2 and 9, 3 and 6 | Factor pairs multiply to 18. These add to 18. | yes |
| `arithmetic_slip` | 28 | What is 9 − 9? | 1 | 0 | 9 − 9 is not 1. Try the arithmetic again. | yes |
| `arithmetic_slip` | 28 | Let's clear the fraction first. Which number can every term be multiplied by so that the denominator 5 cancels? | 6 | 5 | Close, but not quite. Check each number again. | no |
| `assumes_unique_solution_exists` | 1 | The equation simplifies to 1 = 16. What does this tell us about the solution? | One solution | No solution | 1 = 16 is false, so no value of x works. | yes |
| `changed_only_the_denominator` | 2 | What is 5/3 written with a denominator of 12? | 5/12 | 20/12 | Changing only the bottom changes the value. Multiply the top by 4 too. | yes |
| `changes_sign_on_swap` | 1 | Let's write it with r on the left. Which equation means the same thing? | −r = (A − P)/Pt | r = (A − P)/Pt | Swapping sides of an equation does not change any signs. | no |
| `chose_harder_equation_to_substitute_into` | 1 | We know x = −2. Which equation is simpler to substitute it into? | Equation 1: 9x − 2y = −38 | Equation 2: −6x + 2y = 32 | Equation 1 works, but its numbers are harder. Pick the simpler one. | yes |
| `chose_harder_variable_to_eliminate` | 1 | Which variable is easier to eliminate here? | x | y | x works, but it takes more multiplying. y is less work. | yes |
| `chose_harder_variable_to_isolate` | 1 | Which variable is easiest to isolate? | x in Equation 1 | x in Equation 2 | That one leaves fractions. Look for a coefficient of 1 or −1. | yes |
| `combined_denominators` | 1 | 20/12 − 9/12 = ? What is the value of x? | x = 11/24 | x = 11/12 | The denominator stays 12. Only the numerators subtract. | yes |
| `common_denominator_but_not_least` | 1 | Let's clear the fractions first. What is the least common denominator (LCD) of 4 and 2? | 8 | 4 | 8 works, but it is not the least. 4 and 2 both divide into 4. | yes |
| `confuses_additive_and_multiplicative_inverse` | 14 | Let's move the constant to the right side. What undoes +20? | Dividing both sides by 20 | Subtracting 20 from both sides | The 20 is added, not multiplied. Subtracting undoes addition. | yes |
| `confuses_additive_and_multiplicative_inverse` | 14 | Start with the first equation, 2x + 9 = 9. What undoes the +9? | Subtracting 9 from the side with x only | Subtracting 9 from both sides | Do the same thing to both sides, or the equation is no longer balanced. | no |
| `confuses_additive_and_multiplicative_inverse` | 14 | What undoes multiplying x by 2? | Multiplying both sides by 2 | Dividing both sides by 2 | Multiplying by 2 again makes 4x. Dividing undoes multiplication. | yes |
| `confuses_additive_and_multiplicative_inverse` | 14 | What undoes multiplying by 3? | Adding 3 to both sides | Dividing both sides by 3 | The 3 is multiplied, not added. Dividing undoes multiplication. | yes |
| `confuses_additive_and_multiplicative_inverse` | 14 | What operation isolates x when its coefficient is −1/5? | Dividing both sides by −5/1 | Multiplying both sides by −5/1 | Dividing by −5/1 is the same as multiplying by −1/5. That does not make 1. | yes |
| `confuses_and_with_or` | 3 | Absolute value is the distance from 0. Which two inequalities does \|2x + 9\| ≤ 9 make? | 2x + 9 ≤ 9 or 2x + 9 ≥ −9 | 2x + 9 ≤ 9 and 2x + 9 ≥ −9 | ≤ 9 means within 9 of 0. Both must be true, so it is "and". | yes |
| `confuses_and_with_or` | 3 | Let's split −3 < x + 3 < 2 into two inequalities and solve each one. Which two inequalities is it made of? | −3 < x + 3 or x + 3 < 2 | −3 < x + 3 and x + 3 < 2 | Both parts are true at the same time, so it is "and". | no |
| `confuses_and_with_or` | 3 | Which number line shows x ≤ 0 and x ≥ −9? | (number line: closed circle at −9, closed circle at 0, shaded outside them) | (number line: closed circle at −9, closed circle at 0, shaded between them) | "And" means both are true. "Or" means at least one is true. | no |
| `confuses_division_with_subtraction_pattern` | 5 | What is 2 ÷ 2? | 0 | 1 | 2 − 2 is 0, but 2 ÷ 2 is 1. | yes |
| `confuses_inverse_operation` | 1 | What undoes multiplying x by 2? | Multiplying both sides by 2 | Dividing both sides by 2 | Multiplying by 2 again makes 4x. Dividing undoes multiplication. | yes |
| `confuses_no_solution_with_all_reals` | 1 | Which numbers make \|2x + 5\| ≥ −9 true? | No numbers − an absolute value can't be negative | Every number − an absolute value is never negative, so it's always bigger | An absolute value is 0 or more, so it is always greater than −9. Every number works. | yes |
| `confuses_reciprocal_operation` | 1 | The C term is multiplied by 9/5. What undoes multiplying by 9/5? | Dividing both sides by 5/9 | Multiplying both sides by 5/9 | Dividing by 5/9 is the same as multiplying by 9/5. That does not make 1. | yes |
| `divided_in_wrong_order` | 1 | 3600 ÷ 100 = ? What is the value of x? | x = 1/36 | x = 36 | Divide 3600 by 100, not 100 by 3600. | yes |
| `divided_instead_of_multiplied` | 1 | 5.5 × 7 = ? What is the value of x? | x = 11/14 | x = 38.5 | The step is 5.5 · 7. You divided. | yes |
| `divided_the_wrong_way` | 1 | 10 ÷ (−1) = ? What is the value of x? | x = −1/10 | x = −10 | Divide 10 by −1, not −1 by 10. | yes |
| `divides_away_the_x` | 1 | If two factors multiply to 0, one of them has to be 0. Which two equations does x(x + 8) = 0 make? | x + 8 = 0 only | x = 0 or x + 8 = 0 | x is a factor too, so x = 0 is also a solution. | yes |
| `divides_only_one_term` | 2 | So what does x equal? | 12/2 − 3y | (12 − 3y)/2 | The whole side is divided by 2, not only the 12. | yes |
| `divides_the_x` | 1 | Now slide the 3 back: divide both numbers by 3. Which is right? | (x/3 + 2)(x/3 + 9) | (x + 2/3)(x + 9/3) | Divide the numbers, not the x. | yes |
| `dropped_the_variable` | 2 | What is x · 100? | 100 | 100x | x · 100 still has the x: 100x. | yes |
| `drops_the_denominator` | 2 | Reduce the fractions. What does it become? | (x + 2)(x + 9) | (x + 2/3)(x + 3) | 2/3 does not reduce to 2. Only 9/3 reduces. | yes |
| `drops_the_sign` | 3 | Can an absolute value equal −9? | Yes, 2x + 5 = 9 | No − an absolute value is a distance, so it's never negative | The problem says −9, not 9. | yes |
| `flipped_fraction` | 2 | −2 ÷ 3 = ? What is the value of x? | −3/2 | −2/3 | The number being divided goes on top: −2/3. | yes |
| `flipped_the_operation` | 32 | Start with the first equation, 2x + 9 = 9. What undoes the +9? | Adding 9 to both sides | Subtracting 9 from both sides | Adding 9 makes +18, not 0. | yes |
| `flipped_the_operation` | 32 | What is 9 − 9? | 18 | 0 | 9 − 9 is 0. You added. | yes |
| `flipped_the_operation` | 32 | What is 11 + 7? | 4 | 18 | You used the opposite operation. Read the sign again. | no |
| `flipped_when_not_needed` | 11 | Does the inequality sign flip here? | Yes, the sign flips | No, the sign stays the same | Adding or subtracting never flips the symbol. | no |
| `flipped_when_not_needed` | 11 | Does the inequality sign flip here? (dividing both sides by 2) | Yes, the sign flips | No, the sign stays the same | The symbol flips only for a negative number. 2 is positive. | yes |
| `flipped_when_not_needed` | 11 | Does the inequality sign flip here? (distributing) | Yes, the sign flips | No, the sign stays the same | Rewriting one side never flips the symbol. | no |
| `flips_identity_and_contradiction` | 1 | The equation simplifies to 1 = 16. What does this tell us about the solution? | Infinite solutions | No solution | 1 = 16 is never true. Infinite solutions needs a true statement, like 3 = 3. | yes |
| `flips_the_division` | 1 | So what does x equal? | 2/(12 − 3y) | (12 − 3y)/2 | x is 12 − 3y divided by 2, not 2 divided by it. | yes |
| `flips_the_fraction` | 1 | Reduce the fractions. What does it become? | (x + 3/2)(x + 3/9) | (x + 2/3)(x + 3) | Reducing does not flip a fraction. 9/3 = 3. | yes |
| `forgot_final_operation` | 5 | −18 ÷ 2 = ? What is the value of x? | −18 | −9 | You still need to divide: −18 ÷ 2. | yes |
| `forgot_final_operation` | 5 | What is the fully simplified equation? | x = −1 + 9y | x = 1 − 9y | Every sign changes when you divide by −1. | yes |
| `forgot_negative_case` | 1 | Absolute value is the distance from 0. Which two inequalities does \|2x + 9\| ≤ 9 make? | 2x + 9 ≤ 9 only | 2x + 9 ≤ 9 and 2x + 9 ≥ −9 | −9 is also 9 away from 0. You need a second inequality. | yes |
| `forgot_negative_root` | 3 | How many numbers can you square to get 81? | One: 9 | Two: 9 and −9 | −9 works too: (−9) · (−9) = 81. | yes |
| `forgot_outside_coefficient` | 5 | The minus sign goes with the 6, so you distribute −6. What is −6 × 2x? | 2x | −12x | The −6 multiplies 2x too. | yes |
| `forgot_repeating_decimal_notation` | 1 | What is the value of x? Use bar notation if it repeats. | x = −1.63 | x = −1.63 | The digits repeat forever. Show that with a bar. | no |
| `forgot_second_factor` | 1 | If two factors multiply to 0, one of them has to be 0. Which two equations does (x + 9)(x − 2) = 0 make? | x + 9 = 0 only | x + 9 = 0 or x − 2 = 0 | x − 2 can be 0 too. You need both equations. | yes |
| `forgot_square_root` | 1 | So x − 1 = ±√81. Which two equations does that make? | x − 1 = 81 or x − 1 = −81 | x − 1 = 9 or x − 1 = −9 | Take the square root first: √81 = 9. | yes |
| `forgot_symbol_flips_on_side_swap` | 1 | −6 < x has the variable on the right. The goal is to get the variable on the left. Do we flip the sign when we swap sides? | No − the symbol stays the same | Yes − the symbol flips when you swap sides | −6 < x means x is the bigger one. With x first, that is x > −6. | yes |
| `forgot_third_term` | 2 | Combine the like terms on the right side. What is 4 + 75 − 12? | 79 | 67 | There are three terms. You left out −12. | yes |
| `forgot_to_apply_operation` | 15 | What is 9 − 9? | 9 | 0 | 9 − 9 leaves nothing: 0. | yes |
| `forgot_to_apply_operation` | 15 | What is 2 ÷ 2? | 2 | 1 | 2 ÷ 2 is 1, not 2. | yes |
| `forgot_to_apply_operation` | 15 | What does the right side become? | 12 | 12 − 3y | The 3y is still there. It does not disappear. | yes |
| `forgot_to_apply_operation` | 15 | What is −11.5 + 13? | −11.5 | 1.5 | You still need to add 13. | yes |
| `forgot_to_distribute_second_term` | 5 | What is −6 × −1? | − 1 | + 6 | The −6 multiplies the −1 too. | yes |
| `forgot_to_flip_reciprocal` | 1 | What operation isolates x when its coefficient is −1/5? | Multiplying both sides by −1/5 | Multiplying both sides by −5/1 | −1/5 is the same fraction, not its reciprocal. Flip it: −5/1. | yes |
| `forgot_to_flip_second_case` | 1 | Absolute value is the distance from 0. Which two inequalities does \|2x + 9\| ≤ 9 make? | 2x + 9 ≤ 9 and 2x + 9 ≤ −9 | 2x + 9 ≤ 9 and 2x + 9 ≥ −9 | For the −9 case the symbol flips: 2x + 9 ≥ −9. | yes |
| `forgot_to_flip_sign` | 4 | Does the inequality sign flip here? (dividing both sides by −3) | No, the sign stays the same | Yes, the sign flips | Dividing by a negative number flips the symbol. −3 is negative. | yes |
| `forgot_to_multiply` | 1 | We're going to use the slip and slide method. What is 2 × 2? | 2 | 4 | The 2 slips onto the last number: 2 · 2. | yes |
| `forgot_to_multiply_term` | 5 | What is 2 × 7x? | 7x | 14x | Every term gets multiplied by 2. | yes |
| `forgot_to_multiply_whole_number_term` | 2 | Distribute the 5 to each term. What is 5 × 4? | +4 | +20 | Every term gets multiplied by 5, not only the fractions. | yes |
| `halves_instead_of_root` | 1 | What is √(64)? | 32 | 8 | A square root is not half. 32 · 32 is not 64. | yes |
| `ignored_negative_signs` | 4 | Now combine each set of like terms. Combine the circled terms: what is −9x³ − 2x³ − x³? | 12x³ | −12x³ | The terms are negative. Keep their signs when you combine. | no |
| `includes_a_non_factor` | 1 | What are the factor pairs of 7? | 1 and 7, 2 and 8 | 1 and 7 | 2 · 8 is 16, not 7. | yes |
| `kept_coefficient_one` | 2 | What is x · 1? | 1x | x | 1x is written as x. | yes |
| `kept_the_x` | 2 | What is x² ÷ x? | x² | x | x² ÷ x leaves one x. | yes |
| `kept_whole_number_as_numerator` | 1 | To subtract, both numbers need the same denominator. How do you write 1 as a fraction with a denominator of 6? | 1/6 | 6/6 | 1/6 is less than 1. One whole is 6/6. | yes |
| `misplaced_decimal_point` | 2 | 6 ÷ 0.6 = ? What is the value of x? | x = 1 | x = 10 | Check the decimal point: 0.6 · 1 is not 6. | yes |
| `misplaced_number` | 5 | We are going to solve this using is/of = %/100 as a proportion. What number goes on the bottom right? | 120 | 100 | 100 always goes on the bottom right. 120 is the percent. | yes |
| `misplaced_number` | 5 | The 120 is next to the % symbol. Where should 120 go in the equation? | Top left | Top right | The percent goes on the top right, over 100. | yes |
| `misplaced_number` | 5 | The word "of" pairs with 30. Where should 30 go in the equation? | Top left | Bottom left | The number with "of" goes on the bottom left. | no |
| `misplaced_number` | 5 | The word "is" pairs with 18. Where should 18 go in the equation? | Top right | Top left | The number with "is" goes on the top left. | no |
| `misplaced_number` | 5 | Since we don't know the number in our answer, what can we use? | 100 | A variable, x | 100 is already in the proportion. Use a letter for the number you don't know. | yes |
| `misreads_inequality_boundary` | 1 | Which number line shows x ≤ 0 and x ≥ −9? | (number line: open circle at −9, open circle at 0, shaded between them) | (number line: closed circle at −9, closed circle at 0, shaded between them) | ≤ and ≥ include the endpoint, so the circles are closed. | no |
| `misreads_inequality_direction` | 2 | Let's split −3 < x + 3 < 2 into two inequalities and solve each one. Which two inequalities is it made of? | −3 < x + 3 and x + 3 > 2 | −3 < x + 3 and x + 3 < 2 | The second symbol points the wrong way. Keep it as written: x + 3 < 2. | yes |
| `misreads_inequality_direction` | 2 | Which number line shows x ≤ −20? | (number line: closed circle at −20, shaded to the right) | (number line: closed circle at −20, shaded to the left) | The shading goes the wrong direction. | no |
| `misreads_inequality_graph` | 1 | Which number line shows x ≤ 0 and x ≥ −9? | (number line: open circle at −9, open circle at 0, shaded outside them) | (number line: closed circle at −9, closed circle at 0, shaded between them) | "And" means both are true, so the shading is between −9 and 0. | yes |
| `missed_a_factor_pair` | 1 | What are the factor pairs of 18? | 1 and 18, 2 and 9 | 1 and 18, 2 and 9, 3 and 6 | 3 · 6 is 18 too. | yes |
| `missed_a_like_term` | 2 | Let's start with −9x³. Are there any other terms that need to be circled? | Yes: −2x³ | Yes: −2x³ and −x³ | −x³ also has x³. | yes |
| `missed_the_gcf` | 1 | Before factoring, check for a GCF. What is the greatest number that goes into 3, 30, and 27? | 1 | 3 | 3 divides into 3, 30, and 27, so the GCF is bigger than 1. | yes |
| `missed_the_like_terms` | 2 | Let's start with −9x³. Are there any other terms that need to be circled? | No, it's the only one | Yes: −2x³ and −x³ | −2x³ and −x³ also have x³. | yes |
| `missed_the_number` | 1 | There's no number on its own, so every term has an x in it. What is the GCF of 2x² and 8x? | x | 2x | 2 divides into both terms too. | yes |
| `missed_the_x` | 1 | There's no number on its own, so every term has an x in it. What is the GCF of x² and 8x? | 1 | x | Both terms have an x. | yes |
| `multiplication_slip` | 2 | What is 30 · 120? | 3570 | 3600 | 30 · 120 is not 3570. Try the multiplication again. | yes |
| `multiplied_by_coefficient_not_reciprocal` | 1 | 5 × 3/5 = ? What is the value of x? | x = 25/3 | x = 3 | Multiply by the reciprocal, 3/5, not by 5/3. | yes |
| `multiplied_instead` | 3 | 80 ÷ 8 = ? What is the value of x? | x = 640 | x = 10 | The step is 80 ÷ 8. You multiplied. | yes |
| `multiplied_instead_of_divided` | 1 | 3600 ÷ 100 = ? What is the value of x? | x = 360000 | x = 36 | The step is 3600 ÷ 100. You multiplied. | yes |
| `multiplied_whole_number_by_numerator` | 1 | Let's rewrite the mixed number as an improper fraction first. What is 2 2/5 as an improper fraction? | 9/5 | 12/5 | Multiply the whole number by the denominator, not the numerator: 2 · 5 + 2. | yes |
| `multiplied_without_dividing_by_denominator` | 2 | Distribute the 5 to each term. What is 5 × 8/5x? | 40x | 8x | The 5 on the bottom divides out: 5 ÷ 5 = 1. | yes |
| `multiplies_across_instead_of_cross` | 1 | How do you start solving this proportion? | Multiply straight across: x · 120 = 30 · 100 | Cross multiply: x · 100 = 30 · 120 | Multiply diagonally: top left with bottom right. | no |
| `multiplies_by_reciprocal_of_denominator` | 1 | Let's clear the fraction first. Which number can every term be multiplied by so that the denominator 5 cancels? | 1/5 | 5 | Multiplying by 1/5 makes the denominator 25, not 1. | yes |
| `multiplies_instead` | 1 | So what does l equal? | Aw | A/w | l is multiplied by w, so divide by w. | yes |
| `multiplies_instead_of_divides` | 1 | Now slide the 3 back: divide both numbers by 3. Which is right? | (x + 6)(x + 27) | (x + 2/3)(x + 9/3) | You multiplied by 3 to slip. Divide by 3 to slide back. | yes |
| `multiplies_the_number` | 1 | Bottoms slide: the bottom number of a fraction that's left slides to the front of the x. What does it become? | (x + 6)(x + 3) | (3x + 2)(x + 3) | The 3 goes in front of the x, not onto the 2. | yes |
| `negates_inside_only` | 1 | Absolute value is the distance from 0. Which two equations does \|2x + 9\| = 9 make? | 2x + 9 = 9 or −2x − 9 = 9 | 2x + 9 = 9 or 2x + 9 = −9 | The inside stays the same. Only the 9 changes to −9. | yes |
| `no_roots` | 2 | How many numbers can you square to get 81? | None | Two: 9 and −9 | 9 · 9 = 81, so there are numbers that work. | yes |
| `not_a_factor_of_every_term` | 1 | Before factoring, check for a GCF. What is the greatest number that goes into 3, 30, and 27? | 6 | 3 | 6 does not divide into 3 or 27. | yes |
| `one_side_only` | 3 | What undoes multiplying x by 2? | Dividing only the x side by 2 | Dividing both sides by 2 | Do the same thing to both sides, or the equation is no longer balanced. | no |
| `picks_wrong_term` | 1 | We're solving for x. Which term has the x in it? | 12 | 2x | 12 has no x in it. | yes |
| `sign_error` | 50 | What is −9 − 9? | 18 | −18 | Check the sign: −9 − 9 is −18. | yes |
| `sign_error` | 50 | −18 ÷ 2 = ? What is the value of x? | 9 | −9 | Dividing numbers with different signs gives you a negative answer. | no |
| `sign_error` | 50 | What is the solution to the system? | (2, −10) | (−2, 10) | Check the signs of x and y. | yes |
| `sign_error` | 50 | Nothing combines, but let's write each side with the x term first. What does the equation become? | −88x + 176 = 32 | 88x + 176 = 32 | Each term keeps its own sign when it moves. | no |
| `squares_instead_of_root` | 1 | What is √(64)? | 4096 | 8 | That is 64 squared. A square root asks what number times itself is 64. | yes |
| `substituted_into_same_equation` | 1 | We know x = 1 − 9y. What should we substitute this into? | Equation 2, in place of x | Equation 1, in place of x | x = 1 − 9y came from Equation 2. Putting it back there gives 0 = 0. | yes |
| `substituted_into_wrong_equation` | 1 | We know y = −1. What should we substitute this into? | Equation 1 (the one we just solved) | The isolated equation (x = ...) | Equation 1 has two variables. x = 1 − 9y gives x right away. | yes |
| `substituted_wrong_variable` | 1 | We know x = 1 − 9y. What should we substitute this into? | Equation 1, in place of y | Equation 1, in place of x | The expression equals x, so it replaces x, not y. | yes |
| `subtracted_instead_of_divided` | 1 | 16 ÷ 16 = ? What is the value of x? | x = 0 | x = 1 | 16 − 16 is 0, but 16 ÷ 16 is 1. | yes |
| `swapped_x_and_y` | 1 | What is the solution to the system? | (10, −2) | (−2, 10) | x goes first: (x, y). | yes |
| `takes_numbers_as_answers` | 1 | If two factors multiply to 0, one of them has to be 0. Which two equations does (x + 9)(x − 2) = 0 make? | x = 9 or x = −2 | x + 9 = 0 or x − 2 = 0 | x + 9 = 0 gives x = −9, not 9. Write the equations first. | yes |
| `targets_wrong_term_first` | 7 | What undoes multiplying x by 2? | Dividing both sides by 9 | Dividing both sides by 2 | 9 is not the number multiplying x. The coefficient is 2. | yes |
| `targets_wrong_term_first` | 7 | Let's move the variable to the left side. What undoes +5x? | Adding 40 to both sides | Subtracting 5x from both sides | 40 is not the term you are moving. Undo the +5x. | yes |
| `thinks_absolute_value_can_be_negative` | 2 | Can an absolute value equal −9? | Yes, 2x + 5 = −9 | No − an absolute value is a distance, so it's never negative | An absolute value is a distance. It can't equal −9. | yes |
| `thinks_cube_means_times_three` | 1 | What undoes cubing x? | Dividing both sides by 3 | Taking the cube root of both sides | x³ is x · x · x, not 3 · x. | yes |
| `thinks_cube_root_has_two_answers` | 1 | What is ∛(−27)? | ± 3 | −3 | 3 · 3 · 3 is 27, not −27. Only −3 works. | yes |
| `thinks_square_can_be_negative` | 1 | Can you square a number and get −1? | Yes: (−1)² = −1 | No − a number times itself is never negative | (−1) · (−1) is 1, not −1. | yes |
| `thinks_square_means_times_two` | 2 | What undoes squaring (x − 1)? | Dividing both sides by 2 | Taking the square root of both sides | (x − 1)² is (x − 1) · (x − 1), not 2 · (x − 1). | yes |
| `too_big_a_factor` | 1 | There's no number on its own, so every term has an x in it. What is the GCF of x² and 8x? | x² | x | x² does not divide into 8x. | yes |
| `unlike_term_chosen` | 2 | Next, let's box in −9x. Are there any other terms that need to be boxed in? | Yes: +6x² | No, it's the only one | 6x² has x², not x. | yes |
| `unlike_term_included` | 2 | Next, let's box in −9x. Are there any other terms that need to be boxed in? | Yes: −2x² | No, it's the only one | −2x² has x², not x. | yes |
| `used_larger_denominator` | 1 | To subtract these fractions, they need a common denominator. What is the least common denominator of 3 and 4? | 4 | 12 | 3 does not divide into 4. | yes |
| `used_largest_denominator` | 1 | Let's clear the fractions first. What is the least common denominator (LCD) of 5 and 2? | 5 | 10 | 2 does not divide into 5. | yes |
| `used_product_not_least` | 1 | To add these fractions, they need a common denominator. What is the least common denominator of 24 and 8? | 192 | 24 | 192 works, but it is not the least. 8 divides into 24. | yes |
| `used_unsimplified_form` | 1 | We know y = −1. What should we substitute this into? | The original Equation 2 (before isolating) | The isolated equation (x = ...) | That works, but x is not alone there. x = 1 − 9y is faster. | yes |
| `used_wrong_multiplier` | 1 | What should you multiply Equation 1 by to eliminate y? | 2 | 1 | Multiplying by 2 does not make the y terms match. | yes |
| `uses_same_fraction` | 1 | The C term is multiplied by 9/5. What undoes multiplying by 9/5? | Multiplying both sides by 9/5 | Multiplying both sides by 5/9 | 9/5 · 9/5 is not 1. Use the reciprocal, 5/9. | yes |
| `wrong_add_subtract_choice` | 1 | Should we add or subtract the two equations to eliminate y? | Subtract the equations | Add the equations | The y terms are opposites. Subtracting would double them. | yes |
| `wrong_factor_pair` | 1 | Of these factor pairs, which one multiplies to −18 and adds to give 7? (Each number can be positive or negative.) | 1 and 18 | 2 and 9 | 1 and 18 can't add to 7. They are 17 apart. | yes |
| `wrong_operation_choice` | 5 | What is 9x + (−6x)? | 15x | 3x | Adding −6x is the same as subtracting 6x. | yes |
| `wrong_root` | 2 | What undoes squaring (x − 1)? | Taking the cube root of both sides | Taking the square root of both sides | A cube root undoes cubing. This is a square. | no |
| `wrong_second_case` | 2 | Absolute value is the distance from 0. Which two equations does \|2x + 9\| = 9 make? | 2x + 9 = 9 or 2x + 9 = 18 | 2x + 9 = 9 or 2x + 9 = −9 | The second case is the opposite of 9: −9. | yes |
| `wrong_signs` | 1 | The two numbers have to multiply to −18 and add to 7. Which signs make that work? | (x − 9)(x + 2) | (x + 9)(x − 2) | (−9) · 2 = −18, but −9 + 2 = −7, not 7. | yes |
| `wrote_numerator_dot_denominator` | 1 | Now write 255/4 as a decimal. | 255.4 | 63.75 | 255/4 means 255 ÷ 4. | yes |
| `wrote_whole_number_beside_numerator` | 1 | Let's rewrite the mixed number as an improper fraction first. What is 1 3/5 as an improper fraction? | 13/5 | 8/5 | 1 3/5 is not 13/5. Multiply: 1 · 5 + 3. | yes |
| `zero_for_unknown` | 1 | Since we don't know the number in our answer, what can we use? | 0 | A variable, x | 0 is a number. You don't know the number yet, so use a letter. | yes |
