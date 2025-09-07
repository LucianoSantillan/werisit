// Constants & helpers
const MAX_RETRIES = 5;
const BASE_BACKOFF_MS = 5_000;   // 5 s (milliseconds)
const MAX_BACKOFF_MS = 10 * 60_000; // 10 min (milliseconds)
let syncInProgress = false;

function now(): number {
    return Date.now();
}

// Simple client id generator (replace with crypto.randomUUID if available)
function generateClientId(): string {
    return `id-${Math.random().toString(36).slice(2)}-${now().toString(36)}`;
}

/**
 * Calculates the wait time before the next retry attempt for a failed sync.
 * Uses exponential backoff: each retry waits twice as long as the previous one,
 * starting from BASE_BACKOFF_MS, but never exceeding MAX_BACKOFF_MS.
 * 
 * Example (BASE_BACKOFF_MS = 5s, MAX_BACKOFF_MS = 10min):
 *   retry = 1 → 5s
 *   retry = 2 → 10s
 *   retry = 3 → 20s
 *   ...
 *   until the delay caps at 10min.
 */
function backoffDelay(retry: number): number {
    return Math.min(BASE_BACKOFF_MS * 2 ** (retry - 1), MAX_BACKOFF_MS);
}

// Local types

// Domain rows
type Item = {
    id: string;
    name: string;
    updatedAt: number; // authoritative server time when known; client time on create
};

// Map logical table name -> row type
interface TableMap {
    items: Item;
}

type TableName = keyof TableMap;

type ActionType = 'create' | 'update' | 'delete';
type OutboxStatus = 'queued' | 'syncing' | 'synced' | 'error';

// Payload type depends on table and action.
// Naming:
// - `after` (for 'create'): the **full post-state** of the row the server should end up with
//    after applying this operation. We send the entire row because the server doesn't
//    have it yet.
// - `patch` (for 'update'): a **partial set of fields** to merge into the existing server row;
//    think of it as a JSON Patch-like delta. The server applies/merges these fields.
// - `delete`: no payload is needed.
//
// Using distinct property names keeps payloads unambiguous and makes it easy to normalize
// when collapsing sequences (e.g., convert a chain of updates into a single 'create' with `after`).
 type PayloadFor<T extends TableName, A extends ActionType> =
    A extends 'create' ? {
        /** Full post-state of the row the server should end up with (authoritative shape). */
        after: TableMap[T];
    } :
    A extends 'update' ? {
        /** Partial set of fields to apply/merge on the server's existing row. */
        patch: Partial<TableMap[T]>;
    } :
    A extends 'delete' ? {} :
    never;

// Generic Outbox entry
interface OutboxEntry<T extends TableName = TableName, A extends ActionType = ActionType> {
    id: string;
    table: T;
    action: A;
    payload: PayloadFor<T, A>;
    timestamp: number;        // enqueuedAt (client clock)
    status: OutboxStatus;
    retryCount: number;
    lastTriedAt?: number;
}

// Helper alias for “any table/action”
type OutboxAny = OutboxEntry<TableName, ActionType>;

// Canonical group returned by canonicalization: a synthetic op plus its source rows
interface CanonicalGroup<T extends TableName = TableName, A extends ActionType = ActionType> {
    canonical: OutboxEntry<T, A>;
    sources: OutboxEntry<T, ActionType>[];
}



const ui = {
    showToast(msg: string) { },
    ItemsList: {
        refresh() { } // triggers a re-render from localdb
    },
    ItemCreationPage: {
        item: { name: "" },
        async handleUserSavesItem(item: { name: string }) {
            // --- Implemented: well-formed outbox & item rows with IDs/timestamps/action ---
            const newId = generateClientId();
            const ts = now();

            const itemRow = {
                id: newId,
                name: item.name,
                updatedAt: ts
            };

            const outboxRow: OutboxEntry<'items','create'> = {
                id: newId,
                table: 'items',
                action: 'create',
                payload: { after: itemRow },
                timestamp: ts,
                status: 'queued',
                retryCount: 0
            };
            // ------------------------------------------------------------------------------

            localdb.startTransaction();

            const itemSaved = localdb.itemsTable.save(itemRow);
            const outboxSaved = itemSaved && localdb.outboxTable.save(outboxRow);

            if (!itemSaved || !outboxSaved) {
                ui.showToast("Error saving item");
                return localdb.rollbackTransaction();
            }

            localdb.commitTransaction();

            // Refresh the item list to reflect new unsynced item visually
            ui.ItemsList.refresh();

            scheduleSyncSoon();
        }
    },
    // Tell the UI layer that this item’s last sync attempt failed: mark its row as
    // `error` and keep the “unsynced” flag on so the UI shows an error state/badge
    // (i.e., local changes still not on the server). This updates presentation only;
    // it doesn’t change the item data itself.

    notifyUser(entry: any) { },
    NeedsAttentionBadge: {
        setNeedsAttentionBadge(n: number) { },
        refresh() {
            const all = localdb.outboxTable.get(['error', 'queued', 'syncing', 'synced']);
            const needs = all.filter(e => e.status === 'error' && e.retryCount >= MAX_RETRIES);
            this.setNeedsAttentionBadge(needs.length);
        }
    }
};

