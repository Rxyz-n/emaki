import type { Metadata } from "next";
import { Suspense } from "react";
import { HomeContent } from "./home-content";

export const metadata: Metadata = { title: "Emaki" };

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="mx-auto max-w-[90rem] px-6">
      <Suspense fallback={<HomeContent />}>
        <HomeContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
