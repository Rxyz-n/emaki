import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { Input } from "@/components/form/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/form/input-group";
import { Bookmark, Search } from "@/components/icons";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/overlay/popover";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
} from "@/components/ui/pagination";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SegmentedControl,
  SegmentedLinks,
} from "@/components/widget/segmented-control";

export const metadata: Metadata = {
  title: "UI · Emaki",
  robots: { index: false },
};

const variants = ["default", "outline", "ghost", "link"] as const;
const tones = ["default", "secondary", "destructive"] as const;
const styles = variants.flatMap((variant) =>
  tones.map((tone) => ({ variant, tone, label: `${variant}, ${tone}` })),
);
const sizes = ["xs", "sm", "default", "lg"] as const;
const iconSizes = ["icon-xs", "icon-sm", "icon", "icon-lg"] as const;
const tabs = ["hot", "new", "top"];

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

async function TabsExample({
  searchParams,
}: {
  searchParams?: PageProps<"/ui">["searchParams"];
}) {
  const tab = (await searchParams)?.tab ?? "hot";
  const items = tabs.map((name) => ({
    label: name,
    href: `/ui?tab=${name}`,
    active: name === tab,
  }));
  return (
    <Example label="default">
      <SegmentedLinks label="Example tabs" links={items} scroll={false} />
    </Example>
  );
}

const fieldGrid = "grid items-start gap-x-6 gap-y-5 sm:grid-cols-2";

