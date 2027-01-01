import { useEffect, type RefObject } from "react";

/**
 * For the one form of a page. On a computer the cursor starts in its first empty field. On a phone the keyboard would
 * then cover the page before anyone read it, and when it opens later, the form goes up so that its button shows too.
 */
export function useInView(form: RefObject<HTMLFormElement | null>) {
  useEffect(() => {
    const el = form.current!;
    if (matchMedia("(pointer: fine)").matches) {
      const fields = [...el.querySelectorAll<HTMLInputElement>("input:not([type=hidden])")];
      (fields.find((field) => !field.value) ?? fields[0])?.focus({ preventScroll: true });
      return;
    }
    const opened = () => el.contains(document.activeElement) && el.scrollIntoView({ block: "start" });
    visualViewport?.addEventListener("resize", opened);
    return () => visualViewport?.removeEventListener("resize", opened);
  }, [form]);
}
