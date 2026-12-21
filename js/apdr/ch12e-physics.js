/* Pure Chapter 12 operation-count calculations: each typed size is counted, never matched against the answer. */
(function(root){"use strict";
function size(text){var s=String(text).trim();return /^\d{1,3}$/.test(s)&&+s<=100?+s:null;}
function analyze(id,text){var s=String(text).trim(),m,n;
if(!s)return{error:"Enter a whole number from 0 to 100."};
if(id==="nested"){m=/^(\d{1,3})\s*,\s*(\d{1,3})$/.exec(s);if(!m||+m[1]>100||+m[2]>100)return{error:"Enter two list lengths from 0 to 100, written m, k, such as 3, 4."};var a=+m[1],b=+m[2];
  return{lines:["len(L1) = m = "+a+" · len(L2) = k = "+b,"Cap on equality checks: m · k = "+a*b+" ("+a+" searches of at most "+b+" checks each)",a===b?"Identical duplicate-free lists need 1 + 2 + … + "+a+" = "+a*(a+1)/2+" checks; the class is Θ(n²).":"A hit ends an inner search early, so the real count can be lower than the cap."]};}
n=size(s);if(n===null)return{error:"Enter a whole number from 0 to 100."};
if(id==="counting")return{lines:["mysum("+n+"): range("+n+" + 1) runs "+(n+1)+(n?" rounds":" round")+"","Selected steps = 1 + 3 · "+(n+1)+" = "+(1+3*(n+1)),"This count leaves out range setup and the return."]};
if(id==="search")return{lines:["Linear search in a list of length n = "+n,n?"Best case: 1 check (match at the front)":"An empty list needs 0 checks","Miss or last hit: "+n+" checks"+(n?" · average over a guaranteed hit at equally likely positions: "+(n+1)/2:"")]};
if(id==="growth")return{lines:["n = "+n+": cost n² + n = "+(n*n+n),"Witness c = 2, n₀ = 1: c · n² = "+2*n*n,n>=1?"Cost ≤ 2n² holds ("+(n*n+n)+" ≤ "+2*n*n+"), because n ≤ n² for n ≥ 1; so O(n²).":"Below the threshold n₀ = 1 the inequality is not required; it must hold for every n ≥ 1."]};
if(id==="combine")return{lines:["n = "+n+": sequential loops print n + n² = "+(n+n*n)+" lines","Two nested range(n) loops print n · n = "+n*n+" lines","Both counts grow as O(n²)."]};
return{error:"This experiment has no sandbox input."};}
var api={analyze:analyze};if(typeof module==="object"&&module.exports)module.exports=api;else root.APDR12E=api;})(typeof globalThis!=="undefined"?globalThis:this);
