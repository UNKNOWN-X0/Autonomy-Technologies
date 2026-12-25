# Chapter 6 · Matrices practice

Practice notes for the draft page. Section labels refer to [Matrices](../maths/ch6-matrices.html).

## Level 1: Use the rule

### L1.1 (§6.1)
**Question:** Solve 4x + y = 13, 2x − y = 5. Give (x,y).
**Hint 1:** Equivalent row operations preserve the solution set.
**Hint 2:** Add the equations to eliminate y.
**Answer:** (3,1). `accept: (3,1)`
**Worked solution:**
1. Add equations: 6x=18 (add the equations).
2. Thus x=3 (divide by the nonzero coefficient).
3. Substitute into the first equation: y=1 (back-substitution).
4. **Check:** 12+1=13 and 6−1=5 (substitute in both original equations).
**Misconception targeted:** Adding coefficients but forgetting to add the right-hand sides.

### L1.2 (§6.2)
**Question:** For A=[[2,−1,4],[0,3,5]], give its size and a23.
**Hint 1:** A size is rows by columns; aij is row i, column j.
**Hint 2:** Count across and down, then read row 2 column 3.
**Answer:** 2×3; 5. `accept: 2x3; 5`
**Worked solution:**
1. A has two rows and three columns (matrix size convention).
2. Row 2 column 3 contains 5 (entry indexing).
3. **Check:** the requested entry is the last of the second row, which is 5 (read by row then column).
**Misconception targeted:** Reversing row and column counts or indices.

### L1.3 (§6.3)
**Question:** Compute [[1,2],[−3,0]][[2],[4]]. Give the resulting column entries.
**Hint 1:** A product entry is a row dotted with a column.
**Hint 2:** Form two sums, one from each row against (2,4).
**Answer:** [10,−6]. `accept: 10, -6`
**Worked solution:**
1. First entry: 1·2+2·4=10 (row-column product).
2. Second entry: −3·2+0·4=−6 (row-column product).
3. **Check:** the output has 2 rows and 1 column, matching the outer dimensions (product dimensions).
**Misconception targeted:** Multiplying entries in matching positions instead of taking row-column sums.

### L1.4 (§6.4)
**Question:** What is the rank of [[1,2,0],[0,1,3],[0,0,0]]?
**Hint 1:** Rank is the number of pivot rows in echelon form.
**Hint 2:** Count the nonzero rows.
**Answer:** 2. `accept: 2`
**Worked solution:**
1. The first two rows have leading nonzero entries and the third is zero (pivot definition).
2. There are two pivots (rank theorem).
3. **Check:** the two pivot columns are independent and the zero row adds none (pivot count).
**Misconception targeted:** Counting columns or total entries instead of pivots.

### L1.5 (§6.5)
**Question:** Give the inverse of [[1,2],[3,7]].
**Hint 1:** For [[a,b],[c,d]], inverse is (ad−bc)⁻¹[[d,−b],[−c,a]].
**Hint 2:** Find the determinant, then swap diagonal entries and negate the others.
**Answer:** [[7,−2],[−3,1]]. `accept: 7,-2,-3,1`
**Worked solution:**
1. Determinant is 7−6=1 (2×2 determinant).
2. Apply the adjugate pattern (inverse formula): [[7,−2],[−3,1]].
3. **Check:** multiplication by the original gives [[1,0],[0,1]] (inverse identity).
**Misconception targeted:** Negating the diagonal entries rather than the off-diagonal entries.

### L1.6 (§6.6)
**Question:** Find det [[−2,5],[3,4]].
**Hint 1:** The determinant is ad−bc.
**Hint 2:** Multiply the main diagonal and subtract the other diagonal product.
**Answer:** −23. `accept: -23`
**Worked solution:**
1. Compute (−2)·4−5·3 (2×2 determinant rule).
2. −8−15=−23 (signed arithmetic).
3. **Check:** the opposite diagonal contributes a positive 15 before subtraction, so the determinant is below −8 (sign check).
**Misconception targeted:** Adding the diagonal products or losing the negative sign.

