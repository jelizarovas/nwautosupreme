import * as React from "react";

// Warm an entire comparison together, including the hidden finish and its masks.
// The surrounding layout, anchors and keyboard controls are always present.
export function useNearViewport(ref) {
  const [ready, setReady] = React.useState(() => !("IntersectionObserver" in window));
  React.useEffect(() => {
    if (ready || !ref.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setReady(true);
    }, { rootMargin: "800px 0px" });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ready, ref]);
  return ready;
}
