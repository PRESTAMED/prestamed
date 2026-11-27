"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { track } from "./track";

export function TrackView({ slug, name }: { slug: string; name: string }) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    track(slug, name);
  }, [slug, name]);
  return null;
}

export function TrackedLink(props: {
  slug: string;
  metric: string;
  href: string;
  className?: string;
  children: ReactNode;
  external?: boolean;
  download?: boolean;
}) {
  return (
    <a
      href={props.href}
      className={props.className}
      onClick={() => track(props.slug, props.metric)}
      {...(props.external ? { target: "_blank", rel: "noopener" } : {})}
      {...(props.download ? { download: "" } : {})}
    >
      {props.children}
    </a>
  );
}
