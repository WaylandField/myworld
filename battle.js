"use strict";

const allies = [
  { id: "rex", name: "红色小暴龙", skill: "喷火", color: "#f69b6c", hp: 235, power: 17 },
  { id: "tri", name: "绿色小三角龙", skill: "尖角冲撞", color: "#b5cc80", hp: 275, power: 13 },
  { id: "moth", name: "小闪蝶", skill: "全员疗伤", color: "#dab3f8", hp: 155, power: 10 },
  { id: "sauropod", name: "喷水长颈龙", skill: "冰冻", color: "#9dded2", hp: 175, power: 15 },
  { id: "octopus", name: "小黑章鱼", skill: "黑雾掩盖", color: "#c0b0df", hp: 165, power: 13 }
];

const enemies = [
  { id: "shield", name: "沉船盾卫", skill: "举盾", color: "#cba27a", hp: 235, power: 13, first: 10 },
  { id: "hook", name: "钩索猎手", skill: "钩索", color: "#b69c7d", hp: 208, power: 15, first: 14 },
  { id: "medic", name: "余烬医师", skill: "急救", color: "#e0bd91", hp: 144, power: 7, first: 16 },
  { id: "sniper", name: "灯塔狙手", skill: "定点狙击", color: "#d2ae78", hp: 139, power: 13, first: 6 },
  { id: "engineer", name: "潮沟工兵", skill: "延时爆桶", color: "#db9668", hp: 153, power: 9, first: 19 }
];

const positions = [
  [[340, 332], [471, 394], [117, 356], [248, 414], [381, 474]],
  [[541, 210], [674, 270], [635, 126], [765, 177], [888, 231]]
];
const lanes = [0, 1, 0, 0.5, 1];
const blastRadius = { x: 190, y: 100 };
const scene = document.querySelector("#scene");
const ctx = scene.getContext("2d");
const statusText = document.querySelector("#status");
const units = document.querySelector("#units");
const cards = document.querySelector("#cards");
const feed = document.querySelector("#feed");
const bag = document.querySelector("#battle-bag");
const startButton = document.querySelector("#start");
const terrain = document.createElement("canvas");
terrain.width = scene.width;
terrain.height = scene.height;
const landscape = terrain.getContext("2d");

let order = allies.map((_, index) => index);
let teams, phase, selected, aim, elapsed, effects, lastFrame, sweep;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const living = team => teams[team].filter(unit => unit.health > 0);
const front = unit => unit.slot < 2;
const weakest = group => [...group].sort((a, b) => a.health / a.hp - b.health / b.hp)[0];
const rearOrAll = team => {
  const group = living(team);
  const rear = group.filter(unit => !front(unit));
  return rear.length ? rear : group;
};

function polygon(context, points, color) {
  context.fillStyle = color;
  context.beginPath();
  points.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
  context.closePath();
  context.fill();
}

function ellipse(context, x, y, rx, ry, color) {
  context.beginPath();
  context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  context.fillStyle = color;
  context.fill();
}

