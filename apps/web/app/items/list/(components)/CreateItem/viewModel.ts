import { useTranslation } from 'react-i18next';
import useCreateItemMutation from '@/app/items/list/(components)/CreateItem/api/useCreateItemMutation';
import { showSuccessToast, showErrorToast } from '@fordevreason/ui/components/feedback/toastUtils';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';
import useCreateItemForm from './hooks/useCreateItemForm';
import { useEffect, useRef, useState } from 'react';
import { Replicache, WriteTransaction, ReadTransaction } from 'replicache';

type Mutators = {
    upsertItem: (tx: WriteTransaction, args: { id: string; name: string; updatedAt?: number }) => Promise<void>;
    deleteItem: (tx: WriteTransaction, args: { id: string }) => Promise<void>;
};

type Item = { id: string; name: string; updatedAt: number };

const useCreateItem = () => {
    const repRef = useRef<Replicache<Mutators> | null>(null); // <-- type the Replicache instance
    const form = useCreateItemForm();

     const [items, setItems] = useState<Item[]>([]);

    const { t } = useTranslation();
    const { closeModal } = useModalStore();
    const { mutate: createItem, isPending } = useCreateItemMutation({
        onCreateSuccessfully: () => {
            showSuccessToast(t('success'));
            closeModal();
        },
        onCreateFailure: () => {
            showErrorToast("Error al momento de crear el item");
        },
    });

    async function scanItems(tx: ReadTransaction): Promise<Item[]> {
        const out: Item[] = [];
        for await (const e of tx.scan({ prefix: 'item/' })) {
            console.log("e from scanitems", e);
            const v = e.value as Item | undefined;
            if (v) out.push(v);
        }
        out.sort((a, b) => b.updatedAt - a.updatedAt);
        return out;
    }

    useEffect(() => {
        console.log("Initializing Replicache...");
        if (repRef.current) return;
        console.log("Initializing Replicache... 2");

        const rep = new Replicache({
            name: 'items-demo',
            licenseKey: /*process.env.NEXT_PUBLIC_REPLICACHE_LICENSE_KEY ??*/ 'YOUR-DEV-KEY',
            pushURL: '/api/replicache/push',
            pullURL: '/api/replicache/pull',
            // Pull regularly; you can also wire a "poke" to call rep.pull()
            pullInterval: 10_000,
            mutators: {
                // Optimistic local write; server will reconcile updatedAt/name via pull
                async upsertItem(tx, args: { id: string; name: string; updatedAt?: number }) {
                    const doc = { id: args.id, name: args.name, updatedAt: Date.now() };
                    await tx.set(`item/${args.id}`, doc);
                },
                async deleteItem(tx, args: { id: string }) {
                    await tx.del(`item/${args.id}`);
                },
            },
        });

        console.log("Initializing Replicache... 3");


        const unsub = rep.subscribe(scanItems, { onData: setItems });

        console.log("Initializing Replicache... 4");

        repRef.current = rep;
        console.log("Initializing Replicache... 5");

        return () => {
        console.log("unsubscribing... ");

            unsub();
            rep.close();
            repRef.current = null;
        };
    }, []);

    const saveItem = async () => {
        const rep = repRef.current!;
        const id = crypto.randomUUID();
        // You may need to get the name from form values
        const values = form.getValues();
        console.log("Initializing Replicache... saveitem() 6");

        try {
        const res = await rep.mutate.upsertItem({ id, name: values.name });
        }
        catch(e) {
            console.log("Error in upsertItem:", e);
        }
        // createItem({
        //     name: values.name,
        // });
    };

    return {
        ...form,
        isPending,
        saveItem,
        items,
    };
}

export default useCreateItem;