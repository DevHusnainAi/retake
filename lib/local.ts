import type { Draft, Recording, Report } from "./types";

// Reports and recordings saved in this browser, in IndexedDB.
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
        db.createObjectStore("reports", { keyPath: "id" }).createIndex("createdAt", "createdAt");
        db.createObjectStore("recordings", { keyPath: "id" }).createIndex("byReport", [
          "reportId",
          "createdAt",
        ]);
      }
      if (oldVersion < 2) {
        db.createObjectStore("drafts", { keyPath: "id" });
        // Keys are [draftId, "screen" or "cam", number], so they sort in recording order.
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

/** Newest first. */
export async function listReports(): Promise<Report[]> {
  const reports = await run<Report[]>("reports", "readonly", (s) => s.index("createdAt").getAll());
  return reports.reverse();
}

export function getReport(id: string): Promise<Report | undefined> {
  return run("reports", "readonly", (s) => s.get(id));
}

export async function saveReport(report: Report): Promise<void> {
  await run("reports", "readwrite", (s) => s.put(report));
}

/** Oldest first, so the bug comes before its retakes. */
export function listRecordings(reportId: string): Promise<Recording[]> {
  // An array sorts after every number, so this covers all createdAt values.
  const range = IDBKeyRange.bound([reportId], [reportId, []]);
  return run("recordings", "readonly", (s) => s.index("byReport").getAll(range));
}

/** The newest recording decides, so a new retake stays open until it has a verdict. */
export async function isFixed(reportId: string): Promise<boolean> {
  return (await listRecordings(reportId)).at(-1)?.verdict === "fixed";
}

export async function saveRecording(recording: Recording): Promise<void> {
  await run("recordings", "readwrite", (s) => s.put(recording));
}

export async function setVerdict(
  recordingId: string,
  verdict: NonNullable<Recording["verdict"]>,
): Promise<void> {
  // Read and write in one transaction, so nothing can change in between.
  const found = await run<Recording | undefined>("recordings", "readwrite", (s) => {
    const req: IDBRequest<Recording | undefined> = s.get(recordingId);
    req.onsuccess = () => {
      if (req.result) s.put({ ...req.result, verdict });
    };
    return req;
  });
  if (!found) throw new Error(`No recording with id ${recordingId}`);
}

export type Track = "screen" | "cam";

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

export async function saveDraft(draft: Draft): Promise<void> {
  await run("drafts", "readwrite", (s) => s.put(draft));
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

/** Turns a finished draft into a recording. Saving twice gives the same result as saving once. */
export function publishDraft(draft: Draft, recording: Recording): Promise<void> {
  return write(["reports", "recordings", "drafts", "chunks"], (tx) => {
    if (draft.kind === "bug") {
      const report: Report = {
        id: recording.reportId,
        title: draft.title,
        createdAt: draft.createdAt,
      };
      tx.objectStore("reports").put(report);
    }
    tx.objectStore("recordings").put(recording);
    tx.objectStore("drafts").delete(draft.id);
    tx.objectStore("chunks").delete(chunkRange(draft.id));
  });
}