function drawTerrain() {
  const sky = landscape.createLinearGradient(0, 0, 0, 540);
  sky.addColorStop(0, "#16262b");
  sky.addColorStop(0.55, "#334846");
  sky.addColorStop(1, "#202e27");
  landscape.fillStyle = sky;
  landscape.fillRect(0, 0, 1000, 540);
  polygon(landscape, [[0,220],[140,174],[280,193],[532,59],[749,49],[1000,128],[1000,278],[756,365],[521,527],[0,540]], "#39453a");
  polygon(landscape, [[0,139],[133,128],[308,192],[479,211],[626,305],[789,339],[910,420],[1000,430],[1000,540],[838,492],[747,410],[593,369],[431,265],[293,230],[111,166],[0,167]], "#243f47");
  polygon(landscape, [[0,149],[128,138],[305,201],[470,221],[620,316],[787,353],[904,433],[1000,450],[1000,463],[897,445],[775,365],[611,331],[467,235],[301,210],[121,151],[0,159]], "#32515b");
  let seed = 42;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 1700; i++) {
    const x = random() * 1000;
    const y = random() * 540;
    ellipse(landscape, x, y, 1 + random() * 8, .4 + random() * 2,
      i % 3 ? "#cec5a313" : "#080f1548");
  }
  polygon(landscape, [[819,87],[971,124],[952,162],[855,135],[812,109]], "#211f1b");
  polygon(landscape, [[819,87],[971,124],[952,142],[860,121]], "#756251");
  polygon(landscape, [[852,97],[862,51],[879,43],[876,104]], "#514438");
  const light = landscape.createRadialGradient(903, 113, 2, 903, 113, 155);
  light.addColorStop(0, "#e8b56e73");
  light.addColorStop(1, "#e8b56e00");
  landscape.fillStyle = light;
  landscape.fillRect(730, 0, 270, 270);
  const vignette = landscape.createRadialGradient(510, 270, 180, 510, 270, 570);
  vignette.addColorStop(0, "#0b151700");
  vignette.addColorStop(1, "#0b1517bd");
  landscape.fillStyle = vignette;
  landscape.fillRect(0, 0, 1000, 540);
}

function drawRaider(context, unit) {
  const { id, color } = unit;
  polygon(context, [[-19,-5],[-14,-42],[12,-43],[20,-7],[9,-1],[0,-23],[-5,-2]], "#222726");
  polygon(context, [[-24,-40],[-25,-64],[-11,-80],[13,-79],[25,-59],[16,-37],[-8,-33]], color);
  polygon(context, [[-21,-66],[-7,-62],[0,-39],[-12,-37],[-25,-48]], "#494741");
  polygon(context, [[3,-75],[14,-77],[20,-42],[12,-37]], "#333535");
  ellipse(context, -5, -87, 15, 16, "#a08871");
  polygon(context, [[-22,-87],[-16,-104],[2,-109],[11,-100],[13,-89],[-2,-83]], "#393e3a");
  polygon(context, [[-22,-88],[-7,-89],[-4,-78],[-16,-79]], "#252c2a");
  ellipse(context, -16, -85, 2, 1, "#ffe2a0");
  if (id === "shield") {
    polygon(context, [[-44,-58],[-22,-70],[-4,-55],[-7,-26],[-26,-12],[-43,-27]], "#2c2925");
    polygon(context, [[-40,-55],[-22,-65],[-9,-54],[-12,-29],[-27,-18],[-39,-30]], "#82634a");
    polygon(context, [[-41,-45],[-11,-50],[-12,-44],[-40,-39]], "#c0a781");
  } else if (id === "sniper") {
    polygon(context, [[-65,-66],[10,-63],[16,-52],[-10,-51],[-27,-57],[-65,-59]], "#262a2a");
    ellipse(context, -26,-67,9,4,"#b6bd9e");
  } else if (id === "hook") {
    context.strokeStyle = "#c4bab0";
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(9,-52);
    context.lineTo(-26,-64);
    context.quadraticCurveTo(-51,-75,-47,-49);
    context.lineTo(-42,-44);
    context.stroke();
  } else {
    polygon(context, [[14,-74],[32,-68],[34,-37],[17,-32]], "#363d38");
    ellipse(context, -26,-49,14,15,id === "medic" ? "#776e52" : "#875844");
    if (id === "medic") {
      context.fillStyle = "#ebd7a3";
      context.fillRect(-29,-57,5,16);
      context.fillRect(-34,-51,15,5);
    }
  }
}

let aimFromBag = false;
let bagItems = [];
let bagControls = [];

