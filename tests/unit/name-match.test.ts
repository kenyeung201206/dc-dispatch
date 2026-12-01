import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chineseReward, nameKey } from '../../pipeline/sources/prototrack.ts';

describe('item names match with or without accents and company endings (2026-12-01)', () => {
  it("ProtoTrack's full company names are the items we already know", () => {
    for (const [name, zh] of [
      ['Ceska Vyroba S.R.O.', '捷克'],
      ['Hana-U Corporation', '哈瑙'],
      ['Grupo Sombra S.A.', '影子'],
      ['Golan Gear Ltd', '戈蘭'],
      ['Fenris Group AB', '芬里斯'],
      ['Core Strength', '核心力量'],
    ])
      expect(chineseReward(name!).reward, name).toBe(zh);
  });
  it('different items stay different', () => {
    expect(nameKey('Ortiz: Exuro')).not.toBe(nameKey('Ortiz: Reficere'));
    expect(nameKey('Skill Mods')).not.toBe(nameKey('Gear Mods'));
    expect(nameKey('Rifle')).not.toBe(nameKey('Marksman Rifle'));
  });
  it('no English name matches two entries, so the robot never adds a duplicate of a known item', () => {
    type E = { en: string; aliases: string[] };
    const b = JSON.parse(readFileSync('data/brands.json', 'utf8')) as Record<'brands' | 'sets' | 'slots', E[]>;
    const owner = new Map<string, string>();
    for (const e of [...b.brands, ...b.sets, ...b.slots])
      for (const k of new Set([e.en, ...e.aliases].map(nameKey).filter(Boolean))) {
        expect(owner.get(k) ?? e.en, `"${k}" is in both ${owner.get(k)} and ${e.en}`).toBe(e.en);
        owner.set(k, e.en);
      }
  });
});
