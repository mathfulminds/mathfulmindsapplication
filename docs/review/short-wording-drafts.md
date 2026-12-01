# Short wording, drafted by Claude Code on 2026-11-30

**For your review later. Nothing has been built from this.**

You asked for the remaining wording to be drafted for you, shorter rather than longer. In the new layout an action has to fit on one line beside the work, which is about 35 characters. This file lists only what changed, so it is quick to check.

## 1. Actions I shortened

These were my own drafts. They are already changed in `2b-actions-and-reasons.md`.

| Step type | Before | Now |
|---|---|---|
| `abs_flip_check_coefficient` | Dividing by a positive number never flips the symbol. | A positive number: no flip. |
| `bottoms_up` | Slide each bottom number in front of its x. | Slide each bottom number to its x. |
| `choose_substitute` | Substitute into Equation 1, in place of x | Substitute into Equation 1 |
| `clear_left_N` | The denominator divides out. Multiply what is left. | The denominator divides out. |
| `clear_right_N` | Every term gets multiplied, not only the fractions. | Multiply every term. |
| `combine_like_terms` | Add the numbers in front. The x³ stays the same. | Add the numbers in front. |
| `combine_like_terms_N` | Add the numbers in front. The x² stays the same. | Add the numbers in front. |
| `combine_side` | These are not like terms, so they stay separate. Bring down the rest of the equation. | Not like terms. They stay separate. |
| `combine_side_N` | These are not like terms, so they stay separate. Bring down the rest of the equation. | Not like terms. They stay separate. |
| `distribute_constant` | Multiply the outside number by the second term. | Distribute to the second term. |
| `distribute_first_term` | A minus sign in front means multiply by −1. | A minus in front multiplies by −1. |
| `distribute_left_N_first` | Multiply the outside number by the first term. | Distribute to the first term. |
| `distribute_left_N_second` | Multiply the outside number by the second term. Bring down the rest of the equation. | Distribute to the second term. |
| `distribute_left_first_term` | Multiply the outside number by the first term. | Distribute to the first term. |
| `distribute_left_second_term` | Multiply the outside number by the second term. Bring down the rest of the equation. | Distribute to the second term. |
| `distribute_right_N_first` | Multiply the outside number by the first term. | Distribute to the first term. |
| `distribute_right_N_second` | Multiply the outside number by the second term. | Distribute to the second term. |
| `distribute_right_first_term` | Multiply the outside number by the first term. | Distribute to the first term. |
| `distribute_right_second_term` | Multiply the outside number by the second term. Bring down the rest of the equation. | Distribute to the second term. |
| `distribute_second_term` | Multiply the outside number by the second term. Bring down the rest of the equation. | Distribute to the second term. |
| `distribute_variable` | Multiply the outside number by the first term. Bring down the rest of the equation. | Distribute to the first term. |
| `find_lcd` | Multiplying by 5 undoes the denominator. | Multiply by the denominator, 5. |
| `gcf_number` | 3 is the greatest number that divides 3, 30, and 27. | 3 is the greatest common factor. |
| `gcf_x` | x is in both terms, so it comes out in front. | x is in both terms. Factor it out. |
| `graph_solution` | Closed circles at −9 and 0, shaded between them. | Closed circles, shaded between. |
| `improper_N` | Multiply the whole number by the denominator, then add the numerator. | Multiply, then add the numerator. |
| `multiply_eqN_rhs` | Multiply every term by the same number. | Multiply every term. |
| `multiply_eqN_xterm` | Multiply every term by the same number. | Multiply every term. |
| `multiply_eqN_yterm` | Multiply every term by the same number. | Multiply every term. |
| `multiply_left` | Write the number in front of the variable. | Write the number in front. |
| `sign_flip_check` | Multiplying by a positive number never flips the symbol. | A positive number: no flip. |
| `sign_flip_check_coefficient` | Dividing by a positive number never flips the symbol. | A positive number: no flip. |
| `sign_flip_check_coefficient_N` | Dividing by a positive number never flips the symbol. | A positive number: no flip. |
| `sign_flip_check_combine` | Rewriting one side never flips the symbol. Bring down the rest of the inequality. | Rewriting one side: no flip. |
| `sign_flip_check_distribute` | Rewriting one side never flips the symbol. Bring down the rest of the inequality. | Rewriting one side: no flip. |
| `sign_flip_check_lcd` | Multiplying by a positive number never flips the symbol. | A positive number: no flip. |
| `slip_multiply` | The 3 slips off x² and multiplies the last number. | The 3 slips over and multiplies. |
| `split_inequality` | Split into two inequalities, joined by "and" | Split into two inequalities. |
| `write_x_first` | Each term keeps its own sign when it moves. | Each term keeps its sign. |

## 2. Your wordings that are longer than one line

**Not changed.** These are wordings you settled or approved. Each takes two lines beside the work. A shorter option is next to each one, to use only if you say so.

