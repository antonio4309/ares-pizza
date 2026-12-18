"use strict";
const $ = s => document.querySelector(s);
const stage = $("#stage"), headline = $("#headline"), subline = $("#subline"),
  rail = $("#rail"), linesEl = $("#receiptLines"), totalEl = $("#totalEl"),
  ovenBtn = $("#ovenBtn"), pillCount = $("#pillCount"), live = $("#live"),
  pizza = $("#pizza"), timerCount = $("#timerCount"), timerHand = $("#timerHand");

const BASE = { name: '12" classic base', price: 9.50 };
const INGS = [
  { id:"sauce",     name:"Tomato sauce", short:"Sauce",     price:1.00, bowl:"assets/bowl-sauce.svg" },
  { id:"mozzarella",name:"Mozzarella",   short:"Mozzarella",price:2.50, bowl:"assets/bowl-mozzarella.svg" },
  { id:"pepperoni", name:"Pepperoni",    short:"Pepperoni", price:3.00, bowl:"assets/bowl-pepperoni.svg" },
  { id:"mushrooms", name:"Mushrooms",    short:"Mushroom",  price:1.80, bowl:"assets/bowl-mushrooms.svg" },
  { id:"basil",     name:"Basil",        short:"Basil",     price:1.20, bowl:"assets/bowl-basil.svg" },
];
/* scattered landing spots (% of pizza), hand-placed like the reel */
const SPOTS = {
  mozzarella:[[35,31],[59,27],[74,44],[28,54],[50,49],[68,65],[39,72],[57,79]],
  pepperoni:[[37,30],[63,28],[76,50],[26,52],[50,53],[67,72],[37,74],[53,81]],
  mushrooms:[[30,37],[56,31],[74,39],[41,57],[65,57],[32,70],[57,78],[76,66]],
  basil:[[39,33],[65,35],[28,57],[53,53],[73,61],[43,76],[63,80]],
};
const PIECE = {  /* real photo cut-outs: file prefix + width % of pizza */
  mozzarella:{ file:"mozzarella", w:25 }, pepperoni:{ file:"pepperoni", w:19.5 },
  mushrooms:{ file:"mushroom", w:19 },    basil:{ file:"basil", w:18 },
};
/* preload piece photos so drops never flash blank */
Object.values(PIECE).forEach(p=>{for(let i=1;i<=4;i++){const im=new Image();im.src=`assets/${p.file}-${i}.svg`;}});
["assets/baked.svg"].forEach(u=>{const im=new Image();im.src=u;});

const added = new Set();
let state = "closed"; // closed | open | oven | done
const money = n => "£" + n.toFixed(2);

/* build rail */
INGS.forEach(ing => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "ing"; b.dataset.id = ing.id;
  b.setAttribute("aria-label", `Drag ${ing.name} onto the pizza, or tap to add. ${money(ing.price)}`);
  b.setAttribute("aria-pressed", "false");
  b.innerHTML = `<span class="ing-bowl"><img src="${ing.bowl}" alt="" draggable="false"></span>
                 <span class="ing-name">${ing.short}</span><span class="ing-price">${money(ing.price)}</span>`;
  rail.appendChild(b);
  attachDrag(b, ing);
});

function setState(s, head, sub){
  state = s; stage.dataset.state = s;
  if (head) headline.textContent = head;
  if (sub) subline.textContent = sub;
}
function total(){ return BASE.price + INGS.filter(i=>added.has(i.id)).reduce((a,i)=>a+i.price,0); }
function renderReceipt(){
  const rows = [`<li><span>${BASE.name}</span><span>${money(BASE.price)}</span></li>`]
    .concat(INGS.filter(i=>added.has(i.id)).map(i=>`<li><span>${i.name}</span><span>${money(i.price)}</span></li>`));
  linesEl.innerHTML = rows.join("");
  totalEl.textContent = money(total());
  pillCount.textContent = added.size;
  INGS.forEach(i=>{
    const b = rail.querySelector(`[data-id="${i.id}"]`);
    b.classList.toggle("used", added.has(i.id));
    b.setAttribute("aria-pressed", added.has(i.id) ? "true" : "false");
  });
  if (state === "open"){
    ovenBtn.disabled = added.size === 0;
    ovenBtn.textContent = added.size === 0 ? "Drag a topping on first" : "Into the oven…";
  }
}
function announce(msg){ live.textContent = msg; }

function addIngredient(ing){
  if (added.has(ing.id) || state !== "open") return;
  added.add(ing.id);
  if (ing.id === "sauce"){
    document.querySelector(".sauce-img").classList.add("on");
  } else {
    const layer = document.querySelector(`.pieces[data-layer="${ing.id}"]`);
    layer.innerHTML = "";
    SPOTS[ing.id].forEach(([x,y], idx) => {
      const p = document.createElement("img");
      p.className = "piece"; p.alt = ""; p.draggable = false;
      p.src = `assets/${PIECE[ing.id].file}-${(idx % 4) + 1}.svg`;
      p.style.left = x + "%"; p.style.top = y + "%";
      p.style.width = PIECE[ing.id].w + "%";
      const rot = ((idx * 67) % 150) - 75;
      p.style.setProperty("--r", rot + "deg");
      p.style.setProperty("--r0", (rot - 70) + "deg");
      p.style.setProperty("--s", (0.86 + ((idx * 29) % 27) / 100).toFixed(2));
      p.style.setProperty("--flip", idx % 3 === 2 ? -1 : 1);
      p.style.transitionDelay = (idx * 80) + "ms";
      layer.appendChild(p);
      requestAnimationFrame(()=>requestAnimationFrame(()=>p.classList.add("landed")));
    });
  }
  renderReceipt();
  announce(`${ing.name} added. Total ${money(total())}.`);
}
function removeIngredient(ing){
  if (!added.has(ing.id) || state !== "open") return;
  added.delete(ing.id);
  if (ing.id === "sauce") document.querySelector(".sauce-img").classList.remove("on");
  else document.querySelector(`.pieces[data-layer="${ing.id}"]`).innerHTML = "";
  renderReceipt();
  announce(`${ing.name} removed. Total ${money(total())}.`);
}
function toggle(ing){ added.has(ing.id) ? removeIngredient(ing) : addIngredient(ing); }

