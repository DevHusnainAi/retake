import { Icon } from "@/app/icons";
import type { Sort } from "@/lib/library-rules";
import styles from "./tools.module.css";

const SORTS: Record<Sort, string> = { newest: "Newest", oldest: "Oldest", longest: "Longest" };

/** At the end of the row with the filters: the search, and the order. */
export function Tools({
  search,
  onSearch,
  sort,
  onSort,
}: {
  search: string;
  onSearch(search: string): void;
  sort: Sort;
  onSort(sort: Sort): void;
}) {
  return (
    <div className={styles.tools}>
      <label className={styles.find}>
        <Icon name="search" className="size-4.5" />
        <input type="search" aria-label="Search videos and steps" placeholder="Search videos" value={search} onChange={(event) => onSearch(event.target.value)} />
      </label>
      <select aria-label="Sort" className={styles.sort} value={sort} onChange={(event) => onSort(event.target.value as Sort)}>
        {Object.entries(SORTS).map(([value, words]) => (
          <option key={value} value={value}>
            {words}
          </option>
        ))}
      </select>
    </div>
  );
}
