import { collection, doc, onSnapshot, setDoc, writeBatch } from 'firebase/firestore';
import { firestoreSync } from '../firestore-sync';

jest.mock('../firebase', () => ({
  db: {},
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(() => ({ __col: true })),
  doc: jest.fn(() => ({ __ref: true })),
  onSnapshot: jest.fn(),
  setDoc: jest.fn(),
  deleteDoc: jest.fn(),
  writeBatch: jest.fn(),
}));

const mockCollection = collection as jest.Mock;
const mockDoc = doc as jest.Mock;
const mockOnSnapshot = onSnapshot as jest.Mock;
const mockSetDoc = setDoc as jest.Mock;
const mockWriteBatch = writeBatch as jest.Mock;

/**
 * Two document shapes that are structurally compatible with `SyncableDocument`
 * but have NO relationship to `StoredItem`/`StoredSpace`. This deliberately
 * proves `firestore-sync.ts` accepts arbitrary `{ id: string, ...}` shaped
 * data without importing feature-layer store types (PR1 acceptance criteria:
 * the generic bound `subscribe<T>`/`OnRemoteChange<T>`/`RemoteChange<T>` and
 * the plain params on `pushDocument`/`pushBatch` must all still typecheck).
 */
type FakeGadget = { id: string; label: string; note?: string };
type FakeWidget = { id: string; count: number; active: boolean };

describe('firestoreSync — structural SyncableDocument acceptance', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('pushDocument strips undefined fields for an arbitrary structural document (shape A)', async () => {
    const gadget: FakeGadget = { id: 'g1', label: 'gadget-one', note: undefined };

    await firestoreSync.pushDocument('household-1', 'items', 'g1', gadget);

    expect(mockDoc).toHaveBeenCalledWith({}, 'households/household-1/items', 'g1');
    expect(mockSetDoc).toHaveBeenCalledWith({ __ref: true }, { id: 'g1', label: 'gadget-one' });
  });

  it('pushDocument strips undefined fields for a differently-shaped document (shape B)', async () => {
    const widget: FakeWidget = { id: 'w1', count: 3, active: true };

    await firestoreSync.pushDocument('household-1', 'spaces', 'w1', widget);

    expect(mockSetDoc).toHaveBeenCalledWith({ __ref: true }, { id: 'w1', count: 3, active: true });
  });

  it('pushBatch chunks and commits arbitrary structural documents', async () => {
    const mockBatchSet = jest.fn();
    const mockBatchCommit = jest.fn().mockResolvedValue(undefined);
    mockWriteBatch.mockReturnValue({ set: mockBatchSet, commit: mockBatchCommit });

    const documents: Record<string, FakeGadget> = {
      g1: { id: 'g1', label: 'gadget-one' },
      g2: { id: 'g2', label: 'gadget-two' },
    };

    await firestoreSync.pushBatch('household-1', 'items', documents);

    expect(mockBatchSet).toHaveBeenCalledTimes(2);
    expect(mockBatchSet).toHaveBeenCalledWith({ __ref: true }, { id: 'g1', label: 'gadget-one' });
    expect(mockBatchSet).toHaveBeenCalledWith({ __ref: true }, { id: 'g2', label: 'gadget-two' });
    expect(mockBatchCommit).toHaveBeenCalledTimes(1);
  });

  it('subscribe maps snapshot changes into typed RemoteChange entries for a structural document type', () => {
    const onChange = jest.fn();
    let capturedCallback: ((snapshot: unknown) => void) | undefined;
    mockOnSnapshot.mockImplementation((_colRef: unknown, successCb: (snapshot: unknown) => void) => {
      capturedCallback = successCb;
      return jest.fn();
    });

    firestoreSync.subscribe<FakeGadget>('household-1', 'items', onChange);

    expect(mockCollection).toHaveBeenCalledWith({}, 'households/household-1/items');
    expect(capturedCallback).toBeDefined();

    capturedCallback!({
      docChanges: () => [
        {
          type: 'added',
          doc: { id: 'g1', data: () => ({ id: 'g1', label: 'gadget-one' }) },
        },
      ],
    });

    expect(onChange).toHaveBeenCalledWith([
      { type: 'added', docId: 'g1', data: { id: 'g1', label: 'gadget-one' } },
    ]);
  });
});