function refreshBag() {
  const state = islandProgress.read();
  bagItems = state.bag;
  const summary = document.createElement("span");
  summary.textContent = "水晶 " + state.crystals + " · 战斗书包 " + bagItems.length + " / " + islandProgress.capacity;
  bag.replaceChildren(summary);
  if (!bagItems.length) {
    const farm = document.createElement("a");
    farm.href = "index.html#farm";
    farm.textContent = "前往种植区";
    bag.append(farm);
  }
  bagControls = [...new Set(bagItems)].map(id => {
    const crop = islandProgress.crops.find(item => item.id === id);
    const unit = teams[0].find(item => item.id === id);
    const count = bagItems.filter(item => item === id).length;
    const control = document.createElement("button");
    control.type = "button";
    control.textContent = crop.name + " × " + count;
    control.title = unit.name + " · " + unit.skill;
    control.setAttribute("aria-label", crop.name + " × " + count + "，发动" + unit.name + "的" + unit.skill);
    control.onclick = () => chooseCard(unit, true);
    bag.append(control);
    return { control, unit };
  });
}

function setup() {
  phase = "setup";
  elapsed = 0;
  sweep = reducedMotion.matches ? 1 : 0;
  effects = [];
  selected = null;
  aim = null;
  aimFromBag = false;
  const progress = islandProgress.read();
  feed.replaceChildren();
  teams = [order.map(index => allies[index]), enemies].map((roster, team) =>
    roster.map((spec, slot) => {
      const trained = team ? 0 : islandProgress.rank(progress, spec.id);
      const hp = spec.hp + 8 * trained;
      return {
        ...spec, hp, power: spec.power + trained, team, slot, health: hp, energy: 40, shield: 0,
        fog: 0, stunned: 0, attackAt: 1 + slot * .2, specialAt: spec.first,
        cast: null, hitUntil: 0, attackEffect: 0, displaced: 0,
        x: positions[team][slot][0], y: positions[team][slot][1]
      };
    })
  );
  createControls();
  refreshBag();
  sync();
}

function meter(label) {
  const track = document.createElement("span");
  track.className = "meter";
  track.setAttribute("aria-hidden", "true");
  if (label) track.classList.add(label);
  track.append(document.createElement("i"));
  return track;
}

function createControls() {
  units.replaceChildren();
  cards.replaceChildren();
  for (const unit of teams.flat()) {
    const tag = document.createElement("button");
    tag.type = "button";
    tag.className = unit.team ? "unit enemy" : "unit";
    tag.style.left = unit.x / 10 + "%";
    tag.style.top = (unit.y + 7) / 5.4 + "%";
    tag.append(unit.name, meter());
    tag.onclick = () => {
      if (aim && targetChoices(aim).includes(unit)) castSkill(aim, unit, aimFromBag);
    };
    unit.tag = tag;
    units.append(tag);
    if (unit.team) continue;

    const card = document.createElement("button");
    card.type = "button";
    card.className = "card";
    const portrait = document.createElement("canvas");
    portrait.width = 124;
    portrait.height = 80;
    portrait.setAttribute("aria-hidden", "true");
    paintCreature(portrait.getContext("2d"), unit.id, 61, 73, .62);
    const name = document.createElement("strong");
    name.textContent = unit.name;
    const description = document.createElement("small");
    card.append(portrait, name, description, meter(), meter("energy"));
    card.onclick = () => chooseCard(unit);
    card.ondragstart = event => {
      if (phase !== "setup") return;
      event.dataTransfer.setData("text/plain", String(unit.slot));
      event.dataTransfer.effectAllowed = "move";
    };
    card.ondragover = event => {
      if (phase === "setup") event.preventDefault();
    };
    card.ondrop = event => {
      event.preventDefault();
      const source = event.dataTransfer.getData("text/plain");
      if (phase === "setup" && /^[0-4]$/.test(source)) swap(Number(source), unit.slot);
    };
    unit.card = card;
    unit.description = description;
    cards.append(card);
  }
}

function swap(first, second) {
  [order[first], order[second]] = [order[second], order[first]];
  setup();
  teams[0][second].card.focus();
}

