/**
 * Splits a song into screen-sized pages.
 *
 * Input is the measured height of each section's label and of each of its lines
 * (as laid out at the real column width and font size). Whole sections are packed
 * into columns; a section is only split when it can't fit in an empty column, and
 * then only between complete lines. Nothing is ever clipped: a single line taller
 * than the column still gets a column of its own.
 */

export interface SectionMeasure {
  /** Height of the section label row (0 if the label is hidden). */
  header: number;
  /** Height of each line, in order. */
  lines: number[];
  /** Space below the section when another section follows in the same column. */
  gap: number;
}

export interface Block {
  section: number;
  /** First line index (inclusive). */
  from: number;
  /** Last line index (exclusive). */
  to: number;
  /** True when this block continues a section started on an earlier column/page. */
  continued: boolean;
}

export interface Page {
  columns: Block[][];
}

export function paginate(sections: SectionMeasure[], columnHeight: number, columnsPerPage: number): Page[] {
  const cols = Math.max(1, Math.floor(columnsPerPage));
  const height = Math.max(1, columnHeight);
  const pages: Page[] = [];
  let page: Page = { columns: [[]] };
  let used = 0; // height used in the current column

  const currentColumn = () => page.columns[page.columns.length - 1];
  const nextColumn = () => {
    if (page.columns.length < cols) {
      page.columns.push([]);
    } else {
      pages.push(page);
      page = { columns: [[]] };
    }
    used = 0;
  };
  const columnEmpty = () => currentColumn().length === 0;

  sections.forEach((s, index) => {
    const linesHeight = s.lines.reduce((a, b) => a + b, 0);
    const full = s.header + linesHeight;
    const gapBefore = columnEmpty() ? 0 : sections[index - 1]?.gap ?? 0;

    if (s.lines.length === 0) return;

    // 1. Whole section fits in what is left of this column.
    if (used + gapBefore + full <= height) {
      currentColumn().push({ section: index, from: 0, to: s.lines.length, continued: false });
      used += gapBefore + full;
      return;
    }
    // 2. Whole section fits in a fresh column.
    if (full <= height) {
      if (!columnEmpty()) nextColumn();
      currentColumn().push({ section: index, from: 0, to: s.lines.length, continued: false });
      used = full;
      return;
    }
    // 3. Too tall for any column: split between complete lines, starting in a fresh column.
    if (!columnEmpty()) nextColumn();
    let from = 0;
    let continued = false;
    while (from < s.lines.length) {
      let h = s.header;
      let to = from;
      while (to < s.lines.length && (to === from || h + s.lines[to] <= height)) {
        h += s.lines[to];
        to += 1;
      }
      currentColumn().push({ section: index, from, to, continued });
      used = h;
      from = to;
      continued = true;
      if (from < s.lines.length) nextColumn();
    }
  });

  if (page.columns.some((c) => c.length > 0)) pages.push(page);
  // Drop trailing empty columns (can happen when the last section ended a column exactly).
  for (const p of pages) {
    while (p.columns.length > 1 && p.columns[p.columns.length - 1].length === 0) p.columns.pop();
  }
  return pages.length > 0 ? pages : [{ columns: [[]] }];
}

/** Index of the page whose first block starts the given section (or contains it). */
export function pageForSection(pages: Page[], section: number): number {
  for (let i = 0; i < pages.length; i++) {
    for (const col of pages[i].columns) {
      for (const b of col) if (b.section === section) return i;
    }
  }
  return 0;
}

/** The first section shown on a page (used to keep your place when the layout changes). */
export function firstSectionOnPage(page: Page | undefined): number {
  if (!page) return 0;
  for (const col of page.columns) if (col.length > 0) return col[0].section;
  return 0;
}
