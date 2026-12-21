/* APDR Chapter 12: trace operation counts, cases, bounds, and nested scans. */
(function () {
  var defs = {
    counting: { ref:"12.1", rows:[
      ["Timing result","The timing example prints the converted temperature, then a second value: the end reading minus the start reading. What does that second value measure?","Elapsed time in seconds","Subtract the start reading from the end reading; the conversion result is separate.","The converted temperature","The operation count"],
      ["mysum(3) rounds","How many loop rounds does range(x + 1) run when x is 3?","4","The values are 0, 1, 2, and 3.","3","1"],
      ["mysum(3) count","Count one initialisation plus three steps per round (loop binding, addition, assignment), leaving out range setup and return. How many selected steps does mysum(3) use?","13","One initialisation plus three steps in each of four rounds gives 1 + 3 · 4. Slide 9 writes 1 + 3x, which counts x rounds, but range(x + 1) runs x + 1 rounds, so 10 is one round short.","12","10"],
      ["Count convention","Why can two operation counts for the same code differ?","They can count different selected steps","The count depends on the implementation and the stated convention.","The computer changes the count","A count is elapsed time"] ] },
    search: { ref:"12.2", rows:[
      ["Front hit","In a nonempty list, how many equality checks find a target at the front?","1","The first comparison matches.","The list length","0"],
      ["Last hit","How many equality checks does a search of a length-4 list make when its first match is the last item?","4","The search reaches each item through the last position.","3","1"],
      ["Miss","For a list of length 4, how many checks does a miss make?","4","A miss visits the entire list.","2","0"],
      ["Average assumption","For length 4, guaranteed hits at equally likely positions average how many checks?","2.5","The costs 1, 2, 3, 4 have mean (1 + 4) / 2.","2","4"] ] },
    growth: { ref:"12.3", rows:[
      ["Witness threshold","For n ≥ 1, which constant c proves n + 1 ≤ c · n?","2","Since 1 ≤ n, n + 1 ≤ 2n.","1","0.5"],
      ["Dominant term","For 5n² + 3n + 8, which term determines the Big O class?","n²","The squared term grows faster than the linear and fixed terms.","3n","8"],
      ["Valid bound","For n ≥ 1, what class bounds n² + n?","O(n²)","Since n ≤ n², the sum is at most 2n².","O(n)","O(1)"],
      ["Bound meaning","What must a Big O upper bound do beyond its threshold?","Stay at or above the cost","The inequality must hold for every n from the threshold onwards.","Hold for one input","Describe only elapsed seconds"] ] },
    combine: { ref:"12.4", rows:[
      ["Sequential calls","At n = 4, how many calls do loops of n and n² calls make in sequence?","20","The costs add: 4 + 16.","16","8"],
      ["Nested calls","At n = 4, how many calls occur in two fully nested loops of range(n)?","16","Four outer rounds each contain four inner rounds.","8","20"],
      ["Zero input","How many prints do sequential and nested examples make at n = 0?","0","Both ranges are empty.","1","2"],
      ["Growth class","What is the class of n + n² for large n?","O(n²)","The squared term dominates the sum.","O(n)","O(1)"] ] },
    nested: { ref:"12.7", rows:[
      ["One inner scan","If L2 has length 4, what is the maximum equality count for one inner search?","4","One scan can compare against every L2 entry.","3","8"],
      ["Two lengths","For lengths 3 and 4, what comparison cap does the subset test have?","12","At most three searches each make four checks.","7","24"],
      ["Identical lists","For identical duplicate-free lists of length 4, how many equality checks occur?","10","Matches are at positions 1 through 4, giving 1 + 2 + 3 + 4.","16","8"],
      ["Tight class","What is the tight worst-case class for the subset test at equal lengths n?","Θ(n²)","The count never exceeds n², and identical duplicate-free lists already need n(n + 1)/2, which is at least n²/2. Both are multiples of n².","Θ(n)","Θ(1)","12.8"] ] }
  };
  function esc(s) { return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;"); }
  function mount(id) {
    var def=defs[id], section=document.querySelector('[data-experiment="'+id+'"]'), form=section.querySelector("form"), canvas=section.querySelector("canvas"), msg=form.querySelector("[data-own-msg]"), state={rows:[],progress:1,result:""};
    function paint(){var ctx=canvas.getContext("2d"),w=canvas.width=Math.max(320,canvas.clientWidth||600),h=canvas.height=Math.max(240,canvas.clientHeight||320),css=getComputedStyle(document.body);ctx.fillStyle=css.getPropertyValue("--paper").trim()||"#fff";ctx.fillRect(0,0,w,h);ctx.font="600 14px ui-monospace, monospace";ctx.fillStyle=css.getPropertyValue("--ink").trim()||"#10243d";state.rows.slice(0,Math.max(1,Math.ceil(state.rows.length*state.progress))).forEach(function(row,i){ctx.fillText(row,18,32+i*30,w-36);});if(state.result){ctx.font="700 15px sans-serif";ctx.fillStyle=css.getPropertyValue("--act").trim()||"#04316a";ctx.fillText(state.result,18,h-24,w-36);}}
    function make(row,i){var opts=[[row[2],row[2]],[row[4],row[4]],[row[5],row[5]]],shift=(i+1)%3;opts=opts.slice(shift).concat(opts.slice(0,shift));return{id:id+"-"+(i+1),short:row[0],ref:row[6]||def.ref,prompt:row[1],answer:row[2],options:opts,why:"<p>"+esc(row[3])+"</p>",stage:function(){state.rows=["Question: "+row[1],"Trace: "+row[3]];state.progress=0;state.result="";paint();},preview:function(){},reveal:function(){return Lab.tween(650,function(t){state.progress=t;state.result=t>=1?"Result: "+row[2]:"";paint();});}};}
    Lab.experiment({id:id,title:section.querySelector("h2").textContent,card:section.querySelector(".challenge"),challenges:def.rows.map(make),setup:function(c){c.stage();},sandbox:function(){var v=form.querySelector("[data-f]").value.trim();state.rows=["Explore: "+(v||"enter an example"),"State the input size and count the chosen operations."];state.progress=1;state.result="Use the stated counting rule";if(msg)msg.textContent=v?"":"Enter a short example.";paint();},lock:function(on){form.querySelectorAll("input,select,button").forEach(function(el){el.disabled=on;});}});
    form.addEventListener("input",function(){if(!section.querySelector(".challenge .ch-go")){var v=form.querySelector("[data-f]").value.trim();state.rows=["Explore: "+(v||"enter an example"),"State the input size and count the chosen operations."];state.progress=1;state.result="Use the stated counting rule";if(msg)msg.textContent=v?"":"Enter a short example.";paint();}});
    state.rows=["Choose an answer, then reveal the reasoning."];paint();
  }
  Object.keys(defs).forEach(mount);
})();
