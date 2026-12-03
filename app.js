"use strict";
const G = 9.8;
const surfaces = { wood: { name: "木板", mu: .30 }, rubber: { name: "橡胶", mu: .80 }, ice: { name: "冰面", mu: .05 } };
const state = { massKg: 2, surfaceKey: "wood", pullN: 0, velocity: 0, position: 27, speed: 1, running: false, records: [], lastFrame: 0, frame: 0 };
const el = id => document.getElementById(id);
function calculatePhysics({ massKg, mu, pullN, velocity }) {
  const normalN = massKg * G;
  const frictionLimitN = mu * normalN;
  const moving = Math.abs(velocity) > .0001;
  const frictionN = moving ? frictionLimitN : Math.min(pullN, frictionLimitN);
  const netForceN = moving ? pullN - Math.sign(velocity) * frictionLimitN : Math.max(0, pullN - frictionLimitN);
  return { normalN, frictionN, frictionLimitN, netForceN, accelerationMps2: netForceN / massKg, velocityMps: velocity };
}
function currentPhysics() { return calculatePhysics({ massKg: state.massKg, mu: surfaces[state.surfaceKey].mu, pullN: state.pullN, velocity: state.velocity }); }
function fmt(n, places = 1) { return (Math.abs(n) < .0005 ? 0 : n).toFixed(places); }
function render() {
  const surface = surfaces[state.surfaceKey], physics = currentPhysics();
  el("mass-output").textContent = `${fmt(state.massKg)} kg`;
  el("pull-output").textContent = `${Math.round(state.pullN)} N`;
  el("mu-output").textContent = `μ = ${surface.mu.toFixed(2)}`;
  el("stage-mu").textContent = surface.mu.toFixed(2);
  el("surface-name").textContent = `${surface.name}接触面`;
  el("block-weight").textContent = `${fmt(state.massKg)} kg`;
  el("normal-value").textContent = fmt(physics.normalN);
  el("friction-value").textContent = fmt(physics.frictionN);
  el("pull-value").textContent = fmt(state.pullN, 0);
  el("velocity-value").textContent = fmt(state.velocity, 2);
  el("accel-note").textContent = `加速度 ${fmt(physics.accelerationMps2, 2)} m/s²`;
  el("friction-note").textContent = Math.abs(state.velocity) > .001 ? "方向与运动相反" : "静止时摩擦力与拉力平衡";
  el("formula-value").textContent = `${fmt(physics.frictionLimitN)} N`;
  el("gauge-value").textContent = Math.round(state.pullN);
  el("gauge").setAttribute("aria-label", `拖动测力计改变拉力，当前 ${Math.round(state.pullN)} 牛顿；方向键可微调`);
  el("pull-force").value = Math.round(state.pullN);
  el("block").style.left = `${state.position}%`;
  el("gauge").style.left = `calc(${state.position}% + 83px)`;
  el("pull-arrow").style.left = `calc(${state.position}% + 33px)`;
  el("pull-arrow").style.opacity = state.pullN ? "1" : ".3";
  el("simulation").className = `simulation ${state.surfaceKey === "wood" ? "" : state.surfaceKey} ${state.running && state.velocity > .01 ? "moving" : ""}`;
  el("sim-status").textContent = state.running ? "● 实验进行中" : "● 待开始";
  el("run").textContent = state.running ? "Ⅱ 暂停实验" : "▶ 开始实验";
}
function tick(time) {
  if (!state.running) return;
  const dt = state.lastFrame ? Math.min((time - state.lastFrame) / 1000, .04) * state.speed : 0;
  state.lastFrame = time;
  const oldVelocity = state.velocity;
  state.velocity += currentPhysics().accelerationMps2 * dt;
  if (oldVelocity > 0 && state.velocity < 0 || Math.abs(state.velocity) < .002) state.velocity = 0;
  state.position = Math.min(72, state.position + Math.max(0, state.velocity) * dt * 2.1);
  if (state.position >= 72) { state.velocity = 0; pauseSimulation(); return; }
  render();
  state.frame = requestAnimationFrame(tick);
}
function startSimulation() { if (state.running) return; state.running = true; state.lastFrame = 0; render(); state.frame = requestAnimationFrame(tick); }
function pauseSimulation() { state.running = false; cancelAnimationFrame(state.frame); render(); }
function resetSimulation() {
  pauseSimulation();
  Object.assign(state, { massKg: 2, surfaceKey: "wood", pullN: 0, velocity: 0, position: 27, speed: 1, lastFrame: 0 });
  el("mass").value = 2; el("pull-force").value = 0; el("speed").value = 1;
  selectSurface("wood"); render();
}
function selectSurface(key) {
  if (!surfaces[key]) return;
  state.surfaceKey = key;
  document.querySelectorAll(".material").forEach(button => { const selected = button.dataset.surface === key; button.classList.toggle("selected", selected); button.setAttribute("aria-pressed", String(selected)); });
  render();
}
function addSample() {
  const physics = currentPhysics(), surface = surfaces[state.surfaceKey];
  state.records.push({ index: state.records.length + 1, massKg: state.massKg, surfaceName: surface.name, mu: surface.mu, pullN: state.pullN, normalN: physics.normalN, frictionN: physics.frictionN, velocityMps: state.velocity });
  renderRecords(); renderChart();
}
function renderRecords() {
  const records = state.records;
  el("record-count").textContent = `共 ${records.length} 组数据`;
  el("clear-records").disabled = el("export").disabled = records.length === 0;
  el("records-body").innerHTML = records.length ? records.map(r => `<tr><td>${String(r.index).padStart(2,"0")}</td><td>${fmt(r.massKg)} kg</td><td>${r.surfaceName}</td><td>${r.mu.toFixed(2)}</td><td>${fmt(r.normalN)} N</td><td><strong>${fmt(r.frictionN)} N</strong></td><td>${fmt(r.velocityMps,2)} m/s</td></tr>`).join("") : '<tr class="empty-row"><td colspan="7">还没有实验数据，点击“记录本次数据”开始观察</td></tr>';
}
function renderChart() {
  const records = state.records, root = el("chart-content"), NS = "http://www.w3.org/2000/svg";
  root.replaceChildren(); el("chart-empty").hidden = records.length > 0;
  if (!records.length) { el("chart-average").textContent = "平均值 —"; return; }
  const add = (tag, attrs, value) => { const node = document.createElementNS(NS, tag); for (const [name, attr] of Object.entries(attrs)) node.setAttribute(name, attr); if (value != null) node.textContent = value; root.append(node); };
  const max = Math.max(10, ...records.map(r => r.frictionN)) * 1.2, plotHeight = 136, slot = 314 / records.length;
  for (let i=0; i<=3; i++) { const y=16+i*plotHeight/3; add("line",{x1:38,x2:352,y1:y,y2:y,class:"chart-axis"}); add("text",{x:30,y:y+3,"text-anchor":"end",class:"chart-label"},fmt(max*(1-i/3),0)); }
  records.forEach((r,i) => { const barWidth=Math.min(25,slot*.58), x=38+i*slot+(slot-barWidth)/2, h=r.frictionN/max*plotHeight, y=152-h; add("rect",{x,y,width:barWidth,height:Math.max(2,h),rx:3,class:`chart-bar ${i===records.length-1?"latest":""}`}); if (records.length<=8) add("text",{x:x+barWidth/2,y:Math.max(11,y-4),"text-anchor":"middle",class:"chart-label"},fmt(r.frictionN)); add("text",{x:x+barWidth/2,y:172,"text-anchor":"middle",class:"chart-label"},`#${r.index}`); });
  el("chart-average").textContent = `平均值 ${fmt(records.reduce((sum,r)=>sum+r.frictionN,0)/records.length)} N`;
}
function csvCell(value) { const s=String(value); return /[",\r\n]/.test(s) ? `"${s.replaceAll('"','""')}"` : s; }
function exportCsv() {
  if (!state.records.length) return;
  const rows=[["序号","物块质量 (kg)","接触面","滑动摩擦系数","支持力 (N)","滑动摩擦力 (N)","拉力 (N)","速度 (m/s)"],...state.records.map(r=>[r.index,fmt(r.massKg),r.surfaceName,r.mu.toFixed(2),fmt(r.normalN),fmt(r.frictionN),fmt(r.pullN,0),fmt(r.velocityMps,2)])];
  const url=URL.createObjectURL(new Blob(["\uFEFF"+rows.map(row=>row.map(csvCell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a"); link.href=url; link.download="滑动摩擦力实验记录.csv"; document.body.append(link); link.click(); link.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000);
}
el("mass").addEventListener("input",e=>{state.massKg=Number(e.target.value);render();});
el("pull-force").addEventListener("input",e=>{state.pullN=Number(e.target.value);render();});
el("speed").addEventListener("change",e=>{state.speed=Number(e.target.value);});
document.querySelectorAll(".material").forEach(button=>button.addEventListener("click",()=>selectSurface(button.dataset.surface)));
el("run").addEventListener("click",()=>state.running?pauseSimulation():startSimulation());
el("reset").addEventListener("click",resetSimulation);
el("sample").addEventListener("click",addSample);
el("clear-records").addEventListener("click",()=>{state.records=[];renderRecords();renderChart();});
el("export").addEventListener("click",exportCsv);
let dragStart=0,dragForce=0;
el("gauge").addEventListener("pointerdown",e=>{dragStart=e.clientX;dragForce=state.pullN;el("gauge").setPointerCapture(e.pointerId);});
el("gauge").addEventListener("pointermove",e=>{if(!el("gauge").hasPointerCapture(e.pointerId))return;state.pullN=Math.max(0,Math.min(100,dragForce+(e.clientX-dragStart)*.45));render();});
el("gauge").addEventListener("keydown",e=>{const step={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(!step)return;e.preventDefault();state.pullN=Math.max(0,Math.min(100,state.pullN+step));render();});
render();renderRecords();renderChart();
