import type { Recording, Report } from "./types";

// Reports and recordings saved in this browser, in IndexedDB.
//
// To add a store (drafts and chunks come with the recorder): raise VERSION and
// add an `if (oldVersion < 2)` block below. Never change a block that shipped.
const NAME = "retake";
const VERSION = 1;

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
