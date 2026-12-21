/* Pure Chapter 9 test and debugging examples: the typed case is computed, never matched against the answer. */
(function(root){"use strict";
function clean(text){return String(text).trim().replace(/\u2212/g,"-");}
function whole(text){var s=clean(text);return /^[+-]?\d{1,6}$/.test(s)?Number(s)+0:null;}
function conversion(text){
  var raw=String(text).trim();
  if(!raw)return{error:"Enter some text to pass to int(), such as cat or 42."};
  /* Python's int() accepts a sign, decimal digits and single underscores between digits. */
  var ok=/^[+-]?\p{Nd}+(?:_\p{Nd}+)*$/u.test(raw);
  return{lines:["Attempt int("+JSON.stringify(raw)+")","Result: "+(ok?"no exception, the text is a valid integer literal":"ValueError, a string is the right type but not an integer value"),"Policy: catch the expected ValueError and report the bad input."]};
}
function bisect(k){
  var lo=1,hi=100,probes=[],mid;
  while(lo<hi){mid=Math.floor((lo+hi)/2);var wrong=mid>=k;probes.push(mid+" "+(wrong?"wrong":"right"));if(wrong)hi=mid;else lo=mid+1;}
  return{step:lo,probes:probes};
}
function analyze(id,text){
  if(id==="exceptions")return conversion(text);
  if(id==="blackbox"){
    var s=clean(text);
    if(!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)||s.length>14)return{error:"Enter a number such as 0, 0.05 or 25 (x ≥ 0)."};
    var x=Number(s)+0;if(x<0)return{error:"The square-root contract needs x ≥ 0, so try 0 or a positive number."};
    var r=Math.round(Math.sqrt(x)),square=Number.isInteger(x)&&r*r===x;
    return{lines:["Test case: sqrt("+x+", 0.0001) with x ≥ 0 and ε > 0",x===0?"Class: zero boundary, the lowest x the contract allows":x<1?"Class: below one (0 < x < 1)":square?"Class: perfect square, exact root "+r:"Class: not a perfect square, the root is irrational",square||x===0?"Check: the root is exact, so compare it directly":"Check: compare r² against x ± ε, not exact equality"]};
  }
  var n=whole(text);
  if(n===null)return{error:"Enter a whole number from −999999 to 999999, such as 0 or −4."};
  if(id==="contract")return{lines:["abs("+n+"): the contract promises "+Math.abs(n),"Rule: return x if x ≥ 0, otherwise −x","This case checks "+(n===0?"the zero boundary.":n<0?"the negative branch.":"the positive branch.")]};
  if(id==="glassbox"){
    var out=n<-1?-n:n,want=Math.abs(n);
    return{lines:["Faulty code: if x < −1 then return −x, else return x","x = "+n+" takes the "+(n<-1?"true":"false")+" branch and returns "+out+"; contract requires "+want,out===want?"Result: correct for this input.":"Result: defect exposed. Branch tests 2 and −2 never reach x = −1."]};
  }
  if(id==="debug"){
    if(n<1||n>100)return{error:"Enter the first wrong step as a whole number from 1 to 100."};
    var b=bisect(n);
    return{lines:["The value first goes wrong at step "+n+" of 100","Inspect: "+b.probes.join(", "),"Found step "+b.step+" in "+b.probes.length+" inspections; stepping through from 1 could take "+n+"."]};
  }
  return{lines:["assert count >= 0 with count = "+n,"In a normal run it "+(n>=0?"holds, so execution continues.":"raises AssertionError."),"User input still needs explicit validation: python -O may remove asserts."]};
}
var api={analyze:analyze,bisect:bisect};if(typeof module==="object"&&module.exports)module.exports=api;else root.APDR9=api;
})(typeof globalThis!=="undefined"?globalThis:this);