| Your wording | Shorter option |
|---|---|
| Combine and bring down the rest of the equation. | Combine. Bring down the rest. |
| A number divided by itself is 1, so x is alone. | A number divided by itself is 1. |
| A fraction times its reciprocal is 1, so x is alone. | A fraction times its reciprocal is 1. |
| Adding or subtracting never flips the symbol. | Adding or subtracting: no flip. |
| Swapping sides flips the symbol: 5 < x becomes x > 5. | Swapping sides flips the symbol. |
| 12 is the smallest number 4 and 6 both divide into. | 12 is the least common denominator. |
| Multiply both sides by the reciprocal, 5/4 | Multiply both sides by 5/4 |
| Write two equations: one for 9, one for −9. | Write two equations: 9 and −9. |
| Every number works: all real numbers. | Every number works. |

Step types that use one of these today: `abs_all_real_numbers`, `abs_combine_constant`, `abs_confirm_coefficient_one`, `abs_flip_check_constant`, `abs_split`, `canonicalize_orientation`, `clear_fraction`, `combine_constant`, `combine_constant_N`, `combine_constants`, `combine_left`, `combine_left_number`, `combine_left_x`, `combine_right`, `combine_terms`, `combine_variable_term`, `common_denominator`, `confirm_coefficient_one`, `confirm_coefficient_one_N`, `multiply_by_reciprocal`, `sign_flip_check_constant`, `sign_flip_check_constant_N`, `sign_flip_check_variable`, `sq_combine_constant`, `sq_confirm_coefficient_one`, `sq_split`.

## 3. Steps added since the review began

The Australian method, factoring trinomials and common factors were built after the review documents. These are first drafts.

| Step type | Question | Action | Reason (behind Why?) |
|---|---|---|---|
| `aus_multiply` | Multiply the first and last numbers. What is 6 · 3? | Multiply the first and last numbers | The two numbers you need multiply to this. |
| `aus_setup` | Put 6x in front of each number, all over 6. Which setup is right? | Put 6x in front of each, over 6. | The extra 6 gets divided out at the end. |
| `aus_gcf_1, aus_gcf_2` | What is the GCF of 6x and 2? | 2 is the greatest common factor. | none |
| `aus_divide_1, aus_divide_2` | What is (6x + 2)/2? | Divide each term by 2. | none |
| `aus_multiply_gcfs` | Multiply the numbers in front. What is 2 · 3? | Multiply the numbers in front. | none |
| `aus_divide_a` | What is 6 ÷ 6? | A number divided by itself is 1. | none |
| `gcf_power` | What is the greatest power of x that goes into x³, x² and x? | x is the greatest common power. | none |
| `factor_zero_product_gcf` | Which two equations does 2x(2x² + 7x + 6) = 0 make? | Set each factor equal to 0 | A product is 0 only when one of its factors is 0. |
| `zero_power_root` | x² = 0. What is x? | Only 0 times itself is 0. | none |

## 4. Red explanations I shortened

The red card has more room than an action, so only the longest ones changed. They are already changed in `2c-red-explanations.md`.

| Mistake label | Before | Now |
|---|---|---|
| `added_instead_of_multiplied` | Multiply the top by 4, the same as the bottom. Adding changes the value. | Multiply the top by 4, the same as the bottom. |
| `adds_instead_of_multiplies` | A proportion uses multiplication. Adding across does not keep the ratios equal. | A proportion uses multiplication, not addition. |
| `changed_only_the_denominator` | Changing only the bottom changes the value. Multiply the top by 4 too. | Multiply the top by 4 too. |
| `confuses_additive_and_multiplicative_inverse` | Do the same thing to both sides, or the equation is no longer balanced. | Do the same thing to both sides. |
| `confuses_additive_and_multiplicative_inverse` | Dividing by −5/1 is the same as multiplying by −1/5. That does not make 1. | Dividing by −5/1 does not make 1. Multiply. |
| `confuses_no_solution_with_all_reals` | An absolute value is 0 or more, so it is always greater than −9. Every number works. | An absolute value is always greater than −9. |
| `confuses_reciprocal_operation` | Dividing by 5/9 is the same as multiplying by 9/5. That does not make 1. | Dividing by 5/9 does not make 1. Multiply. |
| `flips_identity_and_contradiction` | 1 = 16 is never true. Infinite solutions needs a true statement, like 3 = 3. | 1 = 16 is never true, so nothing works. |
| `misplaced_number` | 100 is already in the proportion. Use a letter for the number you don't know. | Use a letter for the number you don't know. |
| `misreads_inequality_direction` | The second symbol points the wrong way. Keep it as written: x + 3 < 2. | Keep the second symbol as written: x + 3 < 2. |
| `multiplied_whole_number_by_numerator` | Multiply the whole number by the denominator, not the numerator: 2 · 5 + 2. | Multiply by the denominator: 2 · 5 + 2. |
| `one_side_only` | Do the same thing to both sides, or the equation is no longer balanced. | Do the same thing to both sides. |
| `squares_instead_of_root` | That is 64 squared. A square root asks what number times itself is 64. | That is 64 squared. What times itself is 64? |
