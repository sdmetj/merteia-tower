import { SAVE_SCHEMA } from '../data/balance.js';

export const SCHEMA_VERSION = SAVE_SCHEMA;

export function validate(G) {
  if (!G || typeof G !== 'object') return false;
  if (typeof G.schema !== 'number') return false;
  if (!G.heroes || typeof G.heroes !== 'object') return false;
  if (!G.progress || !G.wallet) return false;
  return true;
}
