import { useMatches } from "@tanstack/react-router";

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    /**
     * The store page starts with a full-width picture or color under the header,
     * and sets its own margins.
     */
    hasHero?: boolean;
  }
}

/** Whether the current page has a hero. A page that failed to load shows an error instead. */
export const useHasHero = () =>
  useMatches({
    select: (matches) =>
      matches.some((match) => match.staticData.hasHero && match.status === "success"),
  });
