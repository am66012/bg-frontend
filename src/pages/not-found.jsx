import { Link } from "react-router-dom";
import { BookmarkIcon } from "@/components/brand/icons";
import { EmptyState } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";

export function NotFound() {
  return (
    <EmptyState
      icon={<BookmarkIcon size={32} />}
      title="This page isn't on the shelf"
      action={
        <Button asChild variant="primary">
          <Link to="/">Back to today</Link>
        </Button>
      }
    >
      The link may be old. Your books and notes are safe.
    </EmptyState>
  );
}
