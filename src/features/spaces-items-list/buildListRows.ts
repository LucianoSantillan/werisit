export type CardEntry = {
  type: 'space' | 'item';
  data: any;
};

export type HeaderEntry = {
  type: 'header';
  key: string;
  label: string;
};

export type ListEntry = CardEntry | HeaderEntry;

export type ListRow = ListEntry[];

/**
 * Groups list entries into rows of up to `columns` cards. A row never mixes
 * spaces and items, so each type starts on its own row and an odd leftover
 * leaves an empty cell instead of pulling in an entry of the other type.
 * Section headers always take a row of their own.
 */
export function buildListRows(entries: ListEntry[], columns: number): ListRow[] {
  const size = Math.max(1, Math.floor(columns));
  const rows: ListRow[] = [];

  for (const entry of entries) {
    const last = rows[rows.length - 1];
    if (size > 1 && entry.type !== 'header' && last && last.length < size && last[0].type === entry.type) {
      last.push(entry);
    } else {
      rows.push([entry]);
    }
  }

  return rows;
}

export function getEntryKey(entry: ListEntry): string {
  return entry.type === 'header' ? `header-${entry.key}` : `${entry.type}-${entry.data.id}`;
}

export function getRowKey(row: ListRow): string {
  return getEntryKey(row[0]);
}
