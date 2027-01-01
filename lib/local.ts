import type { Draft } from "./types";

// Recordings that are not saved yet, in this browser's IndexedDB.
//
// To add a store: raise VERSION and add an `if (oldVersion < 3)` block below.
// Never change a block that shipped.
const NAME = "retake";
const VERSION = 2;

let opening: Promise<IDBDatabase> | undefined;

export function openDb(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(NAME, VERSION);
    req.onupgradeneeded = ({ oldVersion }) => {
      const db = req.result;
      if (oldVersion < 1) {
        // Not used any more: saved reports are on the server. Old ones are left alone.
        db.createObjectStore("reports", { keyPath: "id" }).createIndex("createdAt", "createdAt");
        db.createObjectStore("recordings", { keyPath: "id" }).createIndex("byReport", [
          "reportId",
          "createdAt",
        ]);
      }
      if (oldVersion < 2) {
        db.createObjectStore("drafts", { keyPath: "id" });
        // Keys are [draftId, track, number], so they sort in recording order.
        db.createObjectStore("chunks");
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      // Let go when another tab needs to upgrade; the next call opens it again.
      db.onversionchange = () => {
        db.close();
        opening = undefined;
      };
      db.onclose = () => {
        opening = undefined;
      };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  }).catch((error) => {
    opening = undefined; // so a retry can work
    throw error;
  });
  return opening;
}

/** Runs one request and waits until its transaction is safely finished. */
async function run<T>(
  store: string,
  mode: IDBTransactionMode,
  request: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const req = request(tx.objectStore(store));
    tx.oncomplete = () => resolve(req.result);
    // A full disk aborts the transaction without an error on the request.
    tx.onabort = () => reject(tx.error ?? req.error);
  });
}

export type Track = "screen" | "sound" | "cam";

// An array sorts after every string and number, so these cover all keys that start the same way.
const chunkRange = (...start: string[]) => IDBKeyRange.bound(start, [...start, []]);

/** Runs several writes as one: all of them happen, or none. */
async function write(stores: string[], work: (tx: IDBTransaction) => void): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, "readwrite");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    work(tx);
  });
}

/** Newest first. */
export async function listDrafts(): Promise<Draft[]> {
  const drafts = await run<Draft[]>("drafts", "readonly", (s) => s.getAll());
  return drafts.sort((a, b) => b.createdAt - a.createdAt);
}

export function getDraft(id: string): Promise<Draft | undefined> {
  return run("drafts", "readonly", (s) => s.get(id));
}

/** Changes a draft that is there. One that was shared or deleted in another tab does not come back. */
export function saveDraft(draft: Draft): Promise<void> {
  return write(["drafts"], (tx) => {
    const store = tx.objectStore("drafts");
    store.getKey(draft.id).onsuccess = ({ target }) => {
      if ((target as IDBRequest).result !== undefined) store.put(draft);
    };
  });
}

/** Saves the next second of video together with the draft it belongs to. */
export function saveChunk(draft: Draft, track: Track, n: number, chunk: Blob): Promise<void> {
  return write(["drafts", "chunks"], (tx) => {
    tx.objectStore("drafts").put(draft);
    tx.objectStore("chunks").put(chunk, [draft.id, track, n]);
  });
}

/** Everything recorded on one track, or null when there is nothing. */
export async function getTrack(draftId: string, track: Track): Promise<Blob | null> {
  const chunks = await run<Blob[]>("chunks", "readonly", (s) =>
    s.getAll(chunkRange(draftId, track)),
  );
  return chunks.length ? new Blob(chunks, { type: chunks[0].type }) : null;
}

export function deleteDraft(id: string): Promise<void> {
  return write(["drafts", "chunks"], (tx) => {
    tx.objectStore("drafts").delete(id);
    tx.objectStore("chunks").delete(chunkRange(id));
  });
}