### L1.7 (§6.7)
**Question:** For 2x+3y=7 and x−2y=−4, find x by Cramer’s rule.
**Hint 1:** Replace column 1 by the right-hand side and divide its determinant by det A.
**Hint 2:** Evaluate determinants of [[7,3],[−4,−2]] and [[2,3],[1,−2]].
**Answer:** 2/7. `accept: 2/7`
**Worked solution:**
1. det A=2(−2)−3=−7 (determinant).
2. Replaced-column determinant is 7(−2)−3(−4)=−2 (Cramer numerator).
3. x=(−2)/(−7)=2/7 (Cramer’s rule).
4. **Check:** the solution has y=15/7 from the second equation, and 2(2/7)+3(13/7)=7 (substitution).
**Misconception targeted:** Replacing a row instead of the column for the unknown.

### L1.8 (§6.3)
**Question:** A plane map uses T=[[0,−1],[1,0]]. What is T(3,−2)?
**Hint 1:** Matrix multiplication gives the transformed coordinates.
**Hint 2:** Take row dot products with the coordinate column.
**Answer:** (2,3). `accept: 2,3`
**Worked solution:**
1. First coordinate is 0·3+(−1)(−2)=2 (row-column product).
2. Second is 1·3+0·(−2)=3 (row-column product).
3. **Check:** T is a quarter-turn anticlockwise, sending right/down to right/up (rotation interpretation).
**Misconception targeted:** Applying the matrix rows as columns and reversing the turn.

## Level 2: Work it out

### L2.1 (§6.1, §6.4) — proof
**Question:** Prove that elementary row operations preserve the solution set of a linear system.
**Hint 1:** Each operation is reversible.
**Hint 2:** Show both implications by applying the operation and its inverse.
**Answer:** The solution sets are identical.
**Worked solution:**
1. A row swap merely reorders equations, so satisfaction is unchanged (equivalence).
2. Scaling an equation by nonzero c preserves its zero/equality condition, and scaling back by 1/c reverses it (reversible scaling).
3. Replacing Ri by Ri+cRj preserves solutions because any solution of both old equations satisfies the new one; subtracting cRj recovers Ri (reversible replacement).
4. **Check:** each operation has the stated inverse, so no new or lost solution can remain (two-way implication).
**Misconception targeted:** Assuming a forward implication alone proves that two systems have the same solutions.

### L2.2 (§6.2, §6.3)
**Question:** Let A=[[1,2],[0,−1]] and B=[[3,1],[2,4]]. Compute (A+B)ᵀ and Aᵀ+Bᵀ, then explain the equality.
**Hint 1:** Transpose swaps row and column indices; addition is entrywise.
**Hint 2:** Add first, transpose, then separately transpose each matrix and add.
**Answer:** Both equal [[4,2],[3,3]].
**Worked solution:**
1. A+B=[[4,3],[2,3]] (entrywise sum).
2. (A+B)ᵀ=[[4,2],[3,3]] (transpose).
3. Aᵀ=[[1,0],[2,−1]] and Bᵀ=[[3,2],[1,4]] (transpose definition).
4. Their sum is [[4,2],[3,3]] (entrywise sum).
5. **Check:** each output entry is aᵢⱼ+bᵢⱼ with its indices swapped, hence the two constructions agree (entrywise identity).
**Misconception targeted:** Transposing by reversing the order of the entries in each row only.

### L2.3 (§6.3, §6.5) — proof
**Question:** Prove that if square A and B are invertible, then (AB)⁻¹=B⁻¹A⁻¹.
**Hint 1:** Verify a two-sided inverse.
**Hint 2:** Multiply AB by the proposed inverse in both orders and use associativity.
**Answer:** (AB)⁻¹=B⁻¹A⁻¹.
**Worked solution:**
1. (AB)(B⁻¹A⁻¹)=A(BB⁻¹)A⁻¹=AIA⁻¹=I (associativity and inverse identity).
2. (B⁻¹A⁻¹)(AB)=B⁻¹(A⁻¹A)B=B⁻¹IB=I (associativity and inverse identity).
3. A matrix with a two-sided inverse has that unique inverse, giving the result (definition of inverse).
4. **Check:** both products are I, as required by the definition (two-sided verification).
**Misconception targeted:** Reversing neither factor order nor inverse order in a noncommutative product.

