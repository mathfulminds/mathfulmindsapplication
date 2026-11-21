# 2a. Step types: choice or calculation

**For your review. Nothing has been built from this.** Correct any label you disagree with.

- **Choice:** the student decides what to do. Gets an action and a reason.
- **Calculation:** the student computes something. Gets one short phrase and no reason.

There are **140 step types** in the code today: 66 labeled Choice, 74 labeled Calculation. A step type that ends in "_N" is a numbered repeat (second equation, second term, and so on). Each example is a real question the app produced, shown with today's wording.

**25 are marked "please check".** These are steps where the student is not choosing an operation and not computing: recognizing something ("Which two equations does |2x + 9| = 9 make?"), setting something up (the percent proportion), or reading a graph. I labeled them Choice so they keep a reason behind Why?, but they are your call.

| # | Step type | Where | Example question (today's wording) | Correct answer | Label |
|---|---|---|---|---|---|
| 1 | `abs_all_real_numbers` | absoluteValueInequalities | Which numbers make \|2x + 5\| ≥ −9 true? | Every number − an absolute value is never negative, so it's always bigger | Choice (please check) |
| 2 | `abs_cancel_constant` | absoluteValue, absoluteValueInequalities | What is −7 + 7? | 0 | Calculation |
| 3 | `abs_combine_constant` | absoluteValue, absoluteValueInequalities | What is 11 + 7? | 18 | Calculation |
| 4 | `abs_compute_value` | absoluteValue, absoluteValueInequalities | 18 ÷ 2 = ? What is \|x − 2\| equal to? | 9 | Calculation |
| 5 | `abs_confirm_coefficient_one` | absoluteValue, absoluteValueInequalities | What is 2 ÷ 2? | 1 | Calculation |
| 6 | `abs_eliminate_coefficient` | absoluteValue, absoluteValueInequalities | What undoes multiplying \|x − 2\| by 2? | Dividing both sides by 2 | Choice |
| 7 | `abs_flip_check_coefficient` | absoluteValueInequalities | Does the inequality sign flip here? (dividing both sides by 4) | No, the sign stays the same | Choice |
| 8 | `abs_flip_check_constant` | absoluteValueInequalities | Does the inequality sign flip here? | No, the sign stays the same | Choice |
| 9 | `abs_goal_constant` | absoluteValue, absoluteValueInequalities | First, get the absolute value by itself. What undoes the −7? | Adding 7 to both sides | Choice |
| 10 | `abs_negative` | absoluteValue | Can an absolute value equal −9? | No − an absolute value is a distance, so it's never negative | Choice (please check) |
| 11 | `abs_no_solution` | absoluteValueInequalities | Can an absolute value be less than −1? | No − an absolute value is a distance, so it's never negative | Choice (please check) |
| 12 | `abs_split` | absoluteValue, absoluteValueInequalities | Absolute value is the distance from 0. Which two equations does \|2x + 9\| = 9 make? | 2x + 9 = 9 or 2x + 9 = −9 | Choice (please check) |
| 13 | `add_or_subtract` | systemsElimination | Should we add or subtract the two equations to eliminate y? | Add the equations | Choice |
| 14 | `answer_as_decimal` | decimalPercent | Now write 255/4 as a decimal. | 63.75 | Calculation |
| 15 | `back_substitute` | systemsSubstitution, systemsSubstitutionHorizontal | We know y = −1. What is −9 × −1? | 9 | Calculation |
| 16 | `back_substitute_compute` | systemsSubstitution, systemsSubstitutionHorizontal | What is 1 + 9? | x = 10 | Calculation |
| 17 | `bottoms_up` | quadraticsSetup, quadraticsSlipSlide | Bottoms slide: the bottom number of a fraction that's left slides to the front of the x. What does it become? | (3x + 2)(x + 3) | Choice (please check) |
| 18 | `cancel_constant` | 30 skill files | What is 9 − 9? | 0 | Calculation |
| 19 | `cancel_constant_N` | 7 skill files | What is 9 − 9? | 0 | Calculation |
| 20 | `cancel_term` | literalEquations | What is 3y − 3y? | 0 | Calculation |
| 21 | `cancel_term_N` | literalEquations | What is c − c? | 0 | Calculation |
| 22 | `cancel_variable_term` | 6 skill files | What is 5x − 5x? | 0 | Calculation |
| 23 | `canonicalize_orientation` | 7 skill files | −6 < x has the variable on the right. The goal is to get the variable on the left. Do we flip the sign when we swap sides? | Yes − the symbol flips when you swap sides | Choice |
| 24 | `choose_back_substitute` | systemsSubstitution, systemsSubstitutionHorizontal | We know y = −1. What should we substitute this into? | The isolated equation (x = ...) | Choice |
| 25 | `choose_isolate` | systemsSubstitution, systemsSubstitutionHorizontal | Which variable is easiest to isolate? | x in Equation 2 | Choice |
| 26 | `choose_substitute` | systemsSubstitution, systemsSubstitutionHorizontal | We know x = 1 − 9y. What should we substitute this into? | Equation 1, in place of x | Choice |
| 27 | `choose_substitute_equation` | systemsElimination | We know x = −2. Which equation is simpler to substitute it into? | Equation 2: −6x + 2y = 32 | Choice |
| 28 | `choose_variable` | systemsElimination | Which variable is easier to eliminate here? | y | Choice |
| 29 | `clear_fraction` | literalEquations | The C term is multiplied by 9/5. What undoes multiplying by 9/5? | Multiplying both sides by 5/9 | Choice |
| 30 | `clear_left_N` | linearGeneral, nonIntegerSolutions, nonIntegerSolutionsInequalities | Distribute the 5 to each term. What is 5 × 8/5x? | 8x | Calculation |
| 31 | `clear_right_N` | linearGeneral, nonIntegerSolutions, nonIntegerSolutionsInequalities | Multiply by 5. What is 5 × 20? | 100 | Calculation |
| 32 | `combine_constant` | 28 skill files | What is 9 − 9? | 0 | Calculation |
| 33 | `combine_constant_N` | 7 skill files | What is −9 − 9? | −18 | Calculation |
| 34 | `combine_constants` | distributeNegative | Combine the numbers on the same side. What is 11 + 8? | 19 | Calculation |
| 35 | `combine_left` | multiStepEquationsNoParentheses, multiStepEquationsWithParentheses | Combine the like terms on the left side. What is −8 + 12? | 4 | Calculation |
| 36 | `combine_left_number` | linearGeneral | Combine the like terms on the left side. What is 15 − 22? | −7 | Calculation |
| 37 | `combine_left_x` | linearGeneral | Combine the like terms on the left side. What is 3x + 5x? | 8x | Calculation |
| 38 | `combine_like_terms` | combiningExpressions, combiningLikeTerms | Now combine each set of like terms. Combine the circled terms: what is −9x³ − 2x³ − x³? | −12x³ | Calculation |
| 39 | `combine_like_terms_N` | combiningExpressions | Combine the terms in triangles: what is −2x² + 6x²? | +4x² | Calculation |
| 40 | `combine_rhs` | systemsElimination | What is −38 + 32? | −6 | Calculation |
| 41 | `combine_right` | multiStepEquationsNoParentheses, multiStepEquationsWithParentheses | Combine the like terms on the right side. What is −4x − 2x? | −6x | Calculation |
| 42 | `combine_side` | literalEquations | What does the right side become? | 12 − 3y | Calculation (please check) |
| 43 | `combine_side_N` | literalEquations | What does the left side become? | P − b − c | Calculation (please check) |
| 44 | `combine_terms` | systemsSubstitution, systemsSubstitutionHorizontal | 36y and 7y are like terms. What is 36y + 7y? | 43y | Calculation |
| 45 | `combine_variable_term` | 5 skill files | What is 4x − 5x? | −x | Calculation |
| 46 | `combine_xterms` | systemsElimination | What is 9x + (−6x)? | 3x | Calculation |
| 47 | `combine_yterms` | systemsElimination | What is −2y + 2y? | 0 | Calculation |
| 48 | `common_denominator` | oneStepRational | To subtract these fractions, they need a common denominator. What is the least common denominator of 3 and 4? | 12 | Calculation |
| 49 | `compute_root` | squareCubeRoots | What is ∛(−27)? | −3 | Calculation |
| 50 | `compute_value` | 31 skill files | 0 ÷ 2 = ? What is the value of x? | 0 | Calculation |
| 51 | `compute_value_N` | 6 skill files | −18 ÷ 2 = ? What is the value of x? | −9 | Calculation |
| 52 | `confirm_coefficient_one` | 31 skill files | What is 2 ÷ 2? | 1 | Calculation |
| 53 | `confirm_coefficient_one_N` | 6 skill files | What is 2 ÷ 2? | 1 | Calculation |
| 54 | `count_roots` | squareCubeRoots | How many numbers can you square to get 64? | Two: 8 and −8 | Choice (please check) |
| 55 | `cross_multiply` | decimalPercent, proportions | How do you start solving this proportion? | Cross multiply: x · 100 = 30 · 120 | Choice |
| 56 | `distribute_constant` | systemsSubstitution, systemsSubstitutionHorizontal | To clear the parentheses, we need to distribute the −4. What is −4 × 1? | −4 | Calculation |
| 57 | `distribute_first_term` | distributeNegative, parenthesesEquations, parenthesesInequalities | A minus sign in front of parentheses means multiply by −1. What is −1 × 3x? | −3x | Calculation |
| 58 | `distribute_left_N_first` | linearGeneral | Distribute on the left side. What is 5 × x? | 5x | Calculation |
| 59 | `distribute_left_N_second` | linearGeneral | Distribute on the left side. What is 5 × 3? | +15 | Calculation |
| 60 | `distribute_left_first_term` | multiStepEquationsWithParentheses | Distribute on the left side. What is 7 × x? | 7x | Calculation |
| 61 | `distribute_left_second_term` | multiStepEquationsWithParentheses | Distribute on the left side. What is 7 × −11? | − 77 | Calculation |
| 62 | `distribute_right_N_first` | linearGeneral | Distribute on the right side. What is 3 × x? | 3x | Calculation |
| 63 | `distribute_right_N_second` | linearGeneral | Distribute on the right side. What is 3 × (−1)? | −3 | Calculation |
| 64 | `distribute_right_first_term` | multiStepEquationsWithParentheses | Distribute on the right side. What is −3 × 2x? | −6x | Calculation |
| 65 | `distribute_right_second_term` | multiStepEquationsWithParentheses | Distribute on the right side. What is −3 × 4? | − 12 | Calculation |
| 66 | `distribute_second_term` | distributeNegative, parenthesesEquations, parenthesesInequalities | What is −1 × 9? | − 9 | Calculation |
| 67 | `distribute_variable` | systemsSubstitution, systemsSubstitutionHorizontal | To clear the parentheses, we need to distribute the −4. What is −4 × (−9y)? | 36y | Calculation |
| 68 | `eliminate_coefficient` | 29 skill files | What undoes multiplying x by 2? | Dividing both sides by 2 | Choice |
| 69 | `eliminate_coefficient_N` | 6 skill files | What undoes multiplying x by 2? | Dividing both sides by 2 | Choice |
| 70 | `factor_pairs` | quadraticsFactoring, quadraticsSetup, quadraticsSlipSlide | What are the factor pairs of 18? | 1 and 18, 2 and 9, 3 and 6 | Calculation |
| 71 | `factor_pick_pair` | quadraticsFactoring, quadraticsSetup, quadraticsSlipSlide | Of these factor pairs, which one multiplies to −18 and adds to give 7? (Each number can be positive or negative.) | 2 and 9 | Choice (please check) |
| 72 | `factor_signs` | quadraticsFactoring, quadraticsSetup, quadraticsSlipSlide | The two numbers have to multiply to −18 and add to 7. Which signs make that work? | (x + 9)(x − 2) | Choice (please check) |
| 73 | `factor_zero_product` | quadraticsFactoring, quadraticsSetup, quadraticsSlipSlide | If two factors multiply to 0, one of them has to be 0. Which two equations does (x + 9)(x − 2) = 0 make? | x + 9 = 0 or x − 2 = 0 | Choice (please check) |
| 74 | `final_answer` | systemsElimination, systemsSubstitution, systemsSubstitutionHorizontal | What is the solution to the system? | (−2, 10) | Calculation |
| 75 | `find_lcd` | linearGeneral, nonIntegerSolutions, nonIntegerSolutionsInequalities | Let's clear the fraction first. Which number can every term be multiplied by so that the denominator 5 cancels? | 5 | Calculation |
| 76 | `gcf_cancel` | quadraticsSetup | What is 3 ÷ 3? | 1 | Calculation |
| 77 | `gcf_divide` | quadraticsSetup | What undoes multiplying by 3? | Dividing both sides by 3 | Choice |
| 78 | `gcf_divide_term` | quadraticsSetup | What is 3x² ÷ 3? | x² | Calculation |
| 79 | `gcf_divide_term_N` | quadraticsSetup | What is 30x ÷ 3? | 10x | Calculation |
| 80 | `gcf_number` | quadraticsSetup | Before factoring, check for a GCF. What is the greatest number that goes into 3, 30, and 27? | 3 | Calculation |
| 81 | `gcf_x` | quadraticsSetup | There's no number on its own, so every term has an x in it. What is the GCF of x² and 8x? | x | Calculation |
| 82 | `goal_constant` | linearGeneral, nonIntegerSolutions, nonIntegerSolutionsInequalities | Let's move the constant to the right side. What undoes +20? | Subtracting 20 from both sides | Choice |
| 83 | `goal_constant_right` | 4 skill files | Let's move the constant to the right side. What undoes −7? | Adding 7 to both sides | Choice |
| 84 | `goal_eliminate_constant` | 26 skill files | Start with the first equation, 2x + 9 = 9. What undoes the +9? | Subtracting 9 from both sides | Choice |
| 85 | `goal_eliminate_constant_N` | 7 skill files | Now the second equation, 2x + 9 = −9. What undoes the +9? | Subtracting 9 from both sides | Choice |
| 86 | `goal_move_term` | literalEquations | What undoes +3y? | Subtracting 3y from both sides | Choice |
| 87 | `goal_move_term_N` | literalEquations | What undoes +c? | Subtracting c from both sides | Choice |
| 88 | `goal_root` | squareCubeRoots | What undoes cubing x? | Taking the cube root of both sides | Choice |
| 89 | `goal_variable_left` | 5 skill files | Let's move the variable to the left side. What undoes +5x? | Subtracting 5x from both sides | Choice |
| 90 | `goal_variable_term` | variablesBothSidesInfiniteOrNoSolutions | Start with the variable. What undoes +7x? | Subtracting 7x from both sides | Choice |
| 91 | `graph_solution` | 9 skill files | Which number line shows x ≤ 0 and x ≥ −9? | (number line: closed circle at −9, closed circle at 0, shaded between them) | Choice (please check) |
| 92 | `identify_term` | literalEquations | We're solving for x. Which term has the x in it? | 2x | Choice (please check) |
| 93 | `improper_N` | linearGeneral | Let's rewrite the mixed number as an improper fraction first. What is 1 3/5 as an improper fraction? | 8/5 | Calculation |
| 94 | `interpret_result` | variablesBothSidesInfiniteOrNoSolutions | The equation simplifies to 1 = 16. What does this tell us about the solution? | No solution | Choice (please check) |
| 95 | `isolate_compute` | systemsSubstitution, systemsSubstitutionHorizontal | What is the fully simplified equation? | x = 1 − 9y | Calculation |
| 96 | `isolate_divide` | systemsSubstitution, systemsSubstitutionHorizontal | What do we divide both sides by to isolate x? | −1 | Choice |
| 97 | `isolate_move_term` | systemsSubstitution, systemsSubstitutionHorizontal | What operation removes −9y from the left side of Equation 2? | Adding 9y to both sides | Choice |
| 98 | `mark_like_terms` | combiningExpressions | Let's start with −9x³. Are there any other terms that need to be circled? | Yes: −2x³ and −x³ | Choice (please check) |
| 99 | `mark_like_terms_N` | combiningExpressions | Next, let's box in −9x. Are there any other terms that need to be boxed in? | No, it's the only one | Choice (please check) |
| 100 | `multiply_by_reciprocal` | fractionalCoefficients, fractionalCoefficientsInequalities, oneStepRational | What operation isolates x when its coefficient is −1/5? | Multiplying both sides by −5/1 | Choice |
| 101 | `multiply_eqN_choose` | systemsElimination | What should you multiply Equation 1 by to eliminate y? | 1 | Choice |
| 102 | `multiply_eqN_rhs` | systemsElimination | What is 1 × −38? | −38 | Calculation |
| 103 | `multiply_eqN_xterm` | systemsElimination | What is 1 × 9x? | 9x | Calculation |
| 104 | `multiply_eqN_yterm` | systemsElimination | What is 1 × −2y? | −2y | Calculation |
| 105 | `multiply_left` | decimalPercent, proportions | What is x · 100? | 100x | Calculation |
| 106 | `multiply_right` | decimalPercent, proportions | What is 30 · 120? | 3600 | Calculation |
| 107 | `place_N` | decimalPercent | We are going to solve this using is/of = %/100 as a proportion. What number goes on the bottom right? | 100 | Choice (please check) |
| 108 | `place_bl` | decimalPercent | The word "of" pairs with 30. Where should 30 go in the equation? | Bottom left | Choice (please check) |
| 109 | `place_tl` | decimalPercent | The word "is" pairs with 18. Where should 18 go in the equation? | Top left | Choice (please check) |
| 110 | `place_tr` | decimalPercent | The 120 is next to the % symbol. Where should 120 go in the equation? | Top right | Choice (please check) |
| 111 | `place_variable` | decimalPercent | Since we don't know the number in our answer, what can we use? | A variable, x | Choice (please check) |
| 112 | `rewrite_first_fraction` | oneStepRational | What is 5/3 written with a denominator of 12? | 20/12 | Calculation |
| 113 | `rewrite_second_fraction` | oneStepRational | What is 3/4 written with a denominator of 12? | 9/12 | Calculation |
| 114 | `setup_move_goal` | quadraticsSetup | To factor, one side has to be 0, so each term on the right moves to the left. To move the 27, what do we do to both sides? | Subtracting 27 from both sides | Choice |
| 115 | `setup_move_goal_N` | quadraticsSetup | To move the −4, what do we do to both sides? | Adding 4 to both sides | Choice |
| 116 | `sign_flip_check` | oneStepInequalities | Does the inequality sign flip here? (multiplying both sides by 9) | No, the sign stays the same | Choice |
| 117 | `sign_flip_check_coefficient` | 8 skill files | Does the inequality sign flip here? (dividing both sides by 2) | No, the sign stays the same | Choice |
| 118 | `sign_flip_check_coefficient_N` | absoluteValueInequalities, compoundInequalities | Does the inequality sign flip here? (dividing both sides by 2) | No, the sign stays the same | Choice |
| 119 | `sign_flip_check_combine` | linearGeneral | Does the inequality sign flip here? (combining like terms) | No, the sign stays the same | Choice |
| 120 | `sign_flip_check_constant` | 8 skill files | Does the inequality sign flip here? | No, the sign stays the same | Choice |
| 121 | `sign_flip_check_constant_N` | absoluteValueInequalities, compoundInequalities | Does the inequality sign flip here? | No, the sign stays the same | Choice |
| 122 | `sign_flip_check_distribute` | linearGeneral | Does the inequality sign flip here? (distributing) | No, the sign stays the same | Choice |
| 123 | `sign_flip_check_lcd` | nonIntegerSolutionsInequalities | Does the inequality sign flip here? (multiplying both sides by 2) | No, the sign stays the same | Choice |
| 124 | `sign_flip_check_variable` | linearGeneral, variablesBothSidesInequalities | Does the inequality sign flip here? | No, the sign stays the same | Choice |
| 125 | `simplify` | literalEquations | Every term divides evenly by −2. What is (8 − 4x)/−2 simplified? | 2x − 4 | Calculation |
| 126 | `slide_divide` | quadraticsSetup, quadraticsSlipSlide | Now slide the 3 back: divide both numbers by 3. Which is right? | (x + 2/3)(x + 9/3) | Choice (please check) |
| 127 | `slide_reduce` | quadraticsSetup, quadraticsSlipSlide | Reduce the fractions. What does it become? | (x + 2/3)(x + 3) | Calculation |
| 128 | `slip_multiply` | quadraticsSetup, quadraticsSlipSlide | We're going to use the slip and slide method. What is 3 × 6? | 18 | Calculation |
| 129 | `split_inequality` | compoundInequalities | Let's split −3 < x + 3 < 2 into two inequalities and solve each one. Which two inequalities is it made of? | −3 < x + 3 and x + 3 < 2 | Choice (please check) |
| 130 | `sq_cancel_constant` | quadraticsSquareRoots | What is 5 − 5? | 0 | Calculation |
| 131 | `sq_combine_constant` | quadraticsSquareRoots | What is 329 − 5? | 324 | Calculation |
| 132 | `sq_compute_value` | quadraticsSquareRoots | 324 ÷ 4 = ? What is (x − 1)² equal to? | 81 | Calculation |
| 133 | `sq_confirm_coefficient_one` | quadraticsSquareRoots | What is 4 ÷ 4? | 1 | Calculation |
| 134 | `sq_count_roots` | quadraticsSquareRoots | How many numbers can you square to get 81? | Two: 9 and −9 | Choice (please check) |
| 135 | `sq_eliminate_coefficient` | quadraticsSquareRoots | What undoes multiplying (x − 1)² by 4? | Dividing both sides by 4 | Choice |
| 136 | `sq_goal_constant` | quadraticsSquareRoots | First, get the square by itself. What undoes the +5? | Subtracting 5 from both sides | Choice |
| 137 | `sq_goal_root` | quadraticsSquareRoots | What undoes squaring (x − 1)? | Taking the square root of both sides | Choice |
| 138 | `sq_split` | quadraticsSquareRoots | So x − 1 = ±√81. Which two equations does that make? | x − 1 = 9 or x − 1 = −9 | Choice (please check) |
| 139 | `substitute` | systemsElimination | Substitute x = −2 into Equation 2. What is −6 × −2? | 12 | Calculation |
| 140 | `write_x_first` | nonIntegerSolutions, nonIntegerSolutionsInequalities | Nothing combines, but let's write each side with the x term first. What does the equation become? | 88x + 176 = 32 | Calculation |
