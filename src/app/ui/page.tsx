import type { Metadata } from "next";
import type { ReactNode } from "react";

import { Input } from "@/components/form/input";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/overlay/dialog";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "UI · Emaki",
  robots: { index: false },
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={title} className="flex flex-col gap-5">
      <h2 id={title} className="text-lg font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Example({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <h3 className="text-xs text-muted-foreground">{label}</h3>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

export default function UiPage() {
  return (
    <main className="mx-auto flex max-w-[60rem] flex-col gap-12 px-6 py-10">
      <h1 className="text-2xl font-bold">UI components</h1>

      <Section title="Dialog">
        <Example label="default">
          <Dialog>
            <DialogTrigger asChild>
              <Button type="button" variant="outline" tone="secondary">
                Rename
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Rename Board</DialogTitle>
                <DialogDescription>
                  Only you can see this name.
                </DialogDescription>
              </DialogHeader>
              <Input aria-label="Board name" defaultValue="Landscapes" />
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline" tone="secondary">
                    Cancel
                  </Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button type="button">Rename</Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </Example>
        <Example label="taller than the screen">
          <Dialog>
            <DialogTrigger asChild>
              <Button type="button" variant="outline" tone="secondary">
                Show list
              </Button>
            </DialogTrigger>
            <DialogContent aria-describedby={undefined}>
              <DialogTitle>Long List</DialogTitle>
              <ul className="flex flex-col gap-3">
                {Array.from({ length: 60 }, (_, index) => (
                  <li key={index}>Item {index + 1}</li>
                ))}
              </ul>
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button">Done</Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </Example>
      </Section>
    </main>
  );
}