### L2.4 (§6.4, §6.6)
**Question:** Row-reduce [[0,2,4],[1,1,3]] to echelon form, state rank, and solve the corresponding system 2y=4, x+y=3.
**Hint 1:** A row swap is allowed; then eliminate below each pivot.
**Hint 2:** Swap rows first, then subtract half of the first row from the second.
**Answer:** Echelon form [[1,1,3],[0,2,4]], rank 2; (x,y)=(1,2).
**Worked solution:**
1. Swap the rows to put a pivot first (row swap).
2. The matrix is already echelon: [[1,1,3],[0,2,4]] (pivot order).
3. Both rows are nonzero, so rank=2 (pivot count).
4. Second row gives y=2, then first gives x=1 (back-substitution).
5. **Check:** 2·2=4 and 1+2=3 (substitute into both equations).
**Misconception targeted:** Treating the augmented column as an unknown column when counting rank.

### L2.5 (§6.6, §6.7)
**Question:** For A=[[k,2],[3,6]], find all k for which A is invertible. For the singular value, classify the system Ax=(4,6)ᵀ as none or infinitely many.
**Hint 1:** Invertibility is equivalent to nonzero determinant.
**Hint 2:** Set 6k−6 to zero, then compare the equations at that value.
**Answer:** k≠1; at k=1 there are infinitely many solutions.
**Worked solution:**
1. det A=6k−6 (2×2 determinant).
2. A is invertible exactly when 6k−6≠0, or k≠1 (invertibility test).
3. At k=1 the equations are x+2y=4 and 3x+6y=6; their left sides are proportional but right sides are not (consistency test).
4. **Check:** multiplying the first equation by 3 gives right side 12, contradicting 6, so there are no solutions (row-equivalence contradiction).
**Misconception targeted:** Claiming a zero determinant always means infinitely many solutions; this system is inconsistent.

## Level 3: In the field

### L3.1 (§6.1, §6.2, §6.3, §6.4, §6.5)
**Scenario:** A warehouse robot starts at the origin on a floor grid (east x, north y, metres). Its two wheel-drive calibration mixes command components through C=[[2,1],[1,1]]. A command vector u (m/s) produces velocity v=Cu. A wall sensor reports the robot at position p=(7,5) m after 2 seconds of steady motion. Sketch the axes, origin, wall and robot.
**Figure description:** Plan view with east and north axes in metres, origin, a straight wall along the east edge, and the robot’s marked start; no computed coordinates or values.

#### (a) · §6.1
**Question:** Find the average velocity vector v from the displacement over 2 s.
**Hint 1:** Constant average velocity equals displacement divided by elapsed time.
**Hint 2:** Divide each coordinate of p by 2.
**Answer:** (7/2,5/2) m/s.
**Worked solution:**
1. v=p/2=(7/2,5/2) (displacement-rate definition).
2. **Check:** 2v=(7,5)=p (rate reversal).
**Misconception targeted:** Dividing only one coordinate by elapsed time.

#### (b) · §6.3
**Question:** Given v=Cu, recover the command u.
**Hint 1:** Undo C using its inverse.
**Hint 2:** Solve 2u₁+u₂=7/2 and u₁+u₂=5/2.
**Answer:** (1,3/2) m/s.
**Worked solution:**
1. Subtract the second equation from the first to get u₁=1 (elimination).
2. Substitute to get u₂=3/2 (substitution).
3. **Check:** C(1,3/2)=(7/2,5/2)=v (matrix multiplication).
**Misconception targeted:** Applying C again instead of undoing the calibration.

#### (c) · §6.5
**Question:** Find C⁻¹.
**Hint 1:** Use the 2×2 inverse formula.
**Hint 2:** Compute det C and its adjugate.
**Answer:** [[1,−1],[−1,2]].
**Worked solution:**
1. det C=2·1−1·1=1 (determinant rule).
2. The adjugate is [[1,−1],[−1,2]] (inverse formula).
3. **Check:** C times this matrix is I (matrix product).
**Misconception targeted:** Forgetting that the off-diagonal entries change sign in the adjugate.

