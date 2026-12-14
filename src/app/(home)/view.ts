import { pageHref } from "@/lib/utils";
import type { FeedTab } from "@/services/posts";

export const tabs = ["hot", "new", "top"] as const;
export const periods = ["day", "week", "month"] as const;

export type Tab = (typeof tabs)[number];
export type Period = (typeof periods)[number];
/** `path`: the page that shows this feed, `/` if left out. */
export type HomeView = { tab: Tab; period: Period; path?: "/posts" };

const tabLabels = { hot: "Hot", new: "New", top: "Top" };
const periodLabels = { day: "Day", week: "Week", month: "Month" };

type SearchParams = Record<string, string | string[] | undefined>;

/** Unknown or missing values fall back to Hot and Day. */
export function parseHomeView(params: SearchParams): HomeView {
  return {
    tab: tabs.find((tab) => tab === params.tab) ?? "hot",
    period: periods.find((period) => period === params.period) ?? "day",
  };
}

/** The list of posts to load: Top has one per period. */
export function feedTab({ tab, period }: HomeView): FeedTab {
  return tab === "top" ? `top-${period}` : tab;
}

/** Leaves the defaults out, so the default view is the plain path. */
export function homeHref({ tab, period, path }: HomeView): string {
  const params = new URLSearchParams();
  if (tab !== "hot") params.set("tab", tab);
  if (period !== "day") params.set("period", period);
  const query = params.toString();
  return `${path ?? "/"}${query && `?${query}`}`;
}

/** One link per tab, for `FeedSection`. */
export function homeLinks(view: HomeView) {
  return tabs.map((tab) => ({
    label: tabLabels[tab],
    href: homeHref({ ...view, tab }),
    active: tab === view.tab,
  }));
}

/** One link per period of the Top tab, for `FeedSection`. They open at the start of the posts. */
export function periodLinks(view: HomeView) {
  return periods.map((period) => ({
    label: periodLabels[period],
    href: pageHref(homeHref({ ...view, period }), 1),
    active: period === view.period,
  }));
}