function chooseCard(unit, fromBag = false) {
  if (phase === "setup" && !fromBag) {
    if (selected !== null && selected !== unit.slot) return swap(selected, unit.slot);
    selected = selected === unit.slot ? null : unit.slot;
    sync();
    return;
  }
  if (phase !== "combat" || !canCast(unit, fromBag)) return;
  if (unit.id === "sauropod" || unit.id === "tri") {
    aim = aim === unit && aimFromBag === fromBag ? null : unit;
    aimFromBag = fromBag;
    sync();
    if (aim) targetChoices(aim)[0]?.tag.focus();
    return;
  }
  castSkill(unit, targetFor(unit), fromBag);
}

function targetChoices(unit) {
  if (unit.id === "sauropod") return rearOrAll(1);
  const frontline = living(1).filter(front);
  return frontline.length ? frontline : living(1);
}

function targetFor(unit) {
  const opponents = living(1 - unit.team);
  const frontline = opponents.filter(front);
  const candidates = frontline.length ? frontline : opponents;
  return [...candidates].sort((a, b) =>
    Math.abs(lanes[a.slot] - lanes[unit.slot]) - Math.abs(lanes[b.slot] - lanes[unit.slot])
  )[0];
}

function canCast(unit, fromBag = false) {
  const ready = fromBag ? bagItems.includes(unit.id) : unit.energy >= 100;
  return unit.health > 0 && ready && unit.stunned <= elapsed;
}

function sync() {
  if (aim && !canCast(aim, aimFromBag)) aim = null;
  for (const { control, unit } of bagControls) {
    control.disabled = phase !== "combat" || !canCast(unit, true);
    control.setAttribute("aria-pressed", String(aimFromBag && aim === unit));
  }
  const targets = aim ? targetChoices(aim) : [];
  for (const unit of teams.flat()) {
    const activeTarget = targets.includes(unit);
    const hp = Math.ceil(unit.health);
    unit.tag.classList.toggle("target", activeTarget);
    unit.tag.classList.toggle("gone", !hp);
    unit.tag.disabled = !activeTarget;
    unit.tag.setAttribute("aria-label", unit.name + "，生命 " + hp + "/" + unit.hp);
    unit.tag.querySelector("i").style.width = 100 * unit.health / unit.hp + "%";
    if (!unit.card) continue;
    unit.card.draggable = phase === "setup";
    unit.card.disabled = phase !== "setup" && (phase !== "combat" || !canCast(unit));
    unit.card.classList.toggle("ready", phase === "combat" && canCast(unit));
    unit.card.classList.toggle("fallen", !hp);
    unit.card.classList.toggle("selected", phase === "setup" ? selected === unit.slot : aim === unit);
    unit.card.setAttribute("aria-pressed", String(phase === "setup" ? selected === unit.slot : aim === unit));
    unit.description.textContent = phase === "setup"
      ? (front(unit) ? "前排 · " : "后排 · ") + unit.skill
      : unit.skill + " · " + Math.floor(unit.energy) + "%";
    unit.card.setAttribute("aria-label", unit.name + "，" + unit.description.textContent + "，生命 " + hp);
    const [health, energy] = unit.card.querySelectorAll("i");
    health.style.width = 100 * unit.health / unit.hp + "%";
    energy.style.width = unit.energy + "%";
  }
  startButton.hidden = phase !== "setup";
  const message = phase === "setup"
    ? "拖动角色牌，或依次点选两张牌交换站位。"
    : phase === "combat"
      ? (aim ? "选择「" + aim.skill + "」的目标，按 Esc 取消。" : "角色自动普攻。能量蓄满后，点击角色牌释放技能。")
      : phase === "victory" ? "战斗胜利 · 西岸防线守住了"
        : phase === "draw" ? "战斗结束 · 双方同时倒下" : "战斗失败 · 敌军突破河口";
  if (statusText.textContent !== message) statusText.textContent = message;
}

function report(message) {
  const entry = document.createElement("li");
  entry.textContent = message;
  feed.prepend(entry);
  while (feed.children.length > 3) feed.lastElementChild.remove();
}

function effect(type, source, target, color, duration = .55) {
  effects.push({ type, source, target, color, start: elapsed, end: elapsed + duration });
}

