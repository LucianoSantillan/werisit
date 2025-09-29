'use client';
import { useEffect, useRef, useState, ReactNode } from 'react';
import { Replicache, WriteTransaction, ReadTransaction } from 'replicache';
import { ReplicacheContext, type Mutators, type Item, type Space, type ReplicacheContextValue } from '@/shared/lib/replicache';

async function scanItems(tx: ReadTransaction): Promise<Item[]> {
    const out: Item[] = [];

    for await (const entry of tx.scan({ prefix: 'item/' })) {
        // The entry IS the value directly when using scan with prefix
        if (entry && typeof entry === 'object' && 'id' in entry && 'name' in entry) {
            const item = entry as Item;
            out.push(item);
        }
    }

    out.sort((a, b) => b.updatedAt - a.updatedAt);
    return out;
}

async function scanSpaces(tx: ReadTransaction): Promise<Space[]> {
    const out: Space[] = [];

    for await (const entry of tx.scan({ prefix: 'space/' })) {
        // The entry IS the value directly when using scan with prefix
        if (entry && typeof entry === 'object' && 'id' in entry && 'name' in entry) {
            const space = entry as Space;
            out.push(space);
        }
    }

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
    const [items, setItems] = useState<Item[]>([]);
    const [spaces, setSpaces] = useState<Space[]>([]);
    const [isReady, setIsReady] = useState(false);


    useEffect(() => {

        // Prevent multiple instances during React StrictMode
        if (repRef.current) {
            // Reset isClosing if we're reusing the instance
            isClosingRef.current = false;
            setIsReady(true);
            return;
        }

        isClosingRef.current = false;

        const rep = new Replicache({
            name: 'items-demo',
            pushURL: '/api/replicache/push',
            pullURL: '/api/replicache/pull',
            pullInterval: 5_000,
            mutators: {
                async upsertItem(tx: WriteTransaction, args: { id: string; name: string; image?: { url: string }; updatedAt?: number }) {
                    const doc: Item = { id: args.id, name: args.name, updatedAt: Date.now() };
                    if (args.image) {
                        doc.image = args.image;
                    }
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


        // // Subscribe to items
        // const unsubItems = rep.subscribe(scanItems, {
        //     onData: (newItems) => {
        //         // Only update state if not closing
        //         if (!isClosingRef.current) {
        //             setItems(newItems);
        //             setIsReady(true);
        //         }
        //     }
        // });

        // // Subscribe to spaces
        // const unsubSpaces = rep.subscribe(scanSpaces, {
        //     onData: (newSpaces) => {
        //         // Only update state if not closing
        //         if (!isClosingRef.current) {
        //             setSpaces(newSpaces);
        //         }
        //     }
        // });

        // // Combine unsubscribe functions
        // const unsub = () => {
        //     unsubItems();
        //     unsubSpaces();
        // };

        // Set isReady to true immediately after subscription (empty state is valid)
        setIsReady(true);


        repRef.current = rep;
        // unsubRef.current = unsub;

        // return () => {

        //     isClosingRef.current = true;

        //     // Unsubscribe first
        //     if (unsubRef.current) {
        //         unsubRef.current();
        //         unsubRef.current = null;
        //     }

           
        // };
    }, []);

    const contextValue: ReplicacheContextValue = {
        replicache: repRef.current,
        // items,
        // spaces,
        isReady,
    };

    return (
        <ReplicacheContext.Provider value={contextValue}>
            {children}
        </ReplicacheContext.Provider>
    );
};