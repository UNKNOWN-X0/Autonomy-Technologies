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
