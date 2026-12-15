/* MEI Chapter 5: predict vector relations before their geometric reveal. */
(function () {
  'use strict';
  var P=window.MEI5, ns='http://www.w3.org/2000/svg';
  function el(svg,tag,attrs,content){var e=document.createElementNS(ns,tag);Object.keys(attrs).forEach(function(k){e.setAttribute(k,attrs[k]);});if(content!=null)e.textContent=content;svg.appendChild(e);return e;}
  function mn(v){return String(v).replace('-','−');}
  function r6(v){return mn(+v.toFixed(6));}
  function colour(name){return getComputedStyle(document.body).getPropertyValue(name).trim();}
  function draw(svg,spec,phase,said){
    svg.innerHTML='';svg.setAttribute('role','img');svg.setAttribute('aria-label',spec.aria);
    var ink=colour('--ink'),muted=colour('--muted'),blue=colour('--fau-mark'),red=colour('--course');
    if(spec.kind==='cross'){
      svg.innerHTML='';svg.setAttribute('role','img');svg.setAttribute('aria-label',spec.aria);
      var axes=[['x₁',390,230],['x₂',170,230],['x₃',280,60]];
      axes.forEach(function(a){el(svg,'line',{x1:280,y1:210,x2:a[1],y2:a[2],stroke:muted,'stroke-width':2});el(svg,'text',{x:a[1]+6,y:a[2]-6,fill:muted,'font-size':15},a[0]);});
      el(svg,'polygon',{points:'170,230 280,252 390,230 280,210',fill:blue,opacity:0.15,stroke:blue,'stroke-width':2});
      el(svg,'text',{x:280,y:272,fill:blue,'font-size':16,'text-anchor':'middle'},spec.givenText||'two directions in x₁x₂');
      if(phase>0.05){var sign=Math.sign(spec.normal==null?1:spec.normal);if(sign){var tip=210-sign*110*phase;el(svg,'line',{x1:280,y1:210,x2:280,y2:tip,stroke:red,'stroke-width':3});if(phase>0.95)el(svg,'text',{x:290,y:tip-5*sign,fill:red,'font-size':16},spec.note||'normal along x₃');}else if(phase>0.95)el(svg,'text',{x:280,y:305,fill:red,'font-size':16,'text-anchor':'middle'},'Parallel directions: no normal');}
      if(said)el(svg,'text',{x:280,y:337,fill:muted,'font-size':13,'text-anchor':'middle'},'Your prediction: '+said);return;
    }
    var ox=270,oy=180;
    var values=(spec.given||[]).concat(spec.result||[]).map(function(item){return item[0];});
    var extent=Math.max(2, ...values.flat().map(function(v){return Math.abs(v); }));
    var scale=Math.min(48,120/extent);
    el(svg,'line',{x1:55,y1:oy,x2:505,y2:oy,stroke:muted,'stroke-width':1.5});
    el(svg,'line',{x1:ox,y1:38,x2:ox,y2:316,stroke:muted,'stroke-width':1.5});
    el(svg,'text',{x:500,y:171,fill:muted,'font-size':14,'text-anchor':'end'},'x₁');
    el(svg,'text',{x:279,y:54,fill:muted,'font-size':14},'x₂');
    function vec(v,label,color,dash){var x=ox+v[0]*scale,y=oy-v[1]*scale;el(svg,'line',{x1:ox,y1:oy,x2:x,y2:y,stroke:color,'stroke-width':3,'stroke-dasharray':dash?'6 5':'','stroke-linecap':'round'});el(svg,'circle',{cx:x,cy:y,r:5,fill:color});el(svg,'text',{x:x+11,y:y-9,fill:color,'font-size':15,'font-weight':700},label);}
    (spec.given||[]).forEach(function(item){vec(item[0],item[1],blue,false);});
    if(said)el(svg,'text',{x:280,y:336,fill:muted,'font-size':13,'text-anchor':'middle'},'Your prediction: '+said);
    if(phase>0.05){(spec.result||[]).forEach(function(item){vec([item[0][0]*phase,item[0][1]*phase],phase>=0.95?item[1]:'',red,false);});if(phase>=0.95)el(svg,'text',{x:280,y:38,fill:ink,'font-size':17,'font-weight':700,'text-anchor':'middle'},spec.note||'');}
  }
  function mk(id,ref,short,prompt,options,answer,why,given,result,note){return{id:id,ref:ref,short:short,prompt:prompt,options:options,answer:answer,why:why,spec:{aria:prompt,given:given,result:result,note:note,kind:ref==='5.5'?'cross':null,normal:id==='cross-order'?-1:1,givenText:short}};}
  var data={
    span:[
      mk('span-parallel','5.1','Parallel arrows','Do (1,2) and (2,4) span all of ℝ²?',[['yes','Yes: two arrows'],['no','No: one line']], 'no','The second is twice the first, so every combination lies on one line. Two vectors alone do not guarantee two directions.',[[[1,2],'a'],[[2,4],'b']],[[[2,4],'b=2a']],'Only one direction'),
      mk('span-diagonal','5.1','Redundant sum','With a=(1,0), b=(0,1), c=(1,1), is {a,b,c} independent?',[['no','No: c=a+b'],['yes','Yes: three arrows']], 'no','a+b−c=0 is a non-trivial zero combination. The third arrow adds no new direction.',[[[1,0],'a'],[[0,1],'b']],[[[1,1],'c=a+b']],'Dependent set'),
      mk('span-two','5.1','Two directions','Do (1,1) and (1,−1) span ℝ²?',[['no','No'],['yes','Yes']], 'yes','Their determinant is −2, not zero. They form two independent directions and span the plane.',[[[1,1],'a']],[[[1,-1],'b']],'Two directions'),
      mk('span-zero','5.1','Zero vector','Can {(0,0),(2,1)} be independent?',[['yes','Yes'],['no','No']], 'no','One vector is zero, so 1·0+0·(2,1)=0 is a non-trivial zero combination.',[[[2,1],'b']],[[[0,0],'0']],'Zero makes dependence')
    ],
    basis:[
      mk('basis-coords','5.2','New coordinates','In basis b₁=(0,1), b₂=(1,1), which coefficients give x=(4,7)?',[['swap','(4,3)'],['right','(3,4)'],['same','(4,7)']], 'right','αb₁+βb₂=(β,α+β). Set β=4 and α+β=7, so α=3.',[[[0,1],'b₁'],[[1,1],'b₂']],[[[4,7],'x=3b₁+4b₂']],'Coordinates (3,4)'),
      mk('basis-standard','5.2','Standard basis','What are the coefficients of x=(−2,3) in the standard basis?',[['right','(−2,3)'],['swap','(3,−2)']], 'right','The standard basis vectors e₁ and e₂ read off the components directly: x=−2e₁+3e₂.',[[[1,0],'e₁'],[[0,1],'e₂']],[[[-2,3],'x']],'Read off components'),
      mk('basis-redundant','5.2','Too many vectors','Does {(1,0),(0,1),(1,1)} form a basis of ℝ²?',[['yes','Yes: it spans'],['no','No: it is dependent']], 'no','The set spans but its third member is the sum of the first two. A basis must also be independent.',[[[1,0],'a'],[[0,1],'b']],[[[1,1],'c=a+b']],'Spanning is not enough'),
      mk('basis-complex','5.2','Field changes dimension','As a vector space over ℝ, what is dim ℂ?',[['one','1'],['two','2'],['infinite','Infinite']], 'two','Any a+ib=a·1+b·i with real coefficients, so {1,i} is a real basis. Over ℂ, {1} suffices.',[[[1,0],'1']],[[[0,1],'i']],'Real basis: 1 and i')
    ],
    dot:[
      mk('dot-orthogonal','5.4','Right angle','What is 〈(2,1),(1,−2)〉?',[['zero','0'],['four','4'],['minus','−4']], 'zero','2·1+1·(−2)=0. Both vectors are non-zero, so they are perpendicular.',[[[2,1],'x']],[[[1,-2],'y']],'Dot = 0: right angle'),
      mk('dot-proj','5.4','Horizontal projection','What is the projection of (3,4) onto unit vector (1,0)?',[['all','(3,4)'],['right','(3,0)'],['vertical','(0,4)']], 'right','〈(3,4),(1,0)〉=3, so projection is 3(1,0)=(3,0). The vertical remainder is perpendicular.',[[[3,4],'x']],[[[3,0],'projection']],'Keep horizontal part'),
      mk('dot-norm','5.4','Three norms','What is the Euclidean norm of (3,4)?',[['seven','7'],['five','5'],['four','4']], 'five','√(3²+4²)=5. Seven is the 1-norm; four is the maximum norm.',[[[3,4],'x']],[[[3,0],'3']],'Length = 5'),
      mk('dot-complex','5.4','Complex conjugate','For u=(1,i), what is 〈u,u〉 with the notes’ complex convention?',[['zero','0'],['two','2'],['imag','2i']], 'two','Conjugate the second argument: 1·1+i·(−i)=2. Without conjugation the result would be zero.',[[[1,1],'u=(1,i)']],[[[1,1],'〈u,u〉=2']],'Positive squared length')
    ],
    cross:[
      mk('cross-order','5.5','Order reverses normal','If e₁×e₂=e₃, what is e₂×e₁?',[['plus','e₃'],['minus','−e₃'],['zero','0']], 'minus','Swapping the factors reverses the orientation: e₂×e₁=−e₃. The area stays the same.',[[[1,0],'e₁'],[[0,1],'e₂']],[[[0,-1],'normal points opposite']],'Orientation reverses'),
      mk('cross-area','5.5','Parallelogram area','For v=(2,0,0), w=(0,3,0), what is ‖v×w‖?',[['five','5'],['six','6'],['zero','0']], 'six','The vectors are perpendicular, so ‖v×w‖=2·3·sin 90°=6. This is their parallelogram area.',[[[2,0],'v']],[[[0,3],'w']],'Area = 6'),
      mk('cross-plane','5.5','Plane equation','A plane through (0,0,2) has normal (0,0,1). What is its equation?',[['two','x₃=2'],['zero','x₃=0'],['sum','x₁+x₂=2']], 'two','〈n,x〉=〈n,u〉=2, so x₃=2. The normal points in the third-coordinate direction.',[[[0,2],'height 2']],[[[2,2],'plane section']],'x₃ = 2'),
      mk('cross-distance','5.5','Distance to plane','How far is (4,1,7) from the plane x₃=2?',[['five','5'],['seven','7'],['nine','9']], 'five','Use the unit normal (0,0,1). The difference in third coordinate is |7−2|=5.',[[[1,2],'plane']],[[[1,7],'point']],'Distance = 5')
    ]
  };
  var computed={
    'span-parallel':function(){return P.det2([1,2],[2,4])===0?'no':'yes';},
    'span-diagonal':function(){return P.det2([1,0],[0,1])!==0 && P.det2([1,0],[1,1])!==0?'no':'yes';},
    'span-two':function(){return P.det2([1,1],[1,-1])!==0?'yes':'no';},
    'span-zero':function(){return P.norm([0,0])===0?'no':'yes';},
    'basis-coords':function(){return P.coordinates([0,1],[1,1],[4,7]).join(',')==='3,4'?'right':'swap';},
    'basis-standard':function(){return P.coordinates([1,0],[0,1],[-2,3]).join(',')==='-2,3'?'right':'swap';},
    'basis-redundant':function(){return P.det2([1,0],[0,1])!==0?'no':'yes';},
    'basis-complex':function(){return P.det2([1,0],[0,1])!==0?'two':'one';},
    'dot-orthogonal':function(){return P.dot([2,1],[1,-2])===0?'zero':'four';},
    'dot-proj':function(){return P.projection([3,4],[1,0]).join(',')==='3,0'?'right':'all';},
    'dot-norm':function(){return P.norm([3,4])===5?'five':'seven';},
    'dot-complex':function(){return P.dot([1,1],[1,1])===2?'two':'zero';},
    'cross-order':function(){return P.cross([0,1,0],[1,0,0])[2]===-1?'minus':'plus';},
    'cross-area':function(){return String(P.norm(P.cross([2,0,0],[0,3,0])))==='6'?'six':'five';},
    'cross-plane':function(){return P.dot([0,0,1],[0,0,2])===2?'two':'zero';},
    'cross-distance':function(){return String(P.planeDistance([4,1,7],[0,0,2],[1,0,0],[0,1,0]))==='5'?'five':'seven';}
  };
  Object.keys(data).forEach(function(group){data[group].forEach(function(c){c.answer=computed[c.id]();});});
  function rand(n){return 1+Math.floor(Math.random()*n);}
  var generators={
    span:function(){var a=[rand(3),rand(3)],parallel=Math.random()<0.5,b=parallel?P.scale(a,2):[a[0]+1,a[1]];
      if(!parallel&&P.det2(a,b)===0)b=[a[0],a[1]+1];
      var dep=P.det2(a,b)===0;
      return mk('gen-span','5.1','Fresh span check','Do a=('+a.join(',')+') and b=('+b.join(',')+') span ℝ²?',[["yes","Yes"],["no","No"]],dep?'no':'yes','det(a,b)='+mn(P.det2(a,b))+'. A zero determinant means one direction; a non-zero determinant gives a basis of ℝ².',[[a,'a'],[b,'b']],[[P.add(a,b),'a+b']],'det = '+mn(P.det2(a,b)));},
    basis:function(){var alpha=rand(4),beta=rand(4),a=[0,1],b=[1,1],x=P.add(P.scale(a,alpha),P.scale(b,beta)),key=alpha+','+beta;
      return mk('gen-basis','5.2','Fresh coordinates','In basis (0,1),(1,1), which coefficients give x=('+x.join(',')+')?',[[key,'('+key+')'],[beta+','+alpha,'('+beta+','+alpha+')'],[(alpha+1)+','+beta,'('+(alpha+1)+','+beta+')']].filter(function(o,j,all){return all.findIndex(function(t){return t[0]===o[0];})===j;}),key,'Solve x=α(0,1)+β(1,1): β='+x[0]+' and α='+x[1]+'−'+x[0]+'='+alpha+'.',[[a,'b₁'],[b,'b₂']],[[x,'x']],'coordinates ('+key+')');},
    dot:function(){var a=rand(4),b=rand(4),x=[a,b],y=[1,0],v=P.dot(x,y),key=String(v);
      return mk('gen-dot','5.4','Fresh projection','Project x=('+x.join(',')+') onto the horizontal unit direction. What is its horizontal component?',[[key,key],[String(v+1),String(v+1)],[String(b),String(b)]].filter(function(o,j,all){return all.findIndex(function(t){return t[0]===o[0];})===j;}),key,'〈x,(1,0)〉='+v+', so the projection is ('+v+',0).',[[x,'x']],[[P.projection(x,y),'projection']],'horizontal component '+v);},
    cross:function(){var a=rand(4),b=rand(4),v=[a,0,0],w=[0,b,0],z=P.cross(v,w)[2],key=String(z);
      return mk('gen-cross','5.5','Fresh normal','For v=('+v.join(',')+') and w=('+w.join(',')+'), what is the x₃ component of v×w?',[[key,key],[String(-z),mn(-z)],['0','0']],key,'v×w=(0,0,'+z+'). Swapping order would give '+mn(-z)+'.',[[[a,0],'v'],[[0,b],'w']],[[[0,0],'normal']],'normal x₃ = '+z);}
  };
  Object.keys(data).forEach(function(id){
    var root=document.querySelector('[data-experiment="'+id+'"]'),svg=root.querySelector('svg'),current=null;
    function display(spec,phase,said){draw(svg,spec,phase,said);}
    function setup(c){current=c.spec;c.stage();}
    function sandbox(){
      root.classList.add('sandbox-open');
      var select=root.querySelector('[data-control="case"]'),own=root.querySelectorAll('[data-own]'),msg=root.querySelector('[data-own-msg]');
      function update(){
        var a=[Number(own[0].value),Number(own[1].value)],b=[Number(own[2].value),Number(own[3].value)];
        if(Array.from(own).some(function(input){return input.value.trim()==='';})||a.concat(b).some(function(v){return !Number.isFinite(v)||Math.abs(v)>20;})){msg.textContent='Enter four finite components between −20 and 20.';return;}
        if(id==='dot'&&P.norm(b)===0){msg.textContent='The projection direction must be non-zero.';display({aria:'Projection undefined for zero direction',given:[[a,'a']],result:[],note:'Choose a non-zero direction'},1,null);return;}
        var c=data[id][Number(select.value)],out,note;
        if(id==='span'){out=[P.add(a,b),'a+b'];note='det(a,b) = '+r6(P.det2(a,b))+(P.det2(a,b)===0?' · dependent':' · independent');}
        if(id==='basis'){var xy=P.coordinates(a,b,[3,2]);out=[[3,2],'x=(3,2)'];note=xy?'coordinates: ('+xy.map(function(v){return mn(+v.toFixed(2));}).join(', ')+')':'dependent: no basis';}
        if(id==='dot'){out=[P.projection(a,b)||[0,0],'projection'];note='a·b = '+r6(P.dot(a,b))+'; ‖a‖ = '+P.norm(a).toFixed(2);}
        if(id==='cross'){var cr=P.cross([a[0],a[1],0],[b[0],b[1],0]);out=[[0,0],'normal'];note='normal along x₃: '+r6(cr[2]);}
        var spec={aria:'Your vector experiment',given:[[a,'a'],[b,'b']],result:[out],note:note,kind:id==='cross'?'cross':null,normal:id==='cross'?cr[2]:null,givenText:'a=('+a.join(',')+'), b=('+b.join(',')+')'};
        msg.textContent=note;display(spec,1,null);
      }
      if(!select._bound){select._bound=true;select.addEventListener('change',function(){var sample=data[id][Number(select.value)].spec.given; if(sample.length>=1){own[0].value=sample[0][0][0];own[1].value=sample[0][0][1];own[2].value=sample.length>=2?sample[1][0][0]:1;own[3].value=sample.length>=2?sample[1][0][1]:0;} update();});own.forEach(function(input){input.addEventListener('input',update);});}
      update();
    }
    function wrap(c){var said=null;return Object.assign({},c,{stage:function(){said=null;display(c.spec,0,null);},preview:function(key){var o=c.options.find(function(item){return item[0]===key;});said=o&&o[1];display(c.spec,0,said);},reveal:function(){return Lab.tween(1400,function(t){display(c.spec,t,said);}).then(function(){display(c.spec,1,said);});}});}
    Lab.experiment({id:id,title:root.querySelector('h2').textContent,card:root.querySelector('.challenge'),lock:function(){},setup:setup,sandbox:sandbox,generate:function(){return wrap(generators[id]());},challenges:data[id].map(wrap)});
  });
})();