#### (d) · §6.2
**Question:** The sensor’s coordinate record is row vector r=(7,5). Write the corresponding column vector rᵀ.
**Hint 1:** Transpose exchanges rows and columns.
**Hint 2:** Place the two entries vertically in their existing order.
**Answer:** [[7],[5]].
**Worked solution:**
1. A 1×2 row becomes a 2×1 column (transpose dimensions).
2. The entries retain order, giving [[7],[5]] (transpose definition).
3. **Check:** transposing again returns (7,5) (double transpose).
**Misconception targeted:** Reversing the entries while changing a row into a column.

#### (e) · §6.4
**Question:** State rank(C) and explain whether every velocity vector has a unique command.
**Hint 1:** Full rank square matrices have unique solutions for every right-hand side.
**Hint 2:** Use the nonzero determinant or the two pivots of C.
**Answer:** rank 2; yes, uniquely.
**Worked solution:**
1. det C=1≠0 (determinant test).
2. Therefore C has two pivots and rank 2 (rank criterion).
3. A full-rank square matrix is invertible, so each v has exactly one u (invertibility theorem).
4. **Check:** C⁻¹ in (c) exists and gives a single u=C⁻¹v (inverse criterion).
**Misconception targeted:** Inferring uniqueness from having two equations without checking independence.

### L3.2 (§6.1, §6.3, §6.4, §6.6, §6.7)
**Scenario:** An autonomous service cart mixes its two motor commands through M=[[3,2],[6,4]]. Motor command q=(q₁,q₂) is measured in units/s; sensor output s=Mq is in sensor units/s. The observed steady output is (12,24). Axes on the diagnostic plot are q₁ and q₂ in units/s; sketch the two sensor constraint lines and the feasible set.
**Figure description:** Coordinate plane with q₁ horizontal and q₂ vertical, two unlabeled-in-value parallel constraint lines, and the origin; do not mark any solution or determinant.

#### (a) · §6.1
**Question:** Write the augmented matrix for the observation.
**Hint 1:** Put coefficients first and right-hand values in the final column.
**Hint 2:** Use one row for each sensor equation.
**Answer:** [[3,2,12],[6,4,24]].
**Worked solution:**
1. Sensor equations are 3q₁+2q₂=12 and 6q₁+4q₂=24 (matrix equation expansion).
2. Their coefficients and constants form [[3,2,12],[6,4,24]] (augmented-matrix definition).
3. **Check:** each row reproduces its sensor equation (row interpretation).
**Misconception targeted:** Omitting the observed values column from the augmented matrix.

#### (b) · §6.6
**Question:** Find det M.
**Hint 1:** For 2×2 matrices use ad−bc.
**Hint 2:** Compare the products 3·4 and 2·6.
**Answer:** 0.
**Worked solution:**
1. det M=3·4−2·6=12−12=0 (determinant formula).
2. **Check:** row 2 is twice row 1, so the rows are dependent and determinant vanishes (dependence criterion).
**Misconception targeted:** Treating proportional rows as evidence of a nonzero determinant.

#### (c) · §6.4
**Question:** Find rank M and describe the reduced augmented system.
**Hint 1:** Row reduction exposes pivots and consistency.
**Hint 2:** Subtract twice row 1 from row 2.
**Answer:** rank 1; [[3,2,12],[0,0,0]].
**Worked solution:**
1. R₂←R₂−2R₁ gives [0,0,0] in row 2 (row operation).
2. The first row has one pivot, so rank M=1 (pivot count).
3. **Check:** both coefficient columns are multiples in the single pivot row, consistent with one independent equation (rank definition).
**Misconception targeted:** Counting the zero augmented row as an additional pivot.

