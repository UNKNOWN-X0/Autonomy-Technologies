/* Pure Chapter 10 object and method traces: each typed example is parsed and computed. */
(function(root){"use strict";
var INT="(0|-?[1-9]\\d{0,5})";
function show(list){return "["+list.join(", ")+"]";}
function abstraction(s){
  var m=/^\[([^\]]*)\]\s*(.*)$/.exec(s),items,call;
  if(!m||!/^(-?\d{1,4}(\s*,\s*-?\d{1,4})*)?$/.test(m[1].trim()))return null;
  items=m[1].trim()?m[1].split(",").map(function(x){return Number(x)+0;}):[];
  call=/^\[\s*(-?\d{1,4})\s*\]$/.exec(m[2]);
  var label=show(items);
  if(call){
    var i=Number(call[1]),len=items.length;
    return{lines:["Interface call: "+label+"["+i+"]",i>=-len&&i<len?"Returns "+items[i<0?i+len:i]:"Raises IndexError: index "+i+" is outside a list of "+len,"The caller used only the interface; how the list stores its items stays hidden."]};
  }
  call=/^\.append\(\s*(-?\d{1,4})\s*\)$/.exec(m[2]);
  if(call){
    var grown=items.concat(Number(call[1])+0);
    return{lines:["Interface call: "+label+".append("+(Number(call[1])+0)+")","append returns None and the list becomes "+show(grown),"Length goes from "+items.length+" to "+grown.length+" without touching the stored representation."]};
  }
  return null;
}
function analyze(id,text){var s=String(text).trim().replace(/\u2212/g,"-"),m;
if(!s)return{error:"Type an example into the field."};
if(id==="abstraction"){var r=abstraction(s);return r||{error:"Use a list with an index or append, such as [10, 20, 30][1] or [1, 2].append(3)."};}
if(id==="instances"){m=new RegExp("^Coordinate\\(\\s*"+INT+"\\s*,\\s*"+INT+"\\s*\\)$").exec(s);if(!m)return{error:"Use Coordinate(x, y) with whole numbers, such as Coordinate(3, 4)."};return{lines:["c = Coordinate("+m[1]+", "+m[2]+") creates one new instance","Instance attributes: c.x = "+m[1]+", c.y = "+m[2],"print(c.x) shows "+m[1]+"; another instance keeps its own x and y."]};}
if(id==="methods"){
  m=/^(c|origin)\s*\.\s*distance\s*\(\s*(c|origin)\s*\)$/.exec(s);
  var viaClass=!m&&/^Coordinate\s*\.\s*distance\s*\(\s*(c|origin)\s*,\s*(c|origin)\s*\)$/.exec(s);
  if(!m&&!viaClass)return{error:"Use c.distance(origin), origin.distance(c) or Coordinate.distance(c, origin)."};
  m=m||viaClass;var xy={c:[3,4],origin:[0,0]},a=xy[m[1]],b=xy[m[2]],d=Math.sqrt(Math.pow(a[0]-b[0],2)+Math.pow(a[1]-b[1],2));
  return{lines:["c = Coordinate(3, 4) · origin = Coordinate(0, 0)",m[1]+".distance("+m[2]+") is Coordinate.distance("+m[1]+", "+m[2]+"): self = "+m[1]+", other = "+m[2],"Distance = √("+Math.pow(a[0]-b[0],2)+" + "+Math.pow(a[1]-b[1],2)+") = "+d]};
}
if(id==="repr"){m=new RegExp("^\\(?\\s*"+INT+"\\s*,\\s*"+INT+"\\s*\\)?$").exec(s);if(!m)return{error:"Enter x and y as two whole numbers, such as 3, 4."};return{lines:["Stored coordinates: x = "+m[1]+", y = "+m[2],"__str__ builds \"<\" + str("+m[1]+") + \",\" + str("+m[2]+") + \">\"","print(c) shows <"+m[1]+","+m[2]+">, the string __str__ returns."]};}
if(id==="special"){
  var names={"+":"__add__","-":"__sub__","==":"__eq__","<":"__lt__"},id1="[A-Za-z_]\\w*",call;
  m=new RegExp("^("+id1+")\\s*(\\+|-|==|<)\\s*("+id1+")$").exec(s);
  if(m)call=m[1]+"."+names[m[2]]+"("+m[3]+")";
  else if((m=new RegExp("^len\\(\\s*("+id1+")\\s*\\)$").exec(s)))call=m[1]+".__len__()";
  else if((m=new RegExp("^print\\(\\s*("+id1+")\\s*\\)$").exec(s)))call=m[1]+".__str__()";
  else return{error:"Try a + b, a - b, a == b, a < b, len(a) or print(a)."};
  return{lines:["Expression: "+s,"Python looks for the special method "+call,"The class must define it; the method should return the result and give the operator a clear meaning."]};
}
if(id==="fraction"){m=/^(-?\d{1,4})\s*\/\s*(\d{1,4})\s*([+-])\s*(-?\d{1,4})\s*\/\s*(\d{1,4})$/.exec(s);if(!m)return{error:"Use two fractions with + or −, such as 1/2 + 1/3."};var a=+m[1],b=+m[2],c=+m[4],d=+m[5];if(!b||!d)return{error:"A fraction's denominator must be nonzero; reject it or define an error."};function gcd(p,q){return q?gcd(q,p%q):Math.abs(p);}var x=m[3]==="+"?a*d+c*b:a*d-c*b,y=b*d;return{lines:["Operation: "+a+"/"+b+" "+m[3]+" "+c+"/"+d,"Numerator = "+a+"·"+d+" "+m[3]+" "+c+"·"+b+" = "+(x+0)+" · denominator = "+b+"·"+d+" = "+y,"Fraction result = "+(x+0)+"/"+y+(gcd(x,y)>1?" (reduced: "+(x/gcd(x,y)+0)+"/"+y/gcd(x,y)+")":"")]};}
return{error:"This experiment has no sandbox input."};}
var api={analyze:analyze};if(typeof module==="object"&&module.exports)module.exports=api;else root.APDR10=api;})(typeof globalThis!=="undefined"?globalThis:this);
