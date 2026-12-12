"use client";

import {
  QueryClientProvider as _QueryClientProvider,
  QueryClient,
} from "@tanstack/react-query";
import type { ReactNode } from "react";

let browserQueryClient: QueryClient | undefined;

function getQueryClient() {
  // One client per server request, one shared client in the browser.
  if (typeof window === "undefined") return new QueryClient();
  return (browserQueryClient ??= new QueryClient());
}

export function QueryClientProvider({ children }: { children: ReactNode }) {
  return (
    <_QueryClientProvider client={getQueryClient()}>
      {children}
    </_QueryClientProvider>
  );
}
