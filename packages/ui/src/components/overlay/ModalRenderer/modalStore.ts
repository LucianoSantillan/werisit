// eslint-disable @typescript-eslint/no-unused-vars
// eslint-disable @typescript-eslint/no-explicit-any

// stores/modalStore.ts
import { ReactNode } from 'react';
import { create } from 'zustand';

export type ModalId = 'createItem' | 'createSpace' | 'editItem' | 'confirmDelete';

interface ModalEntry {
  id: ModalId;
  props?: Record<string, any>;
}

interface ModalStore {
  modals: Partial<Record<ModalId, (props: any) => JSX.Element>>
  activeModal: ModalEntry | null;
  register: (id: ModalId, component: (props: any) => ReactNode) => void;
  openModal: (id: ModalId, props?: Record<string, any>) => void;
  closeModal: () => void;
}

export const useModalStore = create<ModalStore>((set, get) => ({
  modals: {},
  activeModal: null,
  register: (id, component) =>
    set((state) => ({
      modals: {
        ...state.modals,
        [id]: component,
      },
    })),
  openModal: (id, props = {}) => {
    const component = get().modals[id];
    if (!component) {
      console.warn(`Modal with id "${id}" is not registered.`);
      return;
    }
    set({ activeModal: { id, props } });
  },
  closeModal: () => set({ activeModal: null }),
}));