function hit(unit, amount, ranged = false) {
  if (unit.health <= 0) return;
  if (ranged && unit.fog > elapsed) {
    unit.fog = 0;
    report(unit.name + "借黑雾避开了远程攻击。");
    effect("ring", unit, unit, "#aba1da");
    return;
  }
  const absorbed = Math.min(unit.shield, amount);
  unit.shield -= absorbed;
  unit.health = Math.max(0, unit.health - (amount - absorbed));
  unit.hitUntil = elapsed + .23;
  effect("damage", unit, unit, "#ffab82");
  effects.at(-1).amount = Math.round(amount - absorbed);
  if (!unit.health) {
    unit.cast = null;
    report(unit.name + "倒下。");
  }
}

function heal(unit, amount) {
  unit.health = Math.min(unit.hp, unit.health + amount);
  effect("ring", unit, unit, "#aee6a2");
}

function interrupt(unit, duration) {
  if (unit.cast) {
    unit.cast = null;
    report(unit.name + "的蓄力被打断。");
  }
  unit.stunned = Math.max(unit.stunned, elapsed + duration);
}

function castSkill(unit, target, fromBag = false) {
  if (!canCast(unit, fromBag) || !target?.health) return;
  if (fromBag) {
    if (!islandProgress.use(unit.id)) {
      refreshBag();
      sync();
      return;
    }
    refreshBag();
  } else unit.energy = 0;
  aim = null;
  report(unit.name + "施放「" + unit.skill + "」。");
  if (unit.id === "rex") {
    const opponents = living(1);
    const behind = opponents.filter(enemy => !front(enemy)).sort((a, b) =>
      Math.abs(lanes[a.slot] - lanes[target.slot]) - Math.abs(lanes[b.slot] - lanes[target.slot])
    )[0];
    for (const enemy of new Set([target, ...opponents.filter(front), behind])) {
      if (!enemy) continue;
      hit(enemy, front(enemy) ? 61 : 37);
      effect("fire", unit, enemy, "#ff9860", .85);
    }
  } else if (unit.id === "tri") {
    interrupt(target, 2.4);
    hit(target, 50);
    effect("dash", unit, target, unit.color);
  } else if (unit.id === "moth") {
    const group = living(0);
    const critical = weakest(group);
    for (const ally of group) heal(ally, ally === critical ? 77 : 49);
  } else if (unit.id === "sauropod") {
    interrupt(target, 3.4);
    hit(target, 43);
    effect("bolt", unit, target, "#b3efff", .75);
  } else if (unit.id === "octopus") {
    for (const ally of living(0).filter(unit => !front(unit))) {
      ally.fog = elapsed + 8;
      effect("ring", ally, ally, "#b8a0dc", 1);
    }
  }
  result();
  sync();
}

function beginEnemyCast(unit) {
  const target = unit.id === "medic" ? weakest(living(1).filter(front).length
    ? living(1).filter(front) : living(1))
    : unit.id === "shield" ? unit : weakest(rearOrAll(0));
  unit.cast = { target, end: elapsed + (unit.id === "engineer" ? 3.1 : 2.7) };
  unit.specialAt = elapsed + (unit.id === "medic" ? 12 : 14);
  report(unit.name + "开始蓄力「" + unit.skill + "」。");
}

function resolveEnemyCast(unit) {
  const { target } = unit.cast;
  unit.cast = null;
  if (!target.health && unit.id !== "engineer") return;
  report(unit.name + "施放「" + unit.skill + "」。");
  if (unit.id === "shield") {
    for (const ally of living(1).filter(front)) {
      ally.shield = 52;
      effect("ring", ally, ally, "#eed19a");
    }
  } else if (unit.id === "medic") {
    heal(target, 66);
  } else if (unit.id === "hook") {
    interrupt(target, 1.6);
    hit(target, 29);
    target.displaced = elapsed + 1.6;
    effect("dash", unit, target, unit.color);
  } else if (unit.id === "sniper") {
    hit(target, 76, true);
    effect("bolt", unit, target, "#ffe1a0");
  } else {
    for (const ally of living(0)) {
      const distance = Math.hypot((ally.x - target.x) / blastRadius.x, (ally.y - target.y) / blastRadius.y);
      if (distance <= 1) hit(ally, ally === target ? 52 : 31);
    }
    effect("ring", target, target, "#ff9761", .9);
  }
}