function startBackgroundScheduler() {
    setInterval(() => {
        if (!syncInProgress && navigator.onLine) triggerSync();
    }, 60_000);

    window.addEventListener('online', scheduleSyncSoon);
    window.addEventListener('focus', scheduleSyncSoon);
}

ui.ItemCreationPage.handleUserSavesItem({ name: "nuevo" })

startBackgroundScheduler();


// Sync orchestration
function scheduleSyncSoon() {
    if (!syncInProgress && navigator.onLine) {
        setTimeout(triggerSync, 0);
    }
}



// Pull-then-push entry
async function triggerSync() {

    if (syncInProgress) return;
    syncInProgress = true;

    // Pull phase (record-level last-write-wins)
    async function pullFromBackend() {
        const since = syncState.lastPulledAt.items ?? 0;
        
        const { data, serverTimestamp } = await api.fetchChangesSince(since);

        // Consider a record "dirty" if there is a pending outbox entry for it
        // (queued | error | syncing). We skip applying server rows for such ids
        // to avoid clobbering local pending changes.
        function hasPendingOutbox(id: string): boolean {
            const pending: OutboxAny[] = localdb.outboxTable.get(['queued', 'error', 'syncing']);
            return pending.some(e => e.id === id);
        }

        function applyServerRow(serverRow: any) {
            const local = localdb.itemsTable.get(serverRow.id);
            if (hasPendingOutbox(serverRow.id)) return; // skip: pending local change
            if (!local || serverRow.updatedAt > local.updatedAt) {
                localdb.itemsTable.put(serverRow);
            }
        }

        for (const serverRow of data) applyServerRow(serverRow);
        syncState.lastPulledAt.items = serverTimestamp;
    }

    try {
        await pullFromBackend();
        await pushOutboxEntries();
        ui.NeedsAttentionBadge.refresh();
    } finally {
        syncInProgress = false;
    }
}


// Push phase
async function pushOutboxEntries() {
    const raw = localdb.outboxTable.get(['queued', 'error']);

    const due = raw.filter(e =>
        e.status === 'queued' || (
            e.status === 'error' && now() - (e.lastTriedAt ?? 0) >= backoffDelay(e.retryCount)
        )
    );

    const groups = groupById(due).map(canonicalizeGroup);

    for (const group of groups) {
        await processOutboxGroup(group as CanonicalGroup);
        ui.ItemsList.refresh();// Single render per group
    }
}

// Adds comments explaining the logic of reduceToCanonical

// Collapse a chain that includes a 'create' into a single 'create' with a normalized `after` payload.
function collapseToCreate<T extends TableName>(chain: OutboxEntry<T, ActionType>[]): OutboxEntry<T, 'create'> {
    const sorted = [...chain].sort((a, b) => a.timestamp - b.timestamp);
    const firstCreate = sorted.find((e): e is OutboxEntry<T, 'create'> => e.action === 'create');
    if (!firstCreate) throw new Error('collapseToCreate called without a create');

    // Start from the first create's full post-state
    let after = { ...(firstCreate.payload.after as TableMap[T]) } as TableMap[T];

    // Merge subsequent update patches into the full state (shallow merge by default)
    for (const e of sorted) {
        if (e.action === 'update') {
            const patch = (e.payload as PayloadFor<T, 'update'>).patch as Partial<TableMap[T]>;
            after = { ...after, ...patch } as TableMap[T];
        }
    }

    const last = sorted[sorted.length - 1];
    const maxRetry = Math.max(...sorted.map(e => e.retryCount));
    const maxLastTriedAt = sorted.reduce<number | undefined>((acc, e) => {
        if (e.lastTriedAt === undefined) return acc;
        return acc === undefined ? e.lastTriedAt : Math.max(acc, e.lastTriedAt);
    }, undefined);

    return {
        id: firstCreate.id,
        table: firstCreate.table,
        action: 'create',
        payload: { after },
        timestamp: last.timestamp,       // keep latest enqueue time for ordering
        status: last.status,             // preserve latest queued/error status
        retryCount: maxRetry,
        lastTriedAt: maxLastTriedAt
    };
}

