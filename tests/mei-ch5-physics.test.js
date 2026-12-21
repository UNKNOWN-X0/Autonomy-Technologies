const {test}=require('node:test');
const assert=require('node:assert/strict');
const V=require('../js/mei/ch5-physics.js');
test('guide practice 1 and 13: dependence and span',()=>{
  assert.equal(V.det2([1,0],[2,0]),0);
  assert.equal(V.det2([1,1],[1,-1]),-2);
});
test('guide worked basis example and practice 2',()=>{
  assert.deepEqual(V.coordinates([0,1],[1,1],[4,7]),[3,4]);
  assert.deepEqual(V.coordinates([0,1],[1,1],[5,8]),[3,5]);
});
test('guide worked norm, dot and projection',()=>{
  assert.equal(V.norm([3,4]),5);
  assert.equal(V.dot([2,1],[1,-2]),0);
  assert.deepEqual(V.projection([3,4],[1,0]),[3,0]);
});
test('guide plane example and lab challenge distance',()=>{
  assert.deepEqual(V.cross([1,0,0],[0,2,0]),[0,0,2]);
  assert.equal(V.planeDistance([4,1,7],[0,0,2],[1,0,0],[0,1,0]),5);
});
test('degenerate basis, projection and plane have no result',()=>{
  assert.equal(V.coordinates([1,2],[2,4],[3,4]),null);
  assert.equal(V.projection([1,2],[0,0]),null);
  assert.equal(V.planeDistance([0,0,0],[0,0,0],[1,0,0],[2,0,0]),null);
});
// Independent values (sympy / by hand), covering signs, zeros, degenerate inputs and typed decimals.
test('cross product: notes p. 68 example, antisymmetry and parallel vectors',()=>{
  assert.deepEqual(V.cross([1,2,3],[0,-4,6]),[24,-6,-4]); // notes p. 68 example
  assert.deepEqual(V.cross([1,2,3],[4,5,6]),[-3,6,-3]);
  assert.deepEqual(V.cross([4,5,6],[1,2,3]),[3,-6,3]);
  assert.deepEqual(V.cross([1,2,3],[2,4,6]),[0,0,0]);
  assert.deepEqual(V.cross([0,0,0],[1,2,3]),[0,0,0]);
});
test('coordinates in a general basis, with negative and zero results',()=>{
  assert.deepEqual(V.coordinates([1,3],[2,4],[5,6]),[-4,4.5]); // −4(1,3) + 4.5(2,4) = (5,6)
  assert.deepEqual(V.coordinates([0,1],[1,1],[2,3]),[1,2]); // notes p. 59: (2,3) = 1·a₁ + 2·a₂
  assert.deepEqual(V.coordinates([1,0],[0,1],[0,0]),[0,0]);
});
test('projection and plane distance with signs and a general plane',()=>{
  V.projection([1,2],[3,-1]).forEach((v,i)=>assert.ok(Math.abs(v-[0.3,-0.1][i])<1e-12)); // ⟨x,y⟩/⟨y,y⟩·y = (1/10)(3,−1)
  V.projection([3,4],[-2,0]).forEach((v,i)=>assert.ok(v===[3,0][i])); // direction sign does not matter (−0 equals 0 here)
  assert.ok(Math.abs(V.planeDistance([1,2,3],[1,0,0],[1,1,0],[0,1,1])-1/Math.sqrt(3))<1e-12); // n = (1,−1,1), |⟨x−u,n⟩| = 1
  assert.equal(V.planeDistance([1,2,3],[1,2,3],[1,0,0],[0,1,0]),0); // point on the plane
});
test('norm, dot and add on zero and negative vectors',()=>{
  assert.equal(V.norm([0,0]),0);
  assert.equal(V.norm([-3,4]),5);
  assert.equal(V.dot([1,2,3,4],[0,1,0,1]),6); // notes p. 63 example (1)
  assert.deepEqual(V.add([1,-2],[-1,2]),[0,0]);
  assert.deepEqual(V.scale([1,-2],-3),[-3,6]);
});
test('typed decimals that are exactly parallel count as dependent, not as a 1e-17 determinant',()=>{
  assert.equal(V.det2([0.1,0.3],[0.3,0.9]),0); // 0.1·0.9 − 0.3·0.3 is 1.4e-17 in floating point
  assert.equal(V.det2([-3,-2.8],[-9,-8.4]),0);
  assert.equal(V.coordinates([0.1,0.3],[0.3,0.9],[1,1]),null);
  assert.deepEqual(V.cross([0.1,0.3,0],[0.3,0.9,0]),[0,0,0]);
  assert.notEqual(V.det2([0.1,0.2],[0.2,0.1]),0); // genuinely independent: −0.03
  assert.ok(Math.abs(V.det2([0.1,0.2],[0.2,0.1])+0.03)<1e-12);
  assert.equal(V.det2([1e-6,0],[0,1e-6]),1e-12); // a tiny but real determinant survives
});
