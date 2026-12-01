import type { DataSource } from "@/lib/api/fallback";
import { cn } from "@/lib/utils";

type ApiStatusNoteProps = {
  source: DataSource | null;
  error?: string;
  className?: string;
};

/**
 * Says why a page isn't showing live data: a quiet note for demo data
 * (development only), a visible error when the load failed.
 */
export function ApiStatusNote({ source, error, className }: ApiStatusNoteProps) {
  if (!error || (source !== "mock" && source !== "error")) return null;

  if (source === "error") {
    return (
      <span role="alert" className={cn(className, "text-[12px] font-medium text-red-600")}>
        Couldn&apos;t load from the server: {error}
      </span>
    );
  }

  return <span className={className}>Demo data — API error: {error}</span>;
}
