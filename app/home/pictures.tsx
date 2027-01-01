import { portrait } from "./sample-data";

export const Picture = ({ name }: { name: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- one fixed size, already small
  <img src={`/landing/${name}.webp`} width={1440} height={810} alt="" />
);

export const Person = ({ name }: { name: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- one fixed size, already small
  <img src={portrait(name)} width={128} height={128} alt="" />
);