function canonicalizeGroup(entries: OutboxAny[]): CanonicalGroup {
    // Sort entries in ascending order by their original timestamp
    const sorted = [...entries].sort((a, b) => a.timestamp - b.timestamp);

    // The last entry after sorting is the most recent operation
    const final = sorted[sorted.length - 1];

    // If the most recent action is a delete, only keep that delete operation
    if (final.action === 'delete') {
        return { canonical: final, sources: sorted };
    }

    // If at least one action in the sequence was a create, collapse into a single normalized create
    if (sorted.some(e => e.action === 'create')) {
        const collapsed = collapseToCreate(sorted as unknown as OutboxEntry<TableName, ActionType>[]);
        return { canonical: collapsed, sources: sorted };
    }

    // Otherwise, keep just the latest update operation
    return { canonical: final, sources: sorted };
}


async function processOutboxGroup(group: CanonicalGroup) {
    const { canonical, sources } = group;

    // Stop before hitting the network if ANY source has exhausted retries
    const currentRetry = Math.max(...sources.map(e => e.retryCount));
    if (currentRetry >= MAX_RETRIES) return;

    // Mark sources as syncing (visible to UI) and stamp lastTriedAt
    for (const s of sources) {
        s.status = 'syncing';
        s.lastTriedAt = now();
        localdb.outboxTable.update(s);
    }

    try {
        const ok = await apiServices.syncWithBackend(canonical as OutboxAny);
        if (ok) {
            // On success, delete all source rows (we compact the chain)
            for (const s of sources) localdb.outboxTable.delete(s);
            return;
        }
        throw new Error('Backend rejected');
    } catch {
        // On failure, keep a single compacted head entry and remove the rest
        const head = sources[sources.length - 1];
        head.action = canonical.action as any;
        head.payload = canonical.payload as any;
        head.status = 'error';
        head.retryCount = currentRetry + 1;
        head.lastTriedAt = now();
        localdb.outboxTable.update(head);

        // Remove the other sources to avoid reprocessing the whole chain next time
        for (const s of sources.slice(0, -1)) localdb.outboxTable.delete(s);

        ui.NeedsAttentionBadge.refresh();
    }
}



// Network adapter
async function syncWithBackend(entry: OutboxAny): Promise<boolean> {
    try {
        switch (entry.action) {
            case 'create': await apiclient.post(entry); break;
            case 'update': await apiclient.patch(entry); break;
            case 'delete': await apiclient.delete(entry); break;
        }
        return true;
    } catch {
        return false;
    }
}

// --- Runtime placeholder implementations (minimal, to silence TS) ---
const localdb = {
    startTransaction() { },
    commitTransaction() { },
    rollbackTransaction() { },
    itemsTable: {
        save(entry: Item): boolean { return true; },
        get(id: string): Item | null { return null; },
        put(row: Item): void { },
    },
    outboxTable: {
        save(entry: OutboxAny): boolean { return true; },
        get(statuses: string[]): OutboxAny[] { return [] as OutboxAny[]; },
        update(entry: OutboxAny): void { },
        delete(entry: OutboxAny): void { },
    }
};

const apiclient = {
    post(entry: OutboxAny) { },
    patch(entry: OutboxAny) { },
    delete(entry: OutboxAny) { }
};

const api = {
    // serverTimestamp: authoritative timestamp from the backend indicating 
    // the moment up to which changes have been fetched; used to update 
    // syncState.lastPulledAt so future syncs only request newer changes.
    fetchChangesSince(ts: number) {
        return Promise.resolve({ data: [] as any[], serverTimestamp: ts });
    }
};

const apiServices = {
    syncWithBackend(entry: OutboxAny) { return syncWithBackend(entry); }
};

const syncState = {
    lastPulledAt: { items: 0 }
};

function groupById(entries: OutboxAny[]): OutboxAny[][] {
    const map = new Map<string, OutboxAny[]>();
    for (const e of entries) {
        const arr = map.get(e.id) ?? [];
        arr.push(e);
        map.set(e.id, arr);
    }
    return Array.from(map.values());
}
