/**
 * Plays the icon motions in docs/design-motion.css. Call once with the app's root; returns a clean-up function.
 *
 * A control opts in with `data-motion`. It plays on mouse hover, keyboard focus and tap. `data-playing` stays on
 * until the motion has finished, so moving the mouse away never stops an icon mid-swing.
 */
export function attachMotion(root: HTMLElement): () => void {
  const play = (host: Element | null | undefined) => {
    if (!host || host.hasAttribute("data-playing")) return;
    host.setAttribute("data-playing", "");
    const running = host
      .getAnimations({ subtree: true })
      .filter((a) => a instanceof CSSAnimation && a.animationName.startsWith("mo-"));
    // With reduced motion nothing runs, so this clears straight away.
    void Promise.allSettled(running.map((a) => a.finished)).then(() => host.removeAttribute("data-playing"));
  };
  const hostOf = (target: EventTarget | null) => (target instanceof Element ? target.closest("[data-motion]") : null);

  const onOver = (e: PointerEvent) => {
    const host = hostOf(e.target);
    // Touch also fires pointerover; a tap is handled by click. Moves inside the same control don't count.
    if (e.pointerType !== "mouse" || (e.relatedTarget instanceof Node && host?.contains(e.relatedTarget))) return;
    play(host);
  };
  const onFocus = (e: FocusEvent) => {
    if (e.target instanceof Element && e.target.matches(":focus-visible")) play(hostOf(e.target));
  };
  const onClick = (e: MouseEvent) => play(hostOf(e.target));

  root.addEventListener("pointerover", onOver);
  root.addEventListener("focusin", onFocus);
  root.addEventListener("click", onClick);
  return () => {
    root.removeEventListener("pointerover", onOver);
    root.removeEventListener("focusin", onFocus);
    root.removeEventListener("click", onClick);
  };
}
