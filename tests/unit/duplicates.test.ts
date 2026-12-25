import { describe, expect, it } from 'vitest';
import { duplicateTitles } from '../../scripts/check-duplicate-titles.ts';

describe('every story has its own Chinese title (2026-11-16: four known issues shared one)', () => {
  const article = 'Spearfall PTS 更新說明：傳奇難度擴充、Escalation 取消計時器、原型藍圖';
  it('finds stories that share a Chinese title, from translations or the story itself', () => {
    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c', headline_zhHant: article }, { id: 'd', headline_zhHant: '已知問題：敵人強度低於預期' }];
    expect(duplicateTitles(items, { a: { headline: article }, b: { headline: article } })).toEqual([{ title: article, ids: ['a', 'b', 'c'] }]);
  });
  it('ignores stories still waiting for Chinese, and different titles', () => {
    const items = [{ id: 'a', headline_zhHant: 'pending' }, { id: 'b', headline_zhHant: 'pending' }, { id: 'c', headline_zhHant: '已知問題：A' }, { id: 'd', headline_zhHant: '已知問題：B' }];
    expect(duplicateTitles(items, {})).toEqual([]);
  });
  it('a written Chinese title overrides an identical untranslated source title (re-uploaded video)', () => {
    const raw = '全境封锁2：Y8S4新装备组装备介绍';
    const items = [{ id: 'a', headline_zhHant: raw }, { id: 'b', headline_zhHant: raw }];
    expect(duplicateTitles(items, {})).toHaveLength(1);
    expect(duplicateTitles(items, { a: { headline: 'Y8S4 新裝備組介紹' } })).toEqual([]);
  });
});

describe('safe-mode report names the duplicate check', async () => {
  const { failedChecks } = await import('../../scripts/publish-gate.ts');
  it('quotes the duplicate title line', () => {
    expect(failedChecks('FAIL duplicate Chinese title in 2026-11-16.json: "X" on a, b\nEach story needs its own title')).toEqual(['duplicate Chinese title in 2026-11-16.json: "X" on a, b']);
  });
});

describe('creator posts that reuse a title get their date (2026-12-17 「維護警報⚠️」)', async () => {
  const { creatorPostStories } = await import('../../pipeline/creator-posts.ts');
  it('makes every creator story title unique', () => {
    const post = (id: string, date: string, title: string) => ({ id, title_zhHant: title, title_en: title, text_zhHant: '內容', text_en: 'x', category: 'updates', publishedAt: date, postUrl: `https://www.youtube.com/post/${id}`, seen: date, until: '2099-01-01' });
    const raw = { knownPostIds: [], creator: { name: 'x', channelUrl: 'https://www.youtube.com/@x', postsUrl: 'https://www.youtube.com/@x/posts' }, series: [], posts: [post('a1', '2026-12-16', '維護警報⚠️'), post('b2', '2026-12-16', '維護警報⚠️'), post('c3', '2026-12-16', '別的標題')] };
    const stories = creatorPostStories(raw, new Date('2026-12-17T00:00:00Z'));
    const titles = stories.map((s) => s.headline_zhHant);
    expect(new Set(titles).size).toBe(3);
    expect(titles).toContain('別的標題');
    expect(duplicateTitles(stories, {})).toEqual([]);
  });
});

describe('same-title videos get distinct headlines (2026-12-25 「全境封鎖2刷活動鑰匙」 twice)', async () => {
  const { distinctHeadlines } = await import('../../pipeline/creator-posts.ts');
  it('dates repeats, leaves unique and pending ones alone', () => {
    const v = (id: string, h: string, publishedAt: string) => ({ id, headline_zhHant: h, publishedAt });
    const out = distinctHeadlines([v('a', '刷活動鑰匙', '2026-12-25T10:33:08.000Z'), v('b', '刷活動鑰匙', '2026-12-25T14:36:54.000Z'), v('c', '別的', '2026-12-25T10:00:00.000Z'), v('d', 'pending', '2026-12-25T10:00:00.000Z'), v('e', 'pending', '2026-12-25T10:00:00.000Z')]);
    expect(duplicateTitles(out, {})).toEqual([]);
    expect(out.map((i) => i.headline_zhHant).slice(2)).toEqual(['別的', 'pending', 'pending']);
  });
});
