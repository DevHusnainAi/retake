import { useEffect, useRef } from "react";

/** Shows a camera or a screen while it is on. */
export function StreamVideo({ stream, ...props }: { stream: MediaStream } & React.ComponentProps<"video">) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);
  return <video ref={video} autoPlay muted playsInline {...props} />;
}
