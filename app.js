"use strict";
const byId = id => document.getElementById(id);
const tau = Math.PI * 2;
const dot = (a,b) => a.reduce((n,v,i)=>n+v*b[i],0);
const unit = a => a.map(v=>v/Math.hypot(...a));
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const ring = t => [(2+.88*Math.cos(3*t))*Math.cos(2*t),(2+.88*Math.cos(3*t))*Math.sin(2*t),1.12*Math.sin(3*t)];
const rows = 110, cols = 20;
const mesh = Array.from({length:rows},(_,i)=>{
  const t=i*tau/rows, p=ring(t), next=ring(t+.001), prev=ring(t-.001);
  const tangent=unit(next.map((v,k)=>v-prev[k]));
  const normal=unit(cross(tangent,[0,0,1])), side=cross(tangent,normal);
  return Array.from({length:cols},(_,j)=>p.map((v,k)=>v+.59*(Math.cos(j*tau/cols)*normal[k]+Math.sin(j*tau/cols)*side[k])));
});
const knot=byId("knot");
let angle=-.22;
function surface(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
  const ctx=canvas.getContext("2d");ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
  return {w,h,ctx};
}
function drawKnot(){
  const {w,h,ctx}=surface(knot);
  const pts=mesh.map(row=>row.map(([x,y,z])=>{
    const X=x*Math.cos(angle)+z*Math.sin(angle), Z=z*Math.cos(angle)-x*Math.sin(angle);
    const Y=y*.91-Z*.415, depth=y*.415+Z*.91;
    return [X*.92-Y*.392,X*.392+Y*.92,depth];
  }));
  const flat=pts.flat(), xs=flat.map(p=>p[0]),ys=flat.map(p=>p[1]);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
  const scale=Math.min(w*.86/(right-left),h*.78/(bottom-top)),cx=w/2-scale*(left+right)/2,cy=h/2-scale*(top+bottom)/2;
  const faces=[];
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const a=pts[i][j],b=pts[(i+1)%rows][j],c=pts[(i+1)%rows][(j+1)%cols],d=pts[i][(j+1)%cols];
    const normal=unit(cross(b.map((v,k)=>v-a[k]),d.map((v,k)=>v-a[k])));
    faces.push({p:[a,b,c,d],z:(a[2]+b[2]+c[2]+d[2])/4,light:Math.abs(dot(normal,[-.35,-.55,.75]))});
  }
  faces.sort((a,b)=>a.z-b.z);ctx.lineWidth=Math.max(.6,w*.0015);ctx.lineJoin="round";
  for(const f of faces){
    const light=.61+.39*f.light;
    ctx.fillStyle='rgb('+[204,234,139].map(v=>Math.round(v*light)).join(',')+')';
    ctx.strokeStyle="#34452c";ctx.beginPath();
    f.p.forEach(([x,y],i)=>i?ctx.lineTo(cx+x*scale,cy+y*scale):ctx.moveTo(cx+x*scale,cy+y*scale));
    ctx.closePath();ctx.fill();ctx.stroke();
  }
}
let lastX=null, frame=0;
function scheduleDraw(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;drawKnot()})}
knot.addEventListener("pointerdown",event=>{lastX=event.clientX;knot.setPointerCapture(event.pointerId)});
knot.addEventListener("pointermove",event=>{if(lastX!==null){angle+=(event.clientX-lastX)*.009;lastX=event.clientX;scheduleDraw()}});
knot.addEventListener("lostpointercapture",()=>{lastX=null});
knot.addEventListener("keydown",event=>{if(["ArrowLeft","ArrowRight"].includes(event.key)){event.preventDefault();angle+=event.key==="ArrowRight"?.2:-.2;scheduleDraw()}});
byId("rotate").onclick=()=>{angle+=Math.PI/6;scheduleDraw()};
new ResizeObserver(scheduleDraw).observe(knot);

