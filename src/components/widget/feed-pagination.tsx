import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { ChevronLeft, ChevronRight } from "@/components/icons";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
} from "@/components/ui/pagination";
import { pageHref, pageItems } from "@/lib/utils";
import { getLastPage, type FeedTab, type PostQuery } from "@/services/posts";

type Props = { href: string; page: number };

/** Without `page` it is dimmed, so the numbers don't move when there is nowhere to go. */
function StepLink({
  label,
  href,
  page,
  children,
}: {
  label: string;
  href: string;
  page: number | null;
  children: ReactNode;
}) {
  return (
    <PaginationItem>
      {page === null ? (
        <PaginationLink asChild className="pointer-events-none opacity-50">
          <span aria-hidden>{children}</span>
        </PaginationLink>
      ) : (
        <PaginationLink asChild>
          <Link href={pageHref(href, page)} aria-label={label} title={label}>
            {children}
          </Link>
        </PaginationLink>
      )}
    </PaginationItem>
  );
}

function PageLinks({ href, page, lastPage }: Props & { lastPage: number }) {
  if (page === 1 && lastPage === 1) return null;
  return (
    <Pagination className="pt-8">
      <PaginationContent>
        <StepLink
          label="Previous page"
          href={href}
          page={page > 1 ? Math.min(page - 1, lastPage) : null}
        >
          <ChevronLeft animated={false} />
        </StepLink>
        {pageItems(page, lastPage).map((item, index) => (
          <PaginationItem key={index}>
            {item === "…" ? (
              <PaginationEllipsis />
            ) : (
              <PaginationLink asChild isActive={item === page}>
                <Link href={pageHref(href, item)} aria-label={`Page ${item}`}>
                  {item}
                </Link>
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
        <StepLink
          label="Next page"
          href={href}
          page={page < lastPage ? page + 1 : null}
        >
          <ChevronRight animated={false} />
        </StepLink>
      </PaginationContent>
    </Pagination>
  );
}

async function CountedPageLinks({
  tab,
  query,
  ...props
}: Props & { tab: FeedTab; query: PostQuery }) {
  const lastPage = await getLastPage(tab, query).catch((error) => {
    console.error(error);
    return null;
  });
  return <PageLinks {...props} lastPage={lastPage ?? props.page + 1} />;
}

/** The page links under the feed. `href`: the feed's first page. */
export function FeedPagination(
  props: Props & { tab: FeedTab; query: PostQuery },
) {
  const { href, page } = props;
  return (
    // Counting can take seconds. Until then, only the pages up to the next one are known.
    <Suspense
      fallback={<PageLinks href={href} page={page} lastPage={page + 1} />}
    >
      <CountedPageLinks {...props} />
    </Suspense>
  );
}
