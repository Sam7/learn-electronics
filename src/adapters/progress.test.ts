import { expect, it } from 'vitest';
import { loadProgress, saveProgress, browserProgress } from './index';
it('does not overwrite invalid or unsupported saved data', () => {
  let data = '{bad';
  const storage = { getItem: () => data, setItem: (_key: string, value: string) => { data = value; }, length: 1, clear() {}, key() { return null; }, removeItem() {} } satisfies Storage;
  expect(loadProgress(storage).completed).toEqual([]);
  expect(saveProgress(storage, { schemaVersion: 1, completed: [{ id:'x', version:1 }] })).toBe(false);
  expect(data).toBe('{bad');
  data = JSON.stringify({schemaVersion:2,completed:[]});
  expect(saveProgress(storage, {schemaVersion:1,completed:[]})).toBe(false);
  expect(data).toContain('2');
  for (const raw of [JSON.stringify({schemaVersion:1,completed:[],extra:42}), JSON.stringify({schemaVersion:1,completed:[{id:'x',version:1,extra:42}]})]) {
    data = raw;
    expect(saveProgress(storage, {schemaVersion:1,completed:[]})).toBe(false);
    expect(data).toBe(raw);
  }
});
it('handles a browser that denies access to local storage', () => {
  const browser = { get localStorage(): Storage { throw new Error('denied'); } };
  const progress = browserProgress(browser);
  expect(progress.load()).toEqual({schemaVersion:1,completed:[]});
  expect(progress.save({schemaVersion:1,completed:[]})).toBe(false);
});
