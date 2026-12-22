import { useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from "react";

/** A handful of routes doesn't need a router library. */
export type Route =
  | { page: "home" | "rule" }
  | { page: "studio" }
  | { page: "board" | "record"; talkId: string; key: string }
  | { page: "worker"; code: string }
  | { page: "missing" };

const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());
addEventListener("popstate", changed);
addEventListener("hashchange", changed);

export function navigate(to: string) {
  history.pushState(null, "", to);
  changed();
  scrollTo(0, 0);
}

export function useRoute(): Route {
  const address = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => location.pathname + location.hash,
  );
  return parse(address);
}

export function parse(address: string): Route {
  // The supervisor key sits after "#", which browsers never send to a server.
  const [path, key = ""] = address.split("#");
  const [first = "", second = ""] = path.split("/").filter(Boolean);
  if (!first) return { page: "home" };
  if (first === "new") return { page: "studio" };
  if (first === "rule") return { page: "rule" };
  if ((first === "board" || first === "record") && second) return { page: first, talkId: second, key };
  if (first === "t") return { page: "worker", code: second.toUpperCase() };
  return { page: "missing" };
}

export const boardPath = (talkId: string, key: string) => `/board/${talkId}#${key}`;
export const recordPath = (talkId: string, key: string) => `/record/${talkId}#${key}`;
export const workerPath = (code: string) => `/t/${code}`;

export function Link({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || rest.target) return;
    event.preventDefault();
    navigate(href);
  };
  return <a href={href} onClick={follow} {...rest} />;
}
