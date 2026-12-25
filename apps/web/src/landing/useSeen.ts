import { useEffect, useRef } from "react";
/** Marks a part of the page once it is on screen, so its drawing starts when someone can see it. */
export function useSeen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    el.classList.add("wait");
    const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { el.classList.remove("wait"); el.classList.add("seen"); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(el); return () => { io.disconnect(); el.classList.remove("wait"); };
  }, []);
  return ref;
}
