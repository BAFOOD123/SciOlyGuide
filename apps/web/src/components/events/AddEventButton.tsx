"use client";

import { useState, useTransition } from "react";
import { toggleEvent } from "@/app/home-actions";

/** "Add to my events" — saves the event to the student's list. */
export function AddEventButton({ slug }: { slug: string }) {
  const [added, setAdded] = useState(false);
  const [pending, start] = useTransition();
  if (added) return <span className="btn btn-ghost cursor-default text-emerald-700 dark:text-emerald-300">✓ In your events</span>;
  return (
    <button
      type="button"
      className="btn btn-primary"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await toggleEvent(slug);
          setAdded(true);
        })
      }
    >
      + Add to my events
    </button>
  );
}
