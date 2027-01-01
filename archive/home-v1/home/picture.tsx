/** A picture from public/landing, loaded when it is near. The size keeps its place until then. */
export const Picture = ({
  name,
  size: [width, height],
  alt = "",
  className,
}: {
  name: string;
  size: readonly [width: number, height: number];
  alt?: string;
  className?: string;
}) => (
  // eslint-disable-next-line @next/next/no-img-element -- already small and sharp: made for this page
  <img
    src={`/landing/${name}.webp`}
    width={width}
    height={height}
    alt={alt}
    className={className}
    loading="lazy"
  />
);
