/* MEI Chapter 5 vector operations, shared by browser lab and Node tests. */
(function (root) {
  'use strict';
  function add(a,b){return a.map(function(x,i){return x+b[i];});}
  function scale(a,s){return a.map(function(x){return x*s;});}
  function dot(a,b){return a.reduce(function(t,x,i){return t+x*b[i];},0);}
  function norm(a){return Math.sqrt(dot(a,a));}
  function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
  function det2(a,b){return a[0]*b[1]-a[1]*b[0];}
  function coordinates(a,b,x){var d=det2(a,b);if(!d)return null;return [det2(x,b)/d,det2(a,x)/d];}
  function projection(x,y){var d=dot(y,y);return d?scale(y,dot(x,y)/d):null;}
  function planeDistance(x,u,v,w){var n=cross(v,w),m=norm(n);return m?Math.abs(dot(add(x,scale(u,-1)),n))/m:null;}
  var api={add:add,scale:scale,dot:dot,norm:norm,cross:cross,det2:det2,coordinates:coordinates,projection:projection,planeDistance:planeDistance};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.MEI5=api;
})(typeof window!=='undefined'?window:globalThis);
