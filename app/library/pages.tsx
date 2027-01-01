import { Icon } from "@/app/icons";
import styles from "./pages.module.css";

/** Which page of the videos this is, and the way to the others. Nothing when there is one. */
export function Pages({ page, pages, onPage }: { page: number; pages: number; onPage(page: number): void }) {
  if (pages < 2) return null;
  return (
    <nav aria-label="Pages" className={styles.pages}>
      <p>
        Page {page} of {pages}
      </p>
      <button type="button" aria-label="Previous page" className={styles.back} disabled={page === 1} onClick={() => onPage(page - 1)}>
        <Icon name="go" className="size-4" />
      </button>
      {Array.from({ length: pages }, (_, i) => (
        <button key={i} type="button" aria-current={i + 1 === page ? "page" : undefined} onClick={() => onPage(i + 1)}>
          {i + 1}
        </button>
      ))}
      <button type="button" aria-label="Next page" disabled={page === pages} onClick={() => onPage(page + 1)}>
        <Icon name="go" className="size-4" />
      </button>
    </nav>
  );
}
