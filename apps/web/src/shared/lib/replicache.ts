'use client';
import { createContext, useContext } from 'react';
import { Replicache, WriteTransaction } from 'replicache';
import { v4 as uuidv4 } from 'uuid';

export type Mutators = {
    upsertItem: (tx: WriteTransaction, args: { id: string; name: string; image?: { url: string }; quantity?: number; updatedAt?: number }) => Promise<void>;
    deleteItem: (tx: WriteTransaction, args: { id: string }) => Promise<void>;
    upsertSpace: (tx: WriteTransaction, args: { id: string; name: string; parentSpaceId?: string | null; updatedAt?: number }) => Promise<void>;
    deleteSpace: (tx: WriteTransaction, args: { id: string }) => Promise<void>;
};

export type Item = { id: string; name: string; image?: { url: string }; quantity?: number; updatedAt: number };
export type Space = { id: string; name: string; parentSpaceId?: string | null; updatedAt: number };

export interface ReplicacheContextValue {
    replicache: Replicache<Mutators> | null;
    // items: Item[];
    // spaces: Space[];
    isReady: boolean;
}

export interface CreateSpaceParams {
    name: string;
    parentSpaceId?: string | null;
}

export interface ReplicacheGuaranteedValue {
    replicache: Replicache<Mutators>;
    // items: Item[];
    // spaces: Space[];
    isReady: boolean;
    createSpace: (params: CreateSpaceParams) => Promise<void>;
    deleteSpace: (id: string) => Promise<void>;
}

export const ReplicacheContext = createContext<ReplicacheContextValue | null>(null);

export const useReplicache = (): ReplicacheGuaranteedValue => {
    const context = useContext(ReplicacheContext);
    if (!context) {
        throw new Error('useReplicache must be used within a ReplicacheProvider');
    }

    // Return loading state if replicache is not ready yet
    if (!context.replicache) {
        return {
            replicache: null as any, // Will be handled by loading state
            // items: [],
            // spaces: [],
            isReady: false,
            createSpace: async () => {
                throw new Error('Replicache not ready yet');
            },
            deleteSpace: async () => {
                throw new Error('Replicache not ready yet');
            },
        };
    }

    const replicache = context.replicache;

    const createSpace = async (params: CreateSpaceParams) => {
        const id = uuidv4();
        await replicache.mutate.upsertSpace({
            id,
            name: params.name.trim(),
            parentSpaceId: params.parentSpaceId
        });
    };

    const deleteSpace = async (id: string) => {
        await replicache.mutate.deleteSpace({ id });
    };

    return {
        replicache,
        // items: context.items,
        // spaces: context.spaces,
        isReady: context.isReady,
        createSpace,
        deleteSpace,
    };
};