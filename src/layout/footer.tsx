import { Github } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

/** Shown on every page by the root layout, at the bottom of the screen if the page is short. */
export function Footer() {
  return (
    <footer className="mt-auto border-t">
      <div className="mx-auto flex max-w-[90rem] items-center justify-between gap-x-6 px-6 py-4">
        {/* Until the side margins are wide enough, the settings button covers this corner. */}
        <div className="text-xs text-muted-foreground max-[95rem]:pl-10">
          <p className="mb-1 md:mb-0.5">
            Emaki is a non-commercial viewer for Danbooru, not affiliated with
            it.
          </p>
          <p>Artwork belongs to its artists.</p>
        </div>
        <Separator orientation="vertical" className="sm:hidden" />
        <Button
          asChild
          variant="ghost"
          tone="secondary"
          size="sm"
          className="max-sm:size-11 max-sm:px-0"
        >
          <a
            href="https://github.com/Rxyz-n/emaki"
            target="_blank"
            rel="noreferrer"
            title="Fork me on GitHub"
          >
            <Github animated={false} className="size-4 max-sm:size-6" />
            {/* Phones: only the icon, but larger. */}
            <span className="max-sm:sr-only">Fork me on GitHub</span>
          </a>
        </Button>
      </div>
    </footer>
  );
}