function result() {
  const remaining = teams.map((_, team) => living(team).length);
  if (remaining.every(Boolean)) return false;
  const wasCombat = phase === "combat";
  phase = remaining[0] ? "victory" : remaining[1] ? "defeat" : "draw";
  if (wasCombat && phase === "victory") {
    report("获得 " + islandProgress.reward() + " 水晶。");
    refreshBag();
  }
  aim = null;
  return true;
}

function simulate(delta) {
  elapsed += delta;
  const actors = [...living(0), ...living(1)];
  for (const unit of actors) {
    if (result()) break;
    if (!unit.health || unit.stunned > elapsed) continue;
    if (!unit.team) unit.energy = Math.min(100, unit.energy + delta * 10);
    if (unit.cast) {
      if (elapsed >= unit.cast.end) resolveEnemyCast(unit);
      continue;
    }
    if (unit.team && elapsed >= unit.specialAt) {
      beginEnemyCast(unit);
      continue;
    }
    if (elapsed < unit.attackAt) continue;
    unit.attackAt = elapsed + 2.15;
    const target = targetFor(unit);
    const ranged = ["sauropod", "octopus", "medic", "sniper", "engineer"].includes(unit.id);
    hit(target, unit.power, ranged);
    if (unit.id === "sauropod") {
      for (const neighbor of living(1)) {
        if (neighbor !== target && Math.hypot(neighbor.x - target.x, neighbor.y - target.y) < 150) {
          hit(neighbor, 5);
        }
      }
    }
    unit.attackEffect = elapsed + .27;
    effect(ranged || unit.id === "moth" ? "bolt" : "dash", unit, target, unit.color, .32);
  }
  result();
  effects = effects.filter(item => item.end > elapsed);
}

function drawEffect(item) {
  const { type, source, target, color } = item;
  const progress = Math.min(1, (elapsed - item.start) / (item.end - item.start));
  const x = source.x + (target.x - source.x) * progress;
  const y = source.y + (target.y - source.y) * progress - 38;
  ctx.save();
  ctx.globalAlpha = 1 - progress * .7;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  if (type === "damage") {
    ctx.font = "bold 19px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(item.amount || "护盾", target.x, target.y - 91 - progress * 20);
  } else if (type === "ring") {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(target.x, target.y - 10, 34 + progress * 34, 11 + progress * 11, 0, 0, 2 * Math.PI);
    ctx.stroke();
  } else if (type === "fire") {
    for (let i = 0; i < 8; i++) {
      const step = Math.max(0, progress - i * .05);
      const px = source.x + (target.x - source.x) * step;
      const py = source.y + (target.y - source.y) * step - 31 + Math.sin(i * 2) * 11;
      ellipse(ctx, px, py, 7 + i, 5 + i * .6, i % 2 ? "#ffad66" : "#dc653e");
    }
  } else {
    ctx.lineWidth = type === "dash" ? 3 : 6;
    ctx.beginPath();
    ctx.moveTo(x - (target.x - source.x) * .14, y - (target.y - source.y) * .14);
    ctx.lineTo(x, y);
    ctx.stroke();
    if (type === "bolt") ellipse(ctx, x, y, 6, 5, color);
  }
  ctx.restore();
}

