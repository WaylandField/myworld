"use strict";

const islandProgress = (() => {
  const key = "mist-isle:lake-v1";
  const capacity = 2;
  const crops = [
    { id: "rex", pet: "红色小暴龙", name: "辣椒", color: "#e97853", seconds: 60 },
    { id: "tri", pet: "绿色小三角龙", name: "榴莲果", color: "#b7b85a", seconds: 90 },
    { id: "sauropod", pet: "喷水长颈龙", name: "水灵果", color: "#71d3dd", seconds: 75 },
    { id: "moth", pet: "小闪蝶", name: "花蜜", plant: "蜜铃花", color: "#eac3f4", seconds: 60 },
    { id: "octopus", pet: "小黑章鱼", name: "桑葚果", color: "#b093da", seconds: 75 }
  ];
  const prices = { seed: 8, fertilizer: 6, boost: 4 };
  const initial = () => ({
    crystals: 100, victories: 0, fertilizer: 0, seeds: {}, training: {},
    bag: [], plots: Array.from({ length: 6 }, () => ({ tilled: false }))
  });
  let memory = initial();

  function read() {
    try {
      const saved = localStorage.getItem(key);
      if (saved) memory = JSON.parse(saved);
    } catch {}
    return structuredClone(memory);
  }

  function change(update) {
    const state = read();
    if (!update(state)) return false;
    memory = state;
    try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
    return true;
  }

  function pay(state, amount) {
    if (state.crystals < amount) return false;
    state.crystals -= amount;
    return true;
  }

  return {
    key, capacity, crops, prices, read,
    buySeed: id => change(state => {
      if (!crops.some(crop => crop.id === id) || !pay(state, prices.seed)) return false;
      state.seeds[id] = (state.seeds[id] || 0) + 1;
      return true;
    }),
    buyFertilizer: () => change(state => {
      if (!pay(state, prices.fertilizer)) return false;
      state.fertilizer++;
      return true;
    }),
    till: index => change(state => {
      const plot = state.plots[index];
      if (!plot || plot.tilled) return false;
      plot.tilled = true;
      return true;
    }),
    sow: (index, id) => change(state => {
      const crop = crops.find(crop => crop.id === id);
      const plot = state.plots[index];
      if (!crop || !plot?.tilled || plot.crop || !state.seeds[id]) return false;
      state.seeds[id]--;
      Object.assign(plot, { crop: id, readyAt: Date.now() + crop.seconds * 1000 });
      return true;
    }),
    accelerate: (index, fertilizer) => change(state => {
      const plot = state.plots[index];
      const now = Date.now();
      if (!plot?.crop || plot.readyAt <= now) return false;
      if (fertilizer) {
        if (!state.fertilizer) return false;
        state.fertilizer--;
      } else if (!pay(state, prices.boost)) return false;
      plot.readyAt = Math.max(now, plot.readyAt - (fertilizer ? 45000 : 30000));
      return true;
    }),
    harvest: index => change(state => {
      const plot = state.plots[index];
      if (!plot?.crop || plot.readyAt > Date.now() || state.bag.length >= capacity) return false;
      state.bag.push(plot.crop);
      state.plots[index] = { tilled: true };
      return true;
    }),
    use: id => change(state => {
      const index = state.bag.indexOf(id);
      if (index < 0) return false;
      state.bag.splice(index, 1);
      return true;
    }),
    train: id => change(state => {
      if (!crops.some(crop => crop.id === id)) return false;
      const previous = state.training[id];
      if (previous && (previous.readyAt > Date.now() || previous.rank >= 3)) return false;
      state.training[id] = { rank: (previous?.rank || 0) + 1, readyAt: Date.now() + 20000 };
      return true;
    }),
    rank: (state, id) => {
      const entry = state.training[id];
      return entry ? entry.rank - Number(entry.readyAt > Date.now()) : 0;
    },
    reward: () => {
      let amount;
      change(state => {
        amount = state.victories++ ? 20 : 120;
        state.crystals += amount;
        return true;
      });
      return amount;
    }
  };
})();