const melody=[[0,5,2],[2,4,1],[3,3,1],[4,2,2],[6,3,1],[7,4,1],[8,3,2],[10,1,2],[12,2,2],[14,0,2],[0,7,4],[4,6,4],[8,7,4],[12,5,4],[0,2,1],[2,1,1],[5,0,1],[9,5,1],[11,4,1],[14,3,2]];
for(const [start,pitch,length] of melody){const el=document.createElement("i");el.className="note"+(pitch>=5?" low":"");Object.assign(el.style,{left:start*6.25+"%",top:(pitch*12.5+2)+"%",width:(length*6.25-.9)+"%"});byId("roll").append(el)}
const series=[[17169,25081],[0,0],[8648,10641],[30031,28077],[26851,27877],[18158,22213],[40819,22864],[24199,20883],[0,98],[6951,11830],[23152,21459],[25234,27369],[20078,21755],[32397,25518],[22946,29368],[0,98],[19896,10579],[15149,28197],[16518,27731],[26588,23485],[32582,25915],[33392,27996],[0,98],[23051,11584],[16342,21800],[21539,22635],[35677,27897],[37934,25766],[23806,25240],[0,98],[19609,18732],[32026,22273],[26751,23940],[28989,25186],[30119,25874],[20184,28901],[0,98],[18447,12728],[24476,24031],[29885,27801],[38273,25030],[22783,25858],[14120,21803],[0,0],[10286,12577],[27910,27764],[25863,24872],[24395,25462],[24787,28815],[25507,20351],[0,98],[11308,13083],[37528,22802],[27707,29135],[40989,29309],[27461,29523]];
function drawChart(){
  const {ctx,w,h}=surface(byId("chart"));ctx.lineWidth=.7;ctx.strokeStyle="#90adc3";
  for(let i=1;i<5;i++){ctx.beginPath();ctx.moveTo(0,h*i/5);ctx.lineTo(w,h*i/5);ctx.stroke()}
  [1,0].forEach(k=>{ctx.strokeStyle=k?"#718da8":"#33679a";ctx.lineWidth=k?1.7:2.25;ctx.beginPath();series.forEach((p,i)=>{const x=2+i*(w-4)/(series.length-1),y=h-4-p[k]*(h-8)/60000;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke()})
}
new ResizeObserver(drawChart).observe(byId("chart"));
const glyphs=[["01110","11001","00001","00010","00100","01000","11111"],["01110","10001","10001","01110","10001","10001","01110"],["11111","00001","00010","00110","00100","01000","01000"]];
for(const g of glyphs){const c=document.createElement("canvas");c.className="digit";c.width=c.height=120;const ctx=c.getContext("2d");ctx.strokeStyle="#dfc6b5";ctx.lineWidth=.6;for(let i=0;i<120;i+=6){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,120);ctx.moveTo(0,i);ctx.lineTo(120,i);ctx.stroke()}ctx.fillStyle="#654337";g.forEach((row,y)=>Array.from(row).forEach((v,x)=>{if(v==="1")ctx.fillRect(30+x*12,18+y*12,12,12)}));byId("digits").append(c)}
const projects={
 counter:{title:"CounterTone",type:"GENERATIVE AI / MUSIC",body:["Start with a key, a mood, and the instruments you want to hear. CounterTone retrieves arrangement examples from nine musical styles and uses them to guide an LLM as it writes each instrument’s part.","Each part exports as a separate MIDI file. Open them in your digital audio workstation to edit the notes, swap sounds, and keep arranging."],stack:"Python · Groq API · RAG · MIDI"},
 retail:{title:"Retail Sales Forecasting",type:"MACHINE LEARNING / DATA",body:["I built a pipeline that uses a UK online retailer’s past transactions to forecast unit sales one day ahead. I compared decision trees and random forests with two baselines across three chronological validation windows.","On the final 56-day test period, the selected random forest averaged 4,615 units of absolute error per day, 15.2% lower than the same-day-last-week baseline. The project card plots actual and predicted units from that test."],stack:"Python · Pandas · scikit-learn · SQLite",repo:"sales-forecasting-pipeline"},
 digit:{title:"Handwritten Digit Recognition",type:"DEEP LEARNING / VISION",body:["I trained a convolutional neural network on MNIST, using convolution, pooling, dropout, and dense layers to classify handwritten digits.","In the Streamlit interface, a user uploads a digit image. OpenCV preprocesses it for the model, and the app displays the predicted digit and its confidence score."],stack:"Python · TensorFlow / Keras · OpenCV · Streamlit",repo:"handwritten-digit-recognition"}
};
const dialog=byId("project");
for(const button of document.querySelectorAll("[data-project]"))button.onclick=()=>{
  const p=projects[button.dataset.project];byId("project-type").textContent=p.type;byId("project-title").textContent=p.title;
  const content=p.body.map(text=>{const el=document.createElement("p");el.textContent=text;return el});
  const stack=document.createElement("strong");stack.textContent=p.stack;byId("project-body").replaceChildren(...content,stack);
  byId("project-links").replaceChildren();
  if(p.repo){const a=document.createElement("a");a.className="btn dark";a.href="https://github.com/Udbhav-deva/"+p.repo;a.textContent="View repository";byId("project-links").append(a)}
  dialog.showModal();
};
byId("close").onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}};