#### (d) · §6.1
**Question:** Give one command pair q satisfying the observation.
**Hint 1:** A consistent system with one free variable has infinitely many solutions.
**Hint 2:** Choose q₂=0 and solve the first sensor equation.
**Answer:** (4,0) units/s.
**Worked solution:**
1. Set q₂=0 (choose a free variable).
2. Then 3q₁=12, so q₁=4 (solve the remaining equation).
3. **Check:** M(4,0)=(12,24) (substitution).
**Misconception targeted:** Assuming a singular system cannot have any solution.

#### (e) · §6.3
**Question:** Give a nonzero change w to the command that leaves sensor output unchanged.
**Hint 1:** A nullspace vector satisfies Mw=0.
**Hint 2:** Solve 3w₁+2w₂=0 with small integers.
**Answer:** (2,−3) units/s.
**Worked solution:**
1. Choose w₁=2 and solve 6+2w₂=0, giving w₂=−3 (nullspace equation).
2. **Check:** M(2,−3)=(6−6,12−12)=(0,0) (direct multiplication).
**Misconception targeted:** Choosing a nonzero command change without checking that its output is zero.

#### (f) · §6.7
**Question:** Can Cramer’s rule find a unique q for this observation? Explain.
**Hint 1:** Cramer’s rule requires a nonzero coefficient determinant.
**Hint 2:** Use det M from (b) and the repeated-equation fact.
**Answer:** No; det M=0, and the consistent system has infinitely many commands.
**Worked solution:**
1. det M=0 from (b) (carry-on determinant).
2. Cramer’s formulas would divide by zero, so they do not apply (Cramer condition).
3. The second sensor equation is twice the first, leaving one independent equation in two unknowns (rank/consistency).
4. **Check:** (4,0) and (2,3) both produce (12,24), so uniqueness fails (two witnesses).
**Misconception targeted:** Treating a zero determinant as proof that no solutions exist.

## Verification

```python
import sympy as s
x,y,k=s.symbols('x y k')
A=s.Matrix([[1,2],[0,-1]]); B=s.Matrix([[3,1],[2,4]])
C=s.Matrix([[2,1],[1,1]]); M=s.Matrix([[3,2],[6,4]])
checks={
'L1.1':s.solve([4*x+y-13,2*x-y-5],[x,y]),
'L1.3':s.Matrix([[1,2],[-3,0]])*s.Matrix([2,4]),
'L1.5':s.Matrix([[1,2],[3,7]]).inv(),
'L1.6':s.Matrix([[-2,5],[3,4]]).det(),
'L1.7 x':s.Rational(-2,-7),
'L1.8':s.Matrix([[0,-1],[1,0]])*s.Matrix([3,-2]),
'L2.2':(A+B).T,
'L2.4 rank':s.Matrix([[1,1,3],[0,2,4]]).rank(),
'L2.5 det':s.factor(s.Matrix([[k,2],[3,6]]).det()),
'L3.1 velocity':s.Matrix([7,5])/2,
'L3.1 command':C.inv()*s.Matrix([s.Rational(7,2),s.Rational(5,2)]),
'L3.1 inverse':C.inv(),
'L3.2 det':M.det(),
'L3.2 rank':M.rank(),
'L3.2 sample':M*s.Matrix([4,0]),
'L3.2 alternate':M*s.Matrix([2,3]),
'L3.2 null':M*s.Matrix([2,-3]),
}
for name,value in checks.items(): print(name, '=', value)
```

```text
L1.1 = {x: 3, y: 1}
L1.3 = Matrix([[10], [-6]])
L1.5 = Matrix([[7, -2], [-3, 1]])
L1.6 = -23
L1.7 x = 2/7
L1.8 = Matrix([[2], [3]])
L2.2 = Matrix([[4, 2], [3, 3]])
L2.4 rank = 2
L2.5 det = 6*k - 6
L3.1 velocity = Matrix([[7/2], [5/2]])
L3.1 command = Matrix([[1], [3/2]])
L3.1 inverse = Matrix([[1, -1], [-1, 2]])
L3.2 det = 0
L3.2 rank = 1
L3.2 sample = Matrix([[12], [24]])
L3.2 alternate = Matrix([[12], [24]])
L3.2 null = Matrix([[0], [0]])
```
