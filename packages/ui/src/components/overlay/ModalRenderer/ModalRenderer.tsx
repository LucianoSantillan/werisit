// components/ModalRenderer.tsx
'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { useModalStore } from './modalStore';

/**
 * 
 * @returns A portal that renders the active modal component.
 * It listens to the modal store for the active modal and renders it in a portal.
 * It also handles closing the modal when clicking outside of it.
 * This component should be used at the root of your application, typically in the layout or main component.
 */
const ModalRenderer = () => {
  const { activeModal, modals, closeModal } = useModalStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  if (!mounted || !activeModal) return null;

  const Component = modals[activeModal.id];
  if (!Component) return null;

  return createPortal(
    <div
      data-testid="modal-overlay"
      onClick={closeModal} // closes when clicking ANY outside space
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)', // dark + transparent
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '1rem', // <== this gives spacing around the modal (optional)
      }}
    >
      <div
        data-testid="modal-content"
        onClick={(e) => e.stopPropagation()} // prevents close when clicking inside
        style={{
          background: 'white',
          padding: '2rem',
          borderRadius: '0.5rem',
          maxWidth: '100%',
          maxHeight: '100%',
          overflow: 'auto',
        }}
      >
        <Component {...activeModal.props} />
      </div>
    </div>,
    document.body
  );
};

export default ModalRenderer;
