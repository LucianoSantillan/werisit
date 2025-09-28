'use client';
import { useEffect, useRef, useState, ReactNode } from 'react';
import { Replicache, WriteTransaction, ReadTransaction } from 'replicache';
import { ReplicacheContext, type Mutators, type Item, type Space, type ReplicacheContextValue } from '@/shared/lib/replicache';

async function scanItems(tx: ReadTransaction): Promise<Item[]> {
    console.log('🔍 scanItems called');
    const out: Item[] = [];
    let scanCount = 0;

    for await (const entry of tx.scan({ prefix: 'item/' })) {
        scanCount++;
        console.log(`🔍 scanItems - entry ${scanCount}:`, entry);

        // The entry IS the value directly when using scan with prefix
        if (entry && typeof entry === 'object' && 'id' in entry && 'name' in entry) {
            const item = entry as Item;
            console.log(`🔍 scanItems - parsed item:`, item);
            out.push(item);
        }
    }

    console.log(`🔍 scanItems - total entries scanned: ${scanCount}, items found: ${out.length}`);
    console.log(`🔍 scanItems - final items:`, out);

    out.sort((a, b) => b.updatedAt - a.updatedAt);
    return out;
}

async function scanSpaces(tx: ReadTransaction): Promise<Space[]> {
    console.log('🔍 scanSpaces called');
    const out: Space[] = [];
    let scanCount = 0;

    for await (const entry of tx.scan({ prefix: 'space/' })) {
        scanCount++;
        console.log(`🔍 scanSpaces - entry ${scanCount}:`, entry);

        // The entry IS the value directly when using scan with prefix
        if (entry && typeof entry === 'object' && 'id' in entry && 'name' in entry) {
            const space = entry as Space;
            console.log(`🔍 scanSpaces - parsed space:`, space);
            out.push(space);
        }
    }

    console.log(`🔍 scanSpaces - total entries scanned: ${scanCount}, spaces found: ${out.length}`);
    console.log(`🔍 scanSpaces - final spaces:`, out);

    out.sort((a, b) => b.updatedAt - a.updatedAt);
    return out;
}

interface ReplicacheProviderProps {
    children: ReactNode;
}

