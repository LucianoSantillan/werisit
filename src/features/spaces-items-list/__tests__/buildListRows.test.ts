import { buildListRows, getRowKey, type ListEntry } from '../buildListRows';

const header = (key: string): ListEntry => ({ type: 'header', key, label: key });

const ids = (rows: ListEntry[][]) => rows.map((row) => row.map((e) => (e.type === 'header' ? e.key : e.data.id)));

const space = (id: string): ListEntry => ({ type: 'space', data: { id } });
const item = (id: string): ListEntry => ({ type: 'item', data: { id } });

describe('buildListRows', () => {
  it('puts every entry on its own row when there is a single column', () => {
    const rows = buildListRows([space('s1'), item('i1'), item('i2')], 1);

    expect(rows).toHaveLength(3);
    expect(rows.every((row) => row.length === 1)).toBe(true);
  });

  it('pairs consecutive entries of the same type in two columns', () => {
    const rows = buildListRows([item('i1'), item('i2'), item('i3'), item('i4')], 2);

    expect(ids(rows)).toEqual([
      ['i1', 'i2'],
      ['i3', 'i4'],
    ]);
  });

  it('leaves a partial row instead of mixing spaces and items', () => {
    const rows = buildListRows([space('s1'), space('s2'), space('s3'), item('i1'), item('i2')], 2);

    expect(ids(rows)).toEqual([
      ['s1', 's2'],
      ['s3'],
      ['i1', 'i2'],
    ]);
  });

  it('keeps section headers on their own full-width row', () => {
    const rows = buildListRows([header('spaces'), space('s1'), space('s2'), header('items'), item('i1')], 2);

    expect(ids(rows)).toEqual([
      ['spaces'],
      ['s1', 's2'],
      ['items'],
      ['i1'],
    ]);
    expect(getRowKey(rows[0])).toBe('header-spaces');
  });

  it('returns no rows for empty data', () => {
    expect(buildListRows([], 2)).toEqual([]);
  });

  it('treats invalid column counts as a single column', () => {
    expect(buildListRows([item('i1'), item('i2')], 0)).toHaveLength(2);
  });

  it('builds a stable key from the first entry', () => {
    const [row] = buildListRows([space('s1'), space('s2')], 2);

    expect(getRowKey(row)).toBe('space-s1');
  });
});
