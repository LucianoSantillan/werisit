'use client';
import { createContext, useContext } from 'react';
import { Replicache, WriteTransaction } from 'replicache';

export type Mutators = {
    upsertItem: (tx: WriteTransaction, args: { id: string; name: string; updatedAt?: number }) => Promise<void>;
    deleteItem: (tx: WriteTransaction, args: { id: string }) => Promise<void>;
    upsertSpace: (tx: WriteTransaction, args: { id: string; name: string; parentSpaceId?: string | null; updatedAt?: number }) => Promise<void>;
    deleteSpace: (tx: WriteTransaction, args: { id: string }) => Promise<void>;
};

export type Item = { id: string; name: string; updatedAt: number };
export type Space = { id: string; name: string; parentSpaceId?: string | null; updatedAt: number };

export interface ReplicacheContextValue {
    replicache: Replicache<Mutators> | null;
    items: Item[];
    spaces: Space[];
    isReady: boolean;
}

export const ReplicacheContext = createContext<ReplicacheContextValue | null>(null);

export const useReplicache = () => {
    const context = useContext(ReplicacheContext);
    if (!context) {
        throw new Error('useReplicache must be used within a ReplicacheProvider');
    }
    return context;
};