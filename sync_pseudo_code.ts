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
interface OutboxEntry {
    id: string;
    table: string;
    action: ActionType;
    payload?: unknown;
    timestamp: number;
    status: OutboxStatus;
    retryCount: number;
    lastTriedAt?: number;
}

type ActionType = 'create' | 'update' | 'delete';
type OutboxStatus = 'queued' | 'syncing' | 'synced' | 'error';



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

            const outboxRow: OutboxEntry = {
                id: newId,
                table: 'items',
                action: 'create',
                payload: itemRow,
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
            const pending = localdb.outboxTable.get(['queued', 'error', 'syncing']);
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

    const groups = groupById(due).map(reduceToCanonical);

    for (const group of groups) {
        await processOutboxGroup(group);
        ui.ItemsList.refresh();// Single render per group
    }
}

// Adds comments explaining the logic of reduceToCanonical
function reduceToCanonical(entries: OutboxEntry[]): OutboxEntry[] {
    // Sort entries in ascending order by their original timestamp
    const sorted = [...entries].sort((a, b) => a.timestamp - b.timestamp);

    // The last entry after sorting is the most recent operation
    const final = sorted[sorted.length - 1];

    // If the most recent action is a delete, only keep that delete operation
    if (final.action === 'delete') return [final];

    // If at least one action in the sequence was a create, 
    // collapse the whole chain into a single create with the latest data
    if (sorted.some(e => e.action === 'create')) {
        return [{ ...final, action: 'create' }];
    }

    // Otherwise, keep just the latest update operation
    return [final]; // latest update only
}


async function processOutboxGroup(entries: OutboxEntry[]) {
    const [entry] = entries;

    // Stop before hitting the network if we've exhausted retries
    if (entry.retryCount >= MAX_RETRIES) {
        return;
    }

    try {
        const ok = await apiServices.syncWithBackend(entry);
        if (ok) {
            entry.status = 'synced';
            entry.retryCount = 0;
            return;
        }
        throw new Error('Backend rejected');
    } catch {
        entry.retryCount += 1;
        entry.status = 'error';
        entry.lastTriedAt = now();

        ui.NeedsAttentionBadge.refresh();
    } finally {
        localdb.outboxTable.update(entry);
    }
}



// Network adapter
async function syncWithBackend(entry: OutboxEntry): Promise<boolean> {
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
        save(entry: any) { return true; },
        get(id: any) { return null as any; },
        put(row: any) { },
    },
    outboxTable: {
        save(entry: any) { return true; },
        get(statuses: string[]) { return [] as OutboxEntry[]; },
        update(entry: any) { },
    }
};

const apiclient = {
    post(entry: any) { },
    patch(entry: any) { },
    delete(entry: any) { }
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
    syncWithBackend(entry: OutboxEntry) { return syncWithBackend(entry); }
};

const syncState = {
    lastPulledAt: { items: 0 }
};

function groupById(entries: OutboxEntry[]): OutboxEntry[][] {
    const map = new Map<string, OutboxEntry[]>();
    for (const e of entries) {
        const arr = map.get(e.id) ?? [];
        arr.push(e);
        map.set(e.id, arr);
    }
    return Array.from(map.values());
}
