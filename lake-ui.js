"use strict";

(() => {
  const dialog = document.querySelector("#lake-dialog");
  const wallet = document.querySelector("#lake-wallet");
  const tabs = document.querySelector("#lake-tabs");
  const content = document.querySelector("#lake-content");
  const note = document.querySelector("#lake-note");
  const { crops, prices, capacity } = islandProgress;
  const pages = [
    ["lake", "湖区地图"], ["farm", "种植"], ["training", "训练"], ["rides", "滑梯与跳水"], ["bag", "书包"]
  ];
  let page = "lake";
  let seed = crops[0].id;
  let petsFollow = false;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function button(parent, label, action, disabled = false) {
    const control = element("button", label);
    control.type = "button";
    control.onclick = action;
    control.disabled = disabled;
    parent.append(control);
    return control;
  }

  function tile(parent, title, text) {
    const group = element("section", "", "lake-tile");
    group.append(element("h3", title), element("p", text));
    parent.append(group);
    return group;
  }

  function update(action, message) {
    if (action()) {
      note.textContent = message;
      document.dispatchEvent(new Event("lake-progress"));
    } else note.textContent = "操作未完成，请检查水晶、书包或当前进度。";
    render();
  }

  function visit(place) {
    dialog.close();
    document.dispatchEvent(new CustomEvent("lake-visit", { detail: place }));
  }

  function changePage(next) {
    page = next;
    note.textContent = "";
    render();
  }

  function open(next) {
    changePage(next);
    if (!dialog.open) dialog.showModal();
  }

  function farm(state) {
    const store = element("div", "", "lake-actions");
    const select = document.createElement("select");
    select.setAttribute("aria-label", "种子品种");
    for (const crop of crops) {
      const option = element("option", (crop.plant || crop.name) + "种子 × " + (state.seeds[crop.id] || 0));
      option.value = crop.id;
      select.append(option);
    }
    select.value = seed;
    select.onchange = () => { seed = select.value; render(); content.querySelector("select").focus(); };
    store.append(select);
    button(store, "兑换种子 · " + prices.seed + " 水晶", () => update(
      () => islandProgress.buySeed(seed), "已兑换种子。"
    ), state.crystals < prices.seed);
    button(store, "兑换肥料 · " + prices.fertilizer + " 水晶", () => update(
      islandProgress.buyFertilizer, "肥料已入库。"
    ), state.crystals < prices.fertilizer);
    button(store, "前往田边", () => visit("farm"));
    content.append(store, element("p", "肥料 × " + state.fertilizer + "。施肥缩短 45 秒，水晶催熟缩短 30 秒。"));
    const grid = element("div", "", "lake-grid");
    for (const [index, plot] of state.plots.entries()) {
      const crop = crops.find(item => item.id === plot.crop);
      const remaining = Math.max(0, Math.ceil((plot.readyAt - Date.now()) / 1000));
      const label = !plot.tilled ? "荒地" : !crop ? "空田" : crop.plant || crop.name;
      const plotTile = tile(grid, "田地 " + (index + 1), label);
      if (!plot.tilled) button(plotTile, "开垦", () => update(() => islandProgress.till(index), "田地已开垦。"));
      else if (!crop) button(plotTile, "播种", () => update(
        () => islandProgress.sow(index, seed), "已种下种子。"
      ), !state.seeds[seed]);
      else if (remaining) {
        const clock = element("span", "成长中 · " + remaining + " 秒");
        clock.dataset.readyAt = plot.readyAt;
        clock.dataset.prefix = "成长中";
        plotTile.append(clock);
        button(plotTile, "施肥", () => update(() => islandProgress.accelerate(index, true), "肥料已使用。"), !state.fertilizer);
        button(plotTile, "催熟 · " + prices.boost + " 水晶", () => update(
          () => islandProgress.accelerate(index, false), "生长时间已缩短。"
        ), state.crystals < prices.boost);
      } else {
        const full = state.bag.length >= capacity;
        button(plotTile, full ? "书包已满" : "采集" + crop.name, () => update(
          () => islandProgress.harvest(index), crop.name + "已收入书包。"
        ), full);
      }
    }
    content.append(grid);
  }

  function training(state) {
    button(content, "前往训练场", () => visit("training"));
    content.append(element("p", "每轮训练 20 秒。完成一轮增加 8 点生命和 1 点普攻伤害，每位伙伴最多完成三轮。"));
    const grid = element("div", "", "lake-grid");
    for (const crop of crops) {
      const entry = state.training[crop.id];
      const rank = islandProgress.rank(state, crop.id);
      const pet = tile(grid, crop.pet, "训练进度 " + rank + " / 3");
      if (entry && entry.readyAt > Date.now()) {
        const clock = element("span", "训练中 · " + Math.ceil((entry.readyAt - Date.now()) / 1000) + " 秒");
        clock.dataset.readyAt = entry.readyAt;
        clock.dataset.prefix = "训练中";
        pet.append(clock);
      }
      button(pet, "开始训练", () => update(
        () => islandProgress.train(crop.id), crop.pet + "开始训练。"
      ), rank === 3 || entry?.readyAt > Date.now());
    }
    content.append(grid);
  }

  function render() {
    const state = islandProgress.read();
    wallet.textContent = "水晶 " + state.crystals + "　书包 " + state.bag.length + " / " + capacity;
    tabs.replaceChildren();
    for (const [value, label] of pages) {
      button(tabs, label, () => changePage(value)).setAttribute("aria-pressed", String(page === value));
    }
    content.replaceChildren();
    if (page === "farm") farm(state);
    else if (page === "training") training(state);
    else if (page === "bag") {
      content.append(element("p", "每枚道具只供对应伙伴使用。在战斗中消耗一枚即可发动一次特殊技能。"));
      const list = document.createElement("ul");
      for (const id of state.bag) {
        const crop = crops.find(item => item.id === id);
        list.append(element("li", crop.name + " · " + crop.pet));
      }
      content.append(state.bag.length ? list : element("p", "书包是空的。到种植区开垦、播种并采集。"));
      content.append(element("a", "前往西岸夜袭 →"));
      content.lastElementChild.href = "battle.html";
    } else if (page === "rides") {
      const controls = element("div", "", "lake-actions");
      button(controls, "到瀑布顶", () => visit("summit"));
      button(controls, "滑到湖边秋千", () => visit("slide"));
      button(controls, "从瀑布跳水", () => visit("jump"));
      button(controls, "到湖边", () => visit("shore"));
      button(controls, "坐湖边秋千", () => visit("swing"));
      content.append(controls);
    } else {
      const grid = element("div", "", "lake-grid");
      button(tile(grid, "北岸 · 种植区", "六块田可开垦，种出伙伴专属的战斗道具。"), "查看田地", () => changePage("farm"));
      button(tile(grid, "西岸 · 训练区", "训练五位伙伴，提升下一场战斗的基础属性。"), "查看训练", () => changePage("training"));
      button(tile(grid, "西南岸 · 预留地", "尚未开放。"), "前往边界", () => visit("westReserve"));
      button(tile(grid, "东南岸 · 预留地", "尚未开放。"), "前往边界", () => visit("eastReserve"));
      content.append(grid);
    }
    if (page === "lake" || page === "rides") {
      const label = element("label", "", "lake-actions");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = petsFollow;
      checkbox.onchange = () => {
        petsFollow = checkbox.checked;
        document.dispatchEvent(new CustomEvent("lake-pets", { detail: checkbox.checked }));
      };
      label.append(checkbox, "让五位伙伴跟随探索和游玩");
      content.append(label);
    }
  }

  function updateClocks() {
    let expired = false;
    for (const clock of content.querySelectorAll("[data-ready-at]")) {
      const seconds = Math.ceil((Number(clock.dataset.readyAt) - Date.now()) / 1000);
      if (seconds <= 0) expired = true;
      else clock.textContent = clock.dataset.prefix + " · " + seconds + " 秒";
    }
    return expired;
  }

  document.querySelector("#lake-nearby").onclick = event => open(event.currentTarget.dataset.page);
  document.querySelector("#lake-open").onclick = () => open("lake");
  document.querySelector("#bag-open").onclick = () => open("bag");
  addEventListener("storage", event => {
    if (event.key === islandProgress.key && dialog.open) render();
  });
  if (location.hash === "#farm") open("farm");
  setInterval(() => {
    if (dialog.open && updateClocks()) render();
  }, 500);
})();
