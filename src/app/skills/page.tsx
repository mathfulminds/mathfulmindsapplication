import Link from 'next/link'

interface Skill {
  title: string
  description: string
  href: string
}

interface SkillGroup {
  label: string
  color: string
  skills: Skill[]
}

const groups: SkillGroup[] = [
  {
    label: 'Expressions',
    color: 'var(--purple, #7b4fb3)',
    skills: [
      { title: 'Combining Like Terms', description: 'Mark each set of like terms with a shape, then combine them: 3a \u2212 4 + 5b \u2212 1 + 7a \u2212 b.', href: '/solve/combining-like-terms-expressions' },
    ],
  },
  {
    label: 'Equations',
    color: 'var(--blue)',
    skills: [
      { title: 'One-Step Equations', description: 'Undo a single operation to isolate the variable.', href: '/solve/one-step-equations' },
      { title: 'One-Step Equations with Fractions & Decimals', description: 'Undo a single operation when the numbers are fractions or decimals.', href: '/solve/one-step-fractions-decimals' },
      { title: 'Two-Step Equations', description: 'Undo two operations, one at a time.', href: '/solve/two-step-equations' },
      { title: 'Decimal & Percent Equations', description: 'Solve equations with decimals, and turn percents into decimals.', href: '/solve/decimal-percent-equations' },
      { title: 'Proportions', description: 'Cross multiply to find the missing number in two equal ratios.', href: '/solve/proportions' },
      { title: 'Equations with Parentheses', description: 'Distribute first, then solve.', href: '/solve/parentheses-equations' },
      { title: 'Distributing a Negative', description: 'Distribute a minus sign in front of parentheses, then solve.', href: '/solve/distributing-a-negative' },
      { title: 'Fractional Coefficients', description: 'Solve equations where the variable has a fractional coefficient.', href: '/solve/fractional-coefficients' },
      { title: 'Equations with Fractions', description: 'Solve without a calculator by clearing the denominators, or keep the fractions and use a calculator.', href: '/solve/clearing-fractions' },
      { title: 'Non-Integer Solutions', description: 'Practice equations whose answers aren\u2019t whole numbers.', href: '/solve/non-integer-solutions' },
      { title: 'Combining Like Terms', description: 'Combine like terms on one side before isolating the variable.', href: '/solve/combining-like-terms' },
      { title: 'Variables on Both Sides', description: 'Collect the variable terms before isolating it.', href: '/solve/variables-both-sides' },
      { title: 'Variables Both Sides Infinite or No Solutions', description: 'Recognize when an equation has no solution or infinitely many.', href: '/solve/variables-both-sides-infinite-or-no-solutions' },
      { title: 'Multi-Step Equations (No Parentheses)', description: 'Combine like terms on either side, then solve.', href: '/solve/multi-step-equations-no-parentheses' },
      { title: 'Multi-Step Equations (With Parentheses)', description: 'Distribute and combine like terms on either side, then solve.', href: '/solve/multi-step-equations-with-parentheses' },
      { title: 'Literal Equations', description: 'Solve a formula for any one of its letters.', href: '/solve/literal-equations' },
      { title: 'Square & Cube Roots', description: 'Solve x\u00b2 = 49 and x\u00b3 = -8 by taking a root of both sides.', href: '/solve/square-and-cube-roots' },
      { title: 'Absolute Value Equations', description: 'Split |x \u2212 3| = 5 into two equations and solve both.', href: '/solve/absolute-value-equations' },
    ],
  },
  {
    label: 'Inequalities',
    color: 'var(--coral)',
    skills: [
      { title: 'One-Step Inequalities', description: 'Undo a single operation, watching for sign flips.', href: '/solve/one-step-inequalities' },
      { title: 'Two-Step Inequalities', description: 'Undo two operations to isolate the variable.', href: '/solve/two-step-inequalities' },
      { title: 'Inequalities with Parentheses', description: 'Distribute first, then solve the inequality.', href: '/solve/parentheses-inequalities' },
      { title: 'Variables on Both Sides', description: 'Collect the variable terms on one side, watching for sign flips.', href: '/solve/variables-both-sides-inequalities' },
      { title: 'Multi-Step Inequalities', description: 'Distribute and combine like terms, then solve and graph the inequality.', href: '/solve/multi-step-inequalities' },
      { title: 'Fractional Coefficients', description: 'Solve inequalities where the variable has a fractional coefficient.', href: '/solve/fractional-coefficients-inequalities' },
      { title: 'Non-Integer Inequalities', description: 'Practice inequalities whose answers aren\u2019t whole numbers.', href: '/solve/non-integer-inequalities' },
      { title: 'Compound Inequalities', description: 'Solve \u201cand\u201d and \u201cor\u201d inequalities and graph both endpoints.', href: '/solve/compound-inequalities' },
      { title: 'Absolute Value Inequalities', description: 'Split |x \u2212 3| < 5 into two inequalities, solve both, and graph.', href: '/solve/absolute-value-inequalities' },
    ],
  },
  {
    label: 'Systems of Equations',
    color: 'var(--green)',
    skills: [
      { title: 'Substitution', description: 'Isolate a variable in one equation, then substitute it into the other.', href: '/solve/systems-substitution' },
      { title: 'Elimination', description: 'Scale and combine equations to cancel out a variable.', href: '/solve/systems-elimination' },
    ],
  },
  {
    label: 'Graphing',
    color: 'var(--ink-soft)',
    skills: [
      { title: 'Graphing Points', description: 'Plot points from a list, a table, a story, or inputs and outputs, then check them.', href: '/solve/graphing-points' },
      { title: 'Slope', description: 'Find the slope from a graph, two points, a table, or a word problem.', href: '/solve/slope' },
      { title: 'Graphing Lines', description: 'Graph y = mx + b from the y-intercept and the slope, including flat and vertical lines.', href: '/solve/graphing-lines' },
    ],
  },
  {
    label: 'Quadratics',
    color: 'var(--gold)',
    skills: [
      { title: 'Quadratics by Square Roots', description: 'Solve (x \u2212 3)\u00b2 = 16 by taking the square root of both sides.', href: '/solve/quadratics-square-roots' },
      { title: 'Quadratics by Factoring', description: 'Factor x\u00b2 + 4x \u2212 12 = 0 with the factor pairs of 12, then solve both factors.', href: '/solve/quadratics-factoring' },
      { title: 'Quadratics by Factoring (ax\u00b2 + bx + c)', description: 'Factor 2x\u00b2 + 7x + 3 = 0 by slip and slide or the Australian method, then solve both factors.', href: '/solve/quadratics' },
      { title: 'Factoring Trinomials (ax\u00b2 + bx + c)', description: 'Factor 2x\u00b2 + 7x + 3 by slip and slide or the Australian method. Nothing to solve.', href: '/solve/factoring-trinomials' },
    ],
  },
]

