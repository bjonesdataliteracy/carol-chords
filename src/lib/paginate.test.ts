import { describe, expect, it } from 'vitest';
import { firstSectionOnPage, pageForSection, paginate, type SectionMeasure } from './paginate';

const sec = (lines: number, lineH = 10, header = 5, gap = 4): SectionMeasure => ({
  header, lines: Array(lines).fill(lineH), gap,
});

describe('paginate', () => {
  it('packs whole sections together when they fit (verse + chorus)', () => {
    const pages = paginate([sec(4), sec(2), sec(4), sec(2)], 80, 1);
    // 45 + 4 + 25 = 74 <= 80 on each page
    expect(pages).toHaveLength(2);
    expect(pages[0].columns[0].map((b) => b.section)).toEqual([0, 1]);
    expect(pages[1].columns[0].map((b) => b.section)).toEqual([2, 3]);
  });
  it('starts a section on a new column instead of splitting it when it fits there', () => {
    const pages = paginate([sec(6), sec(6)], 70, 2);
    expect(pages).toHaveLength(1);
    expect(pages[0].columns).toHaveLength(2);
    expect(pages[0].columns[1][0]).toEqual({ section: 1, from: 0, to: 6, continued: false });
  });
  it('splits a too-tall section only between complete lines', () => {
    const pages = paginate([sec(12)], 65, 1); // header 5 + 6 lines = 65
    expect(pages.map((p) => p.columns[0][0])).toEqual([
      { section: 0, from: 0, to: 6, continued: false },
      { section: 0, from: 6, to: 12, continued: true },
    ]);
  });
  it('never drops content, even if one line is taller than the screen', () => {
    const pages = paginate([sec(3, 500)], 100, 1);
    const shown = pages.flatMap((p) => p.columns.flat()).reduce((n, b) => n + (b.to - b.from), 0);
    expect(shown).toBe(3);
  });
  it('finds pages by section', () => {
    const pages = paginate([sec(4), sec(4), sec(4)], 50, 1);
    expect(pages).toHaveLength(3);
    expect(pageForSection(pages, 2)).toBe(2);
    expect(firstSectionOnPage(pages[1])).toBe(1);
  });
});