/* ---------- drag & drop (primary) + tap fallback ---------- */
function attachDrag(btn, ing){
  let startX=0, startY=0, ghost=null, dragging=false, pointerId=null, suppressClick=false;

  btn.addEventListener("pointerdown", e => {
    if (state !== "open" || added.has(ing.id)) return;
    startX = e.clientX; startY = e.clientY; pointerId = e.pointerId; dragging = false;
    btn.setPointerCapture(e.pointerId);
  });
  btn.addEventListener("pointermove", e => {
    if (pointerId !== e.pointerId) return;
    if (!dragging){
      if (Math.hypot(e.clientX-startX, e.clientY-startY) < 8) return;
      dragging = true; suppressClick = true;
      ghost = document.createElement("div");
      ghost.className = "ghost"; ghost.innerHTML = `<img src="${ing.bowl}" alt="" draggable="false">`;
      document.body.appendChild(ghost);
      btn.classList.add("drag-src");
    }
    ghost.style.left = e.clientX + "px"; ghost.style.top = e.clientY + "px";
    ghost.style.transform = `rotate(${Math.max(-14, Math.min(14, (e.clientX-startX)/9))}deg) scale(1.12)`;
    stage.classList.toggle("drop-hot", overPizza(e.clientX, e.clientY));
  });
  function finish(e, cancelled){
    if (pointerId !== e.pointerId) return;
    pointerId = null;
    stage.classList.remove("drop-hot");
    btn.classList.remove("drag-src");
    if (!dragging) return;               // plain tap → click handler toggles
    dragging = false;
    const g = ghost; ghost = null;
    if (!cancelled && overPizza(e.clientX, e.clientY)){
      g.style.transition = "transform .3s, opacity .3s";
      g.style.transform = "scale(.55) rotate(0deg)"; g.style.opacity = "0";
      setTimeout(()=>g.remove(), 320);
      addIngredient(ing);
    } else {
      const r = btn.querySelector(".ing-bowl").getBoundingClientRect();
      g.classList.add("returning");
      g.style.left = (r.left + r.width/2) + "px";
      g.style.top  = (r.top + r.height/2) + "px";
      g.style.transform = "scale(.8) rotate(0deg)"; g.style.opacity = ".4";
      setTimeout(()=>g.remove(), 540);
      if (!cancelled) announce(`${ing.name} dropped outside the pizza. Nothing added.`);
    }
    setTimeout(()=>{ suppressClick = false; }, 60);
  }
  btn.addEventListener("pointerup", e => finish(e, false));
  btn.addEventListener("pointercancel", e => finish(e, true));
  btn.addEventListener("click", e => {
    if (suppressClick) return;
    if (state === "open") toggle(ing);   // tap + keyboard Enter/Space
  });
}
function overPizza(x, y){
  const r = pizza.getBoundingClientRect();
  const cx = r.left + r.width/2, cy = r.top + r.height/2;
  return Math.hypot(x-cx, y-cy) <= r.width/2 + 14;
}

/* ---------- flow ---------- */
$("#lid").addEventListener("click", () => {
  if (state !== "closed") return;
  setState("open", "Make it yours.", "Grab a topping and drop it on your pizza.");
  renderReceipt();
  announce("Box open. Drag toppings onto the pizza.");
});

ovenBtn.addEventListener("click", () => {
  if (state === "open" && added.size > 0) startOven();
  else if (state === "done") closeBox();
});

function startOven(){
  pizza.classList.toggle("full-bake", added.size === INGS.length);
  setState("oven", "In the oven.", "Cheese melting, crust charring…");
  ovenBtn.disabled = true; ovenBtn.textContent = "Baking…";
  announce("Pizza in the oven.");
  const t0 = performance.now(), DUR = 3000;
  (function tick(now){
    const p = Math.min(1, (now - t0) / DUR);
    const remain = Math.ceil(60 * (1 - p));
    timerCount.textContent = "00:" + String(remain).padStart(2, "0");
    timerHand.style.transform = `translate(-50%,-100%) rotate(${p * 360}deg)`;
    if (p < 1) requestAnimationFrame(tick);
    else {
      timerCount.textContent = "00:00";
      setState("done", "Fired bold.", "Your masterpiece is ready.");
      ovenBtn.disabled = false; ovenBtn.textContent = "Close the box";
      announce(`Done. Fired bold. Total ${money(total())}.`);
    }
  })(t0);
}

function closeBox(){
  setState("closed", "Fired bold.", "Tap the box to start your order.");
  ovenBtn.disabled = true; ovenBtn.textContent = "Drag a topping on first";
  setTimeout(() => {                       // reset once lid is shut
    added.clear();
    document.querySelector(".sauce-img").classList.remove("on");
    pizza.classList.remove("full-bake");
    document.querySelectorAll(".pieces").forEach(l => l.innerHTML = "");
    timerCount.textContent = "00:60";
    timerHand.style.transform = "translate(-50%,-100%) rotate(0deg)";
    renderReceipt();
  }, 1000);
  announce("Box closed. Ready for the next order.");
}
renderReceipt();
