// 재화·간섭력. 마이너스 불가.
import { DAY_ELEMENT, DAILY, INTERFERENCE } from '../data/balance.js';

export function dayIndex(simT) { return Math.floor(simT / 86400000); }
export function dayOfWeek(simT) { return (dayIndex(simT) + 4) % 7; }
export function todayElement(simT) { return DAY_ELEMENT[dayOfWeek(simT)]; }

export function canAfford(G, kind, amount) {
  if (kind === 'gold') return G.wallet.gold >= amount;
  if (kind === 'fragment') return G.wallet.fragment >= amount;
  if (kind === 'shard') return G.wallet.shard >= amount;
  if (kind === 'stone') return true;
  return true;
}

export function gain(G, kind, amount) {
  if (!amount) return;
  if (kind === 'gold') G.wallet.gold += amount;
  else if (kind === 'fragment') G.wallet.fragment += amount;
  else if (kind === 'shard') G.wallet.shard += amount;
}

export function spend(G, kind, amount) {
  if (kind === 'gold') { if (G.wallet.gold < amount) return false; G.wallet.gold -= amount; return true; }
  if (kind === 'fragment') { if (G.wallet.fragment < amount) return false; G.wallet.fragment -= amount; return true; }
  if (kind === 'shard') { if (G.wallet.shard < amount) return false; G.wallet.shard -= amount; return true; }
  return false;
}

export function gainReward(G, reward) {
  const out = { gold: 0, frag: 0, shard: 0, mat: {}, stone: {} };
  if (!reward) return out;
  if (reward.gold) { G.wallet.gold += reward.gold; out.gold = reward.gold; }
  if (reward.frag) { G.wallet.fragment += reward.frag; out.frag = reward.frag; }
  if (reward.shard) { G.wallet.shard += reward.shard; out.shard = reward.shard; }
  if (reward.mat) {
    const keys = Object.keys(reward.mat);
    for (let i = 0; i < keys.length; i++) {
      G.wallet.mat[keys[i]] = (G.wallet.mat[keys[i]] || 0) + reward.mat[keys[i]];
      out.mat[keys[i]] = reward.mat[keys[i]];
    }
  }
  if (reward.stone) {
    const keys = Object.keys(reward.stone);
    for (let i = 0; i < keys.length; i++) {
      G.wallet.stone[keys[i]] = (G.wallet.stone[keys[i]] || 0) + reward.stone[keys[i]];
      out.stone[keys[i]] = reward.stone[keys[i]];
    }
  }
  return out;
}

export function interferenceMax(G) {
  return G.master.interferenceMax || INTERFERENCE.max;
}

export function regenInterference(G, seconds) {
  G.master.interference = Math.min(interferenceMax(G), G.master.interference + seconds * INTERFERENCE.regenPerSec);
}

export function canSpendInterference(G, cost) { return G.master.interference >= cost; }

export function useInterference(G, cost) {
  if (G.master.interference < cost) return false;
  G.master.interference -= cost;
  return true;
}

export function daydungeonTickets(G) {
  return Math.max(0, DAILY.daydungeonTickets - (G.delegation.today.tickets || 0));
}

export function resetDailyIfNeeded(G) {
  const d = dayIndex(G.world.simT);
  if (G.delegation.today.day !== d) {
    G.delegation.today = { day: d, battles: 0, potions: 0, deaths: 0, halt: false, tickets: 0, interference: 0 };
  }
}

export function idleGains(hours) {
  return { gold: Math.round(18 * hours), mat: Math.round(2 * hours), frag: Math.round(6 * hours) };
}
