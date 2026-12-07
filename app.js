"use strict";
const byId = id => document.getElementById(id);
const tau = Math.PI * 2;

function surface(canvas) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(w * pixelRatio);
  const height = Math.round(h * pixelRatio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return {w, h, ctx};
}

function runSignalLab() {
  const canvas = byId("signal");
  const motion = byId("motion");
  const frequency = byId("frequency");
  const modes = [...document.querySelectorAll("[data-view]")];
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let running = !preference.matches, visible = false, view = "surface";
  let frame = 0, lastTime = 0, phase = 0;

  function draw() {
    const {w, h, ctx} = surface(canvas);
    if (!w || !h) return;
    const rate = Number(frequency.value);
    const waveColor = ctx.createLinearGradient(w * .08, 0, w * .94, h * .45);
    waveColor.addColorStop(0, "#78ead9");
    waveColor.addColorStop(.34, "#95bcff");
    waveColor.addColorStop(.65, "#bf97ff");
    waveColor.addColorStop(1, "#efa5dc");
    ctx.lineJoin = "round";
    if (view === "scope") {
      for (let band = 0; band < 17; band++) {
        ctx.beginPath();
        const u = band / 16;
        for (let j = 0; j <= 200; j++) {
          const t = j / 200;
          const envelope = Math.pow(Math.sin(t * Math.PI), .8);
          const signal = Math.sin(t * tau * rate + phase + u * 1.5) * .72
                       + Math.sin(t * tau * (rate + 1) - phase * .5 + u * 2.1) * .28;
          const x = (.045 + .91 * t) * w;
          const y = (.47 + .14 * (u - .5) + .33 * signal * envelope) * h;
          if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = waveColor;
        ctx.globalAlpha = .23 + .7 * u;
        ctx.lineWidth = band === 16 ? 2 : 1;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }
    // Draw the far rows first. The dark fill hides wire lines behind each ridge.
    for (let row = 0; row <= 54; row++) {
      const z = row / 54;
      const ridge = .32 + .13 * Math.sin(z * 5.6 + phase * .38);
      const ridge2 = .65 + .09 * Math.cos(z * 7.1 - phase * .28);
      ctx.beginPath();
      let firstX = 0, lastX = 0;
      for (let col = 0; col <= 116; col++) {
        const t = col / 116;
        const peak = Math.exp(-Math.pow((t-ridge) / .15, 2)) * (.48 + .48 * Math.sin(z * 4.8 + .4));
        const peak2 = Math.exp(-Math.pow((t-ridge2) / .14, 2)) * (.48 + .26 * Math.cos(z * 6 - .7));
        const edge = Math.sin(Math.PI * t);
        const ripple = .053 * Math.sin(t * tau * rate + z * 8 + phase) + .021 * Math.cos(t * 27 - z * 4);
        const elev = (peak + peak2 + ripple) * edge * (.64 + .36 * Math.sin(Math.PI * z));
        const x = w * (.11 + .79*t + (z-.5)*(.13*t-.18));
        const y = h * (.45 + .48*z - .115*t - .45*elev);
        if (col === 0) { ctx.moveTo(x,y); firstX=x; } else ctx.lineTo(x,y);
        lastX=x;
      }
      // Keep the stroke on the crest and the cover underneath it.
      ctx.strokeStyle = waveColor;
      ctx.lineWidth = 1.1 + .6 * z;
      ctx.stroke();
      ctx.lineTo(lastX, h * .815);
      ctx.lineTo(firstX, h * .93);
      ctx.closePath();
      ctx.fillStyle = "#10111d";
      ctx.fill();
    }
  }
  function tick(time) {
    frame = 0;
    if (!running || !visible || document.hidden) return;
    if (!lastTime || time - lastTime >= 32) {
      if (lastTime) phase += Math.min((time-lastTime) / 1000, .13) * 1.04;
      lastTime = time;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    const label = running ? "Pause visualization" : "Play visualization";
    motion.textContent = running ? "Pause" : "Play";
    motion.setAttribute("aria-label", label);
    motion.title = label;
    draw();
    if (running && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  motion.onclick = () => { running = !running; sync(); };
  frequency.oninput = () => {
    const label = Number(frequency.value).toFixed(1);
    byId("freq-value").value = label;
    frequency.setAttribute("aria-valuetext", label);
    draw();
  };
  modes.forEach(button => button.onclick = () => {
    view = button.dataset.view;
    modes.forEach(other => other.setAttribute("aria-pressed", String(button === other)));
    canvas.setAttribute("aria-label", view === "scope" ? "Oscilloscope waveform" : "Wireframe signal surface");
    draw();
  });
  new ResizeObserver(draw).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(canvas);
  document.addEventListener("visibilitychange", sync);
  preference.addEventListener("change", () => { running = !preference.matches; sync(); });
  sync();
}
runSignalLab();

const quickButton = byId("shortcut-toggle");
const quickMenu = byId("shortcut-menu");
function setQuickLinks(open) {
  quickMenu.hidden = !open;
  quickButton.setAttribute("aria-expanded", String(open));
  if (open) quickMenu.querySelector("a").focus();
}
quickButton.onclick = () => setQuickLinks(quickMenu.hidden);
document.addEventListener("click", event => {
  if (!event.target.closest(".shortcuts") || event.target.closest("#shortcut-menu a")) setQuickLinks(false);
});
document.addEventListener("focusin", event => {
  if (!event.target.closest(".shortcuts")) setQuickLinks(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !quickMenu.hidden) {
    setQuickLinks(false);
    quickButton.focus();
  }
});
const sectionLinks = [...document.querySelectorAll(".nav nav a")];
const sectionNav = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      sectionLinks.forEach(link => {
        if (link.hash === "#" + entry.target.id) link.setAttribute("aria-current","location");
        else link.removeAttribute("aria-current");
      });
    }
  }
}, { rootMargin: "-15% 0px -60%" });
["main", "work", "experience", "about", "contact"].forEach(id => {
  const target = id === "main" ? document.querySelector(".hero") : byId(id);
  sectionNav.observe(target);
});
const melody=[[0,5,2],[2,4,1],[3,3,1],[4,2,2],[6,3,1],[7,4,1],[8,3,2],[10,1,2],[12,2,2],[14,0,2],[0,7,4],[4,6,4],[8,7,4],[12,5,4],[0,2,1],[2,1,1],[5,0,1],[9,5,1],[11,4,1],[14,3,2]];
for(const [start,pitch,length] of melody){const el=document.createElement("i");el.className="note"+(pitch>=5?" low":"");Object.assign(el.style,{left:start*6.25+"%",top:(pitch*12.5+2)+"%",width:(length*6.25-.9)+"%"});byId("roll").append(el)}
const series=[[17169,25081],[0,0],[8648,10641],[30031,28077],[26851,27877],[18158,22213],[40819,22864],[24199,20883],[0,98],[6951,11830],[23152,21459],[25234,27369],[20078,21755],[32397,25518],[22946,29368],[0,98],[19896,10579],[15149,28197],[16518,27731],[26588,23485],[32582,25915],[33392,27996],[0,98],[23051,11584],[16342,21800],[21539,22635],[35677,27897],[37934,25766],[23806,25240],[0,98],[19609,18732],[32026,22273],[26751,23940],[28989,25186],[30119,25874],[20184,28901],[0,98],[18447,12728],[24476,24031],[29885,27801],[38273,25030],[22783,25858],[14120,21803],[0,0],[10286,12577],[27910,27764],[25863,24872],[24395,25462],[24787,28815],[25507,20351],[0,98],[11308,13083],[37528,22802],[27707,29135],[40989,29309],[27461,29523]];
function drawChart(){
  const {ctx,w,h}=surface(byId("chart"));ctx.lineWidth=.7;ctx.strokeStyle="#446779";
  for(let i=1;i<5;i++){ctx.beginPath();ctx.moveTo(0,h*i/5);ctx.lineTo(w,h*i/5);ctx.stroke()}
  [1,0].forEach(k=>{ctx.strokeStyle=k?"#aea0ff":"#83efde";ctx.lineWidth=k?1.7:2.25;ctx.beginPath();series.forEach((p,i)=>{const x=2+i*(w-4)/(series.length-1),y=h-4-p[k]*(h-8)/60000;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke()})
}
new ResizeObserver(drawChart).observe(byId("chart"));
const glyphs=[["01110","11001","00001","00010","00100","01000","11111"],["01110","10001","10001","01110","10001","10001","01110"],["11111","00001","00010","00110","00100","01000","01000"]];
for(const g of glyphs){const c=document.createElement("canvas");c.className="digit";c.width=c.height=120;const ctx=c.getContext("2d");ctx.strokeStyle="#453438";ctx.lineWidth=.6;for(let i=0;i<120;i+=6){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,120);ctx.moveTo(0,i);ctx.lineTo(120,i);ctx.stroke()}ctx.fillStyle="#f1b99d";g.forEach((row,y)=>Array.from(row).forEach((v,x)=>{if(v==="1")ctx.fillRect(30+x*12,18+y*12,12,12)}));byId("digits").append(c)}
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