export default function UiPage({ searchParams }: PageProps<"/ui">) {
  return (
    <main className="mx-auto flex max-w-[60rem] flex-col gap-12 px-6 py-10">
      <h1 className="text-2xl font-bold">UI components</h1>

      <Section title="Badge">
        {styles.map(({ variant, tone, label }) => (
          <Example key={label} label={label}>
            <Badge variant={variant} tone={tone}>
              text
            </Badge>
            <Badge variant={variant} tone={tone}>
              <Bookmark animated={false} />
              icon
            </Badge>
            <Badge asChild variant={variant} tone={tone}>
              <Link href="/">asChild link</Link>
            </Badge>
          </Example>
        ))}
      </Section>

      <Section title="Breadcrumb">
        <Example label="default">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/">Home</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/ui">UI components</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Breadcrumb</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </Example>
        <Example label="long name">
          <Breadcrumb aria-label="Long breadcrumb">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/">Home</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>
                  #kono_subarashii_sekai_ni_shukufuku_wo!_kurenai_densetsu
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </Example>
      </Section>

      <Section title="Button">
        {styles.map(({ variant, tone, label }) => (
          <Example key={label} label={label}>
            {sizes.map((size) => (
              <Button
                key={size}
                type="button"
                variant={variant}
                tone={tone}
                size={size}
              >
                <Bookmark animated={false} />
                {size}
              </Button>
            ))}
            {iconSizes.map((size) => (
              <Button
                key={size}
                type="button"
                variant={variant}
                tone={tone}
                size={size}
                aria-label={size}
                title={size}
              >
                <Bookmark animated={false} />
              </Button>
            ))}
            <Button type="button" variant={variant} tone={tone} disabled>
              disabled
            </Button>
          </Example>
        ))}
        <Example label="asChild with a link">
          <Button asChild variant="outline" tone="secondary" size="lg">
            <Link href="/">Home</Link>
          </Button>
        </Example>
      </Section>

      <Section title="Input">
        <div className={fieldGrid}>
          <Example label="default">
            <Input aria-label="Default" placeholder="Board name" />
          </Example>
          <Example label="aria-invalid">
            <Input aria-label="Invalid" aria-invalid defaultValue="name@" />
          </Example>
          <Example label="disabled">
            <Input aria-label="Disabled" disabled defaultValue="Disabled" />
          </Example>
          <Example label="file">
            <Input aria-label="File" type="file" />
          </Example>
        </div>
      </Section>

      <Section title="InputGroup">
        <div className={fieldGrid}>
          <Example label="inline-start">
            <InputGroup>
              <InputGroupInput aria-label="Tag" placeholder="Search tags" />
              <InputGroupAddon>
                <Search animated={false} />
              </InputGroupAddon>
            </InputGroup>
          </Example>
          <Example label="inline-end">
            <InputGroup>
              <InputGroupInput aria-label="Handle" placeholder="username" />
              <InputGroupAddon align="inline-end">
                <InputGroupText>@pixiv.net</InputGroupText>
              </InputGroupAddon>
            </InputGroup>
          </Example>
          <Example label="block-start">
            <InputGroup>
              <InputGroupInput aria-label="Board" placeholder="Landscapes" />
              <InputGroupAddon align="block-start">
                <InputGroupText>Board name</InputGroupText>
              </InputGroupAddon>
            </InputGroup>
          </Example>
          <Example label="block-end">
            <InputGroup>
              <InputGroupTextarea aria-label="Note" placeholder="Add a note…" />
              <InputGroupAddon align="block-end">
                <InputGroupText>Only you can see this</InputGroupText>
                <InputGroupButton
                  variant="default"
                  tone="default"
                  size="sm"
                  className="ml-auto"
                >
                  Save
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
          </Example>
          <Example label="aria-invalid">
            <InputGroup>
              <InputGroupInput
                aria-label="Invalid tag"
                aria-invalid
                defaultValue="one two three"
              />
              <InputGroupAddon align="inline-end">
                <InputGroupText>3/2 tags</InputGroupText>
              </InputGroupAddon>
            </InputGroup>
          </Example>
          <Example label="disabled">
            <InputGroup>
              <InputGroupInput
                aria-label="Disabled tag"
                disabled
                defaultValue="Disabled"
              />
              <InputGroupAddon>
                <Search animated={false} />
              </InputGroupAddon>
            </InputGroup>
          </Example>
          {styles.map(({ variant, tone, label }) => (
            <Example key={label} label={`button: ${label}`}>
              <InputGroup>
                <InputGroupInput aria-label={label} placeholder="Tag" />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton variant={variant} tone={tone}>
                    Add
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            </Example>
          ))}
        </div>
      </Section>

      <Section title="Pagination">
        <Example label="default">
          <Pagination>
            <PaginationContent>
              {[1, 2, 3].map((page) => (
                <PaginationItem key={page}>
                  <PaginationLink asChild isActive={page === 2}>
                    <Link href="/ui">{page}</Link>
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationEllipsis />
              </PaginationItem>
              <PaginationItem>
                <PaginationLink asChild>
                  <Link href="/ui">1000</Link>
                </PaginationLink>
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </Example>
      </Section>

      <Section title="Popover">
        <Example label="side">
          {(["bottom", "top", "left", "right"] as const).map((side) => (
            <Popover key={side}>
              <PopoverTrigger asChild>
                <Button type="button" variant="outline" tone="secondary">
                  {side}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                side={side}
                aria-label={`Popover on the ${side}`}
                className="flex w-60 flex-col items-start gap-3"
              >
                <p>Press Esc or click outside to close.</p>
                <Button
                  type="button"
                  variant="outline"
                  tone="secondary"
                  size="sm"
                >
                  Button
                </Button>
              </PopoverContent>
            </Popover>
          ))}
        </Example>
      </Section>

      <Section title="ScrollArea">
        <div className="grid gap-5 sm:grid-cols-2">
          <Example label="vertical">
            <ScrollArea
              className="h-40 w-full rounded-2xl bg-card"
              scrollbarClassName="py-4"
            >
              <ul className="flex flex-col gap-3 p-4">
                {Array.from({ length: 20 }, (_, index) => (
                  <li key={index}>Item {index + 1}</li>
                ))}
              </ul>
            </ScrollArea>
          </Example>
          <Example label="horizontal, dragToScroll">
            <ScrollArea
              orientation="horizontal"
              dragToScroll
              className="w-full rounded-2xl bg-card"
              scrollbarClassName="px-4"
            >
              <ul className="flex gap-3 p-4">
                {Array.from({ length: 20 }, (_, index) => (
                  <li key={index} className="shrink-0">
                    Item {index + 1}
                  </li>
                ))}
              </ul>
            </ScrollArea>
          </Example>
        </div>
      </Section>

      <Section title="SegmentedControl">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="rounded-[1.25rem] bg-card p-5">
            <SegmentedControl
              label="Layout"
              defaultValue="masonry"
              options={[
                { value: "masonry", label: "Masonry" },
                { value: "grid", label: "Grid" },
              ]}
            />
          </div>
          <div className="rounded-[1.25rem] bg-card p-5">
            <SegmentedControl
              label="Period"
              defaultValue="day"
              options={[
                { value: "day", label: "Day" },
                { value: "week", label: "Week" },
                { value: "month", label: "Month" },
                { value: "year", label: "Year", disabled: true },
              ]}
            />
          </div>
        </div>
      </Section>

      <Section title="SegmentedLinks">
        <Suspense fallback={<TabsExample />}>
          <TabsExample searchParams={searchParams} />
        </Suspense>
      </Section>

      <Section title="Separator">
        <div className="grid gap-5 sm:grid-cols-2">
          <Example label="horizontal">
            <div className="flex w-full flex-col gap-4 rounded-2xl bg-card py-4">
              <p className="px-4">Full width</p>
              <Separator />
              <p className="px-4">Inset with mx-4</p>
              <Separator className="mx-4" />
              <p className="px-4">End</p>
            </div>
          </Example>
          <Example label="vertical">
            <div className="flex items-center gap-3 rounded-2xl bg-card p-4">
              <span className="py-2">Full height</span>
              <Separator orientation="vertical" />
              <span>h-4 self-center</span>
              <Separator orientation="vertical" className="h-4 self-center" />
              <span>End</span>
            </div>
          </Example>
        </div>
      </Section>

      <Section title="Skeleton">
        <Example label="image, text">
          <Skeleton className="h-40 w-30 rounded-2xl" />
          <Skeleton className="h-4 w-48" />
        </Example>
      </Section>
    </main>
  );
}