function drawTelegraph(unit) {
  const { target, end } = unit.cast;
  const time = unit.id === "engineer" ? 3.1 : 2.7;
  const progress = Math.max(0, 1 - (end - elapsed) / time);
  ctx.save();
  ctx.strokeStyle = "#ffac72";
  ctx.globalAlpha = .55 + progress * .4;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  if (["engineer", "shield", "medic"].includes(unit.id)) {
    const radius = unit.id === "engineer" ? blastRadius : { x: 44, y: 14 };
    ctx.ellipse(target.x, target.y, radius.x, radius.y, 0, 0, Math.PI * 2);
  } else {
    ctx.moveTo(unit.x - 15, unit.y - 63);
    ctx.lineTo(target.x, target.y - 40);
    ctx.ellipse(target.x, target.y - 40, 11, 11, 0, 0, Math.PI * 2);
  }
  ctx.stroke();
  ctx.restore();
}

function drawUnit(unit) {
  const dash = effects.find(item => item.type === "dash" && item.source === unit);
  const step = dash ? Math.sin(Math.PI * (elapsed - dash.start) / (dash.end - dash.start)) * .4 : 0;
  const x = unit.x + (dash ? (dash.target.x - unit.x) * step : 0)
    + (unit.displaced > elapsed ? 18 : 0);
  const y = unit.y + (dash ? (dash.target.y - unit.y) * step : 0);
  ellipse(ctx, x, y, 44, 13, "#101919a8");
  ellipse(ctx, x, y, 34, 8, unit.team ? "#e78a623a" : "#8ccca449");
  if (unit.fog > elapsed) ellipse(ctx, x, y - 20, 48, 28, "#9284b45e");
  if (unit.shield) ellipse(ctx, x, y - 37, 42, 38, "#ead48c34");

  ctx.save();
  if (unit.hitUntil > elapsed) ctx.filter = "brightness(1.5)";
  const bob = Math.sin(elapsed * 5 + unit.slot) * 1.6;
  if (unit.team) {
    ctx.translate(x, y + bob);
    drawRaider(ctx, unit);
  } else {
    const moving = Math.max(0, unit.attackEffect - elapsed) / .27;
    paintCreature(ctx, unit.id, x, y + bob, .8, { recoil: moving, lean: moving * .17, wing: moving });
  }
  ctx.restore();

  if (unit.stunned > elapsed) {
    ellipse(ctx, x - 8, y - 102, 4, 2, "#a8ddff");
    ellipse(ctx, x + 5, y - 108, 5, 3, "#e4f6ff");
  }
}

function render() {
  ctx.drawImage(terrain, 0, 0);
  if (sweep < 1) {
    const x = 180 + 750 * sweep;
    ctx.save();
    ctx.globalAlpha = Math.sin(Math.PI * sweep) * .22;
    polygon(ctx, [[870,53],[x-150,540],[x+150,540]], "#f5d5a2");
    ctx.restore();
  }
  const actors = [...living(0), ...living(1)].sort((a, b) => a.y - b.y);
  for (const unit of actors) if (unit.cast && unit.stunned <= elapsed) drawTelegraph(unit);
  for (const unit of actors) drawUnit(unit);
  for (const item of effects) drawEffect(item);
}

function frame(now) {
  const delta = Math.min(.05, (now - (lastFrame ?? now)) / 1000);
  lastFrame = now;
  sweep = Math.min(1, sweep + delta / 1.6);
  if (phase === "combat") {
    simulate(delta);
    sync();
  } else if (effects.length) {
    elapsed += delta;
    effects = effects.filter(item => item.end > elapsed);
  }
  render();
  requestAnimationFrame(frame);
}

startButton.onclick = () => {
  setup();
  phase = "combat";
  selected = null;
  report("战斗开始。");
  sync();
};
document.querySelector("#reset").onclick = setup;
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !aim) return;
  const card = aimFromBag ? bagControls.find(item => item.unit === aim)?.control : aim.card;
  aim = null;
  sync();
  card?.focus();
});

addEventListener("storage", event => {
  if (event.key !== islandProgress.key) return;
  if (phase === "setup") setup();
  else {
    refreshBag();
    sync();
  }
});
drawTerrain();
setup();
requestAnimationFrame(frame);
