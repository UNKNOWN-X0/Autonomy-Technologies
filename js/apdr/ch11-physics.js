/* Pure Chapter 11 attribute, inheritance and Rabbit traces: each typed example is parsed and computed. */
(function(root){"use strict";
var AGE="(0|[1-9]\\d{0,5})",NAME="(?:'([^'\\\\]{0,20})'|\"([^\"\\\\]{0,20})\")";
/* The methods each class of the guide defines itself; lookup walks the chain upward. */
var CHAINS={Animal:["Animal"],Dog:["Dog","Animal"],Shepherd:["Shepherd","Dog","Animal"],Cat:["Cat","Animal"]};
var OWN={
  Animal:["__init__","get_age","get_name","set_age","set_name","__str__"],
  Dog:["__init__","get_friends","add_friend","speak","age_diff","__str__"],
  Shepherd:["__init__","change_skill","speak","__str__"],
  Cat:["speak"]};
function lookup(cls,method){var chain=CHAINS[cls],i;for(i=0;i<chain.length;i++)if(OWN[chain[i]].indexOf(method)>=0)return{chain:chain,owner:chain[i],index:i};return{chain:chain,owner:null};}
function nameOf(m,k){return m[k]!==undefined?m[k]:m[k+1];}
/* The unordered parent-pair rule of the lecture, run exactly as written: both statements are evaluated and None.rid raises. */
function parentsEqual(a,b){
  function rid(x){if(x===null)throw new Error("AttributeError: 'NoneType' object has no attribute 'rid'");return x;}
  var same=rid(a[0])===rid(b[0])&&rid(a[1])===rid(b[1]);
  var opposite=rid(a[1])===rid(b[0])&&rid(a[0])===rid(b[1]);
  return{same:same,opposite:opposite,equal:same||opposite};
}
function analyze(id,text){var s=String(text).trim(),m;if(!s)return{error:"Type an example into the field."};
if(id==="animal"){m=new RegExp("^Animal\\(\\s*"+AGE+"\\s*\\)$").exec(s);if(!m)return{error:"Use Animal(age) with a whole-number age, such as Animal(3)."};return{lines:["a = Animal("+m[1]+"): self.age = "+m[1]+", self.name = None","print(a) shows animal:None:"+m[1],"a.get_age() returns "+m[1]+"; a.set_name() would store the empty string."]};}
if(id==="accessors"){m=/^a\.(get_age\(\)|age|years)$/.exec(s);if(!m)return{error:"Try a.get_age(), a.age or a.years."};var e=m[1],before=e==="years"?"AttributeError":"3",after=e==="age"?"AttributeError":"3";return{lines:["a = Animal(3), then evaluate "+s,"If the class stores self.age: "+before,"If it is renamed to self.years: "+after+(e==="get_age()"?" (callers unchanged)":"")]};}
if(id==="lookup"){m=/^(Animal|Dog|Shepherd|Cat)\s*\.\s*([A-Za-z_]\w*)(?:\(\))?$/.exec(s);if(!m)return{error:"Use Class.method(), for example Shepherd.get_age()."};var r=lookup(m[1],m[2]);if(!r.owner)return{lines:["Lookup of "+m[2]+" begins at "+m[1],"Searched: "+r.chain.join(" → "),"No class in the chain defines "+m[2]+": AttributeError."]};return{lines:["Lookup of "+m[2]+" begins at "+m[1],"Searched: "+r.chain.slice(0,r.index+1).join(" → "),"First definition found: "+r.owner+"."+m[2]]};}
if(id==="constructors"){
  var A=new RegExp("^Animal\\(\\s*"+AGE+"\\s*\\)$").exec(s),D=new RegExp("^Dog\\(\\s*"+NAME+"\\s*,\\s*"+AGE+"\\s*\\)$").exec(s),
      S=new RegExp("^Shepherd\\(\\s*"+NAME+"\\s*,\\s*"+AGE+"\\s*(?:,\\s*(?:None|"+NAME+")\\s*)?\\)$").exec(s);
  if(A)return{lines:["Animal.__init__ runs: self.age = "+A[1]+", self.name = None","No parent initialiser is called.","print(a) shows animal:None:"+A[1]]};
  if(D){var dn=nameOf(D,1);return{lines:["Dog.__init__ calls Animal.__init__(self, "+D[3]+"): age = "+D[3]+", name = None","Dog then calls set_name("+JSON.stringify(dn)+") and creates friends = []","print(d) shows dog:"+dn+":"+D[3]]};}
  if(S){var sn=nameOf(S,1),sk=nameOf(S,4);return{lines:["Shepherd.__init__ → Dog.__init__ → Animal.__init__ (each stores its own part)","age = "+S[3]+", name = "+sn+", friends = [], skill = "+(sk===undefined?"None":sk),"print(s) shows shepherd:"+sn+":"+S[3]+":"+(sk===undefined?"None":sk)]};}
  return{error:"Try Animal(3), Dog('Rex', 4) or Shepherd('Rex', 4)."};
}
if(id==="classvar"){m=/^Rabbit\.tag\s*=\s*(0|[1-9]\d{0,5})$/.exec(s);if(!m)return{error:"Set Rabbit.tag to a whole number, such as Rabbit.tag = 1."};var n=+m[1],ids=[n,n+1,n+2];return{lines:["Rabbit.tag starts at "+n+"; each new Rabbit stores it, then increments it","First three Rabbits get rid = "+ids.join(", ")+"; get_rid() shows "+ids.map(function(v){return String(v).padStart(3,"0");}).join(", "),"After three Rabbits the shared Rabbit.tag is "+(n+3)]};}
if(id==="rabbits"){
  if(/^r1\s*\+\s*r2$/.test(s))return{lines:["r1 + r2 calls Rabbit.__add__(r1, r2)","It returns a new Rabbit(0, r1, r2): age 0, parent1 = r1, parent2 = r2","The new Rabbit also takes the next rid from Rabbit.tag."]};
  var P="(None|[1-9]\\d{0,3})";m=new RegExp("^\\(\\s*"+P+"\\s*,\\s*"+P+"\\s*\\)\\s*==\\s*\\(\\s*"+P+"\\s*,\\s*"+P+"\\s*\\)$").exec(s);
  if(!m)return{error:"Try r1 + r2, or compare parent ids such as (4, 9) == (9, 4) or (None, None) == (None, None)."};
  var v=m.slice(1).map(function(x){return x==="None"?null:+x;});
  try{var q=parentsEqual([v[0],v[1]],[v[2],v[3]]);return{lines:["self parents ("+m[1]+", "+m[2]+") · other parents ("+m[3]+", "+m[4]+")","parents_same = "+(q.same?"True":"False")+" · parents_opposite = "+(q.opposite?"True":"False"),"self == other is "+(q.equal?"True":"False")]};}
  catch(err){return{lines:["self parents ("+m[1]+", "+m[2]+") · other parents ("+m[3]+", "+m[4]+")","Reading .rid on a missing parent: "+err.message,"The lecture's __eq__ needs a None check before it reads .rid."]};}
}
return{error:"This experiment has no sandbox input."};}
var api={analyze:analyze,lookup:lookup,parentsEqual:parentsEqual};if(typeof module==="object"&&module.exports)module.exports=api;else root.APDR11=api;})(typeof globalThis!=="undefined"?globalThis:this);
