import "server-only";
import { videos } from "./reports";

/** 30 folders of 30 files stay below 1000, the most that can be deleted at once. */
const PAGE = { limit: 30 };

/** Some of the files in this folder and in the folders in it. None only when it is empty. */
async function someFiles(folder: string): Promise<string[]> {
  const { data, error } = await videos().list(folder, PAGE);
  if (error) throw error;
  const lists = data.map(({ id, name }) => {
    const path = `${folder}/${name}`;
    return id === null ? someFiles(path) : [path]; // a folder has no id
  });
  return (await Promise.all(lists)).flat();
}

/** Deletes everything in a folder, also uploads that were never finished. Safe to call again. */
export async function deleteFolder(folder: string): Promise<void> {
  for (;;) {
    const paths = await someFiles(folder);
    if (paths.length === 0) return;
    const { data, error } = await videos().remove(paths);
    if (error) throw error;
    if (data.length === 0) throw new Error("The files in storage could not be deleted");
  }
}