export const ReplicacheProvider = ({ children }: ReplicacheProviderProps) => {
    const repRef = useRef<Replicache<Mutators> | null>(null);
    const unsubRef = useRef<(() => void) | null>(null);
    const isClosingRef = useRef(false);
    const mountIdRef = useRef(Math.random().toString(36));
    const [items, setItems] = useState<Item[]>([]);
    const [spaces, setSpaces] = useState<Space[]>([]);
    const [isReady, setIsReady] = useState(false);

    const mountId = mountIdRef.current;
    console.info(`[${mountId}] Rendering ReplicacheProvider`);
    console.log(`[${mountId}] Replicache is ready:`, isReady);
    console.log(`[${mountId}] Replicache Current items:`, items);
    console.log(`[${mountId}] Current repRef:`, repRef.current ? 'exists' : 'null');
    console.log(`[${mountId}] isClosing:`, isClosingRef.current);

    // Global error handler to catch InvalidStateError
    useEffect(() => {
        const handleError = (event: ErrorEvent) => {
            if (event.error && event.error.name === 'InvalidStateError') {
                console.error(`[${mountId}] 🚨 InvalidStateError caught:`, event.error);
                console.error(`[${mountId}] 🚨 Context - repRef:`, repRef.current ? 'exists' : 'null');
                console.error(`[${mountId}] 🚨 Context - isClosing:`, isClosingRef.current);
            }
        };

        window.addEventListener('error', handleError);
        return () => window.removeEventListener('error', handleError);
    }, [mountId]);

    // Also catch unhandled promise rejections
    useEffect(() => {
        const handleRejection = (event: PromiseRejectionEvent) => {
            if (event.reason && event.reason.name === 'InvalidStateError') {
                console.error(`[${mountId}] 🚨 InvalidStateError in promise:`, event.reason);
                console.error(`[${mountId}] 🚨 Context - repRef:`, repRef.current ? 'exists' : 'null');
                console.error(`[${mountId}] 🚨 Context - isClosing:`, isClosingRef.current);
            }
        };

        window.addEventListener('unhandledrejection', handleRejection);
        return () => window.removeEventListener('unhandledrejection', handleRejection);
    }, [mountId]);

    useEffect(() => {
        console.log(`[${mountId}] 🚀 useEffect MOUNT - Starting initialization`);

        // Prevent multiple instances during React StrictMode
        if (repRef.current) {
            console.log(`[${mountId}] ⚠️  Replicache already initialized, skipping...`);
            console.log(`[${mountId}] Existing instance status - isClosing:`, isClosingRef.current);
            // Reset isClosing if we're reusing the instance
            isClosingRef.current = false;
            setIsReady(true);
            return;
        }

        console.log(`[${mountId}] 🔧 Initializing NEW Replicache instance...`);
        isClosingRef.current = false;

        const rep = new Replicache({
            name: 'items-demo',
            pushURL: '/api/replicache/push',
            pullURL: '/api/replicache/pull',
            pullInterval: 5_000,
            mutators: {
                async upsertItem(tx: WriteTransaction, args: { id: string; name: string; updatedAt?: number }) {
                    const doc = { id: args.id, name: args.name, updatedAt: Date.now() };
                    await tx.set(`item/${args.id}`, doc);
                },
                async deleteItem(tx: WriteTransaction, args: { id: string }) {
                    await tx.del(`item/${args.id}`);
                },
                async upsertSpace(tx: WriteTransaction, args: { id: string; name: string; parentSpaceId?: string | null; updatedAt?: number }) {
                    const doc = { id: args.id, name: args.name, parentSpaceId: args.parentSpaceId, updatedAt: Date.now() };
                    await tx.set(`space/${args.id}`, doc);
                },
                async deleteSpace(tx: WriteTransaction, args: { id: string }) {
                    await tx.del(`space/${args.id}`);
                },
            },
        });

        console.log(`[${mountId}] ✅ Replicache instance created:`, rep);

        // Subscribe to items
        const unsubItems = rep.subscribe(scanItems, {
            onData: (newItems) => {
                console.log(`[${mountId}] 📊 onData Items called - items count:`, newItems.length);
                console.log(`[${mountId}] 📊 onData Items - items:`, newItems);
                console.log(`[${mountId}] 📊 onData Items - isClosing:`, isClosingRef.current);
                // Only update state if not closing
                if (!isClosingRef.current) {
                    setItems(newItems);
                    setIsReady(true);
                    console.log(`[${mountId}] ✅ Items state updated - isReady: true, items:`, newItems);
                } else {
                    console.log(`[${mountId}] ⚠️  Skipping items state update - component is closing`);
                }
            }
        });

        // Subscribe to spaces
        const unsubSpaces = rep.subscribe(scanSpaces, {
            onData: (newSpaces) => {
                console.log(`[${mountId}] 📊 onData Spaces called - spaces count:`, newSpaces.length);
                console.log(`[${mountId}] 📊 onData Spaces - spaces:`, newSpaces);
                console.log(`[${mountId}] 📊 onData Spaces - isClosing:`, isClosingRef.current);
                // Only update state if not closing
                if (!isClosingRef.current) {
                    setSpaces(newSpaces);
                    console.log(`[${mountId}] ✅ Spaces state updated - spaces:`, newSpaces);
                } else {
                    console.log(`[${mountId}] ⚠️  Skipping spaces state update - component is closing`);
                }
            }
        });

        // Combine unsubscribe functions
        const unsub = () => {
            unsubItems();
            unsubSpaces();
        };

        // Set isReady to true immediately after subscription (empty state is valid)
        setIsReady(true);
        console.log(`[${mountId}] ✅ Set ready immediately after subscription`);

        // Manual pull for debugging
        rep.pull().then(async () => {
            console.log(`[${mountId}] 🔄 Manual pull completed`);

            // Debug: manually scan the database to see what's there
            const debugItems = await rep.query(async (tx) => {
                console.log(`[${mountId}] 🔍 Debug scan - starting`);
                const allEntries: Array<{ key: string, value: any }> = [];
                //I COMMENTED JUST TO AVOID TS ERRORS. FIX LATER
                // for await (const entry of tx.scan()) {
                //     allEntries.push({ key: entry?.key, value: entry.value });
                // }
                console.log(`[${mountId}] 🔍 Debug scan - all entries:`, allEntries);

                return await scanItems(tx);
            });
            console.log(`[${mountId}] 🔍 Debug scan - items found:`, debugItems);
        }).catch((err) => {
            console.error(`[${mountId}] ❌ Manual pull failed:`, err);
        });

        repRef.current = rep;
        unsubRef.current = unsub;
        console.log(`[${mountId}] 📌 Stored refs - repRef and unsubRef set`);

        // Expose replicache instance for debugging
        (window as any).debugRep = rep;
        (window as any).debugScanItems = async () => {
            const items = await rep.query(scanItems);
            console.log('🔍 Manual debug scan - items:', items);
            return items;
        };

        return () => {
            console.log(`[${mountId}] 🧹 CLEANUP STARTED - Component unmounting`);
            console.log(`[${mountId}] 🧹 Before cleanup - repRef:`, repRef.current ? 'exists' : 'null');
            console.log(`[${mountId}] 🧹 Before cleanup - unsubRef:`, unsubRef.current ? 'exists' : 'null');

            isClosingRef.current = true;
            console.log(`[${mountId}] 🧹 Set isClosing = true`);

            // Unsubscribe first
            if (unsubRef.current) {
                console.log(`[${mountId}] 🧹 Unsubscribing...`);
                try {
                    unsubRef.current();
                    console.log(`[${mountId}] ✅ Unsubscribed successfully`);
                } catch (e) {
                    console.warn(`[${mountId}] ❌ Error during unsubscribe:`, e);
                }
                unsubRef.current = null;
            }

            // Don't close immediately - wait longer to see if this is StrictMode
            const cleanupTimeout = setTimeout(() => {
                console.log(`[${mountId}] 🧹 Timeout executing - checking if cleanup needed`);

                // If isClosing is still true after timeout, this is real cleanup
                if (isClosingRef.current && repRef.current) {
                    console.log(`[${mountId}] 🧹 Real cleanup - closing Replicache instance...`);
                    try {
                        repRef.current.close();
                        console.log(`[${mountId}] ✅ Replicache closed successfully`);
                    } catch (e) {
                        console.warn(`[${mountId}] ❌ Error during Replicache close:`, e);
                    }
                    repRef.current = null;
                } else {
                    console.log(`[${mountId}] ⚠️  Cleanup cancelled or no repRef to close`);
                }
            }, 200); // Longer timeout to detect StrictMode remount


            console.log(`[${mountId}] 🧹 CLEANUP FUNCTION COMPLETED (timeout scheduled)`);

            // Don't actually clean up during StrictMode - just set closing flag temporarily
            // Real cleanup only happens on actual component unmount
        };
    }, []);

    const contextValue: ReplicacheContextValue = {
        replicache: repRef.current,
        items,
        spaces,
        isReady,
    };

    return (
        <ReplicacheContext.Provider value={contextValue}>
            {children}
        </ReplicacheContext.Provider>
    );
};