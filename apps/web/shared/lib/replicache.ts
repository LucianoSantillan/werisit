'use client';
import { createContext, useContext } from 'react';
import { Replicache, WriteTransaction } from 'replicache';

export type Mutators = {
    upsertItem: (tx: WriteTransaction, args: { id: string; name: string; updatedAt?: number }) => Promise<void>;
    deleteItem: (tx: WriteTransaction, args: { id: string }) => Promise<void>;
};

export type Item = { id: string; name: string; updatedAt: number };

export interface ReplicacheContextValue {
    replicache: Replicache<Mutators> | null;
    items: Item[];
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