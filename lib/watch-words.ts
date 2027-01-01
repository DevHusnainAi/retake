/** Where the database stops counting. */
const MOST = 1000;

export const watchedBy = (people: number) =>
  `${people >= MOST ? `${MOST}+` : people} ${people === 1 ? "person" : "people"} watched`;