export default function SkillsPage() {
  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '48px 24px 80px' }}>
      <h1
        style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 700,
          fontSize: 30,
          marginBottom: 8,
        }}
      >
        Skills
      </h1>
      <p style={{ color: 'var(--ink-soft)', fontSize: 15, marginBottom: 40 }}>
        Pick a skill to start practicing. Every problem is randomly generated, so you can
        practice as many as you like.
      </p>

      {groups.map((group) => (
        <section key={group.label} style={{ marginBottom: 40 }}>
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: 20,
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <span
              aria-hidden="true"
              style={{
                display: 'inline-block',
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: group.color,
              }}
            />
            {group.label}
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
              gap: 16,
            }}
          >
            {group.skills.map((skill) => (
              <Link
                key={skill.href}
                href={skill.href}
                style={{
                  textDecoration: 'none',
                  color: 'inherit',
                  background: 'var(--card)',
                  border: '1px solid var(--line)',
                  borderRadius: 14,
                  padding: '22px 18px',
                  borderTop: `3px solid ${group.color}`,
                  display: 'block',
                  transition: 'transform 0.12s ease, box-shadow 0.12s ease',
                }}
              >
                <h3
                  style={{
                    margin: '0 0 6px',
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: 17,
                  }}
                >
                  {skill.title}
                </h3>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-soft)', lineHeight: 1.5 }}>
                  {skill.description}
                </p>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
