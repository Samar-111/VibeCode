"use client";

import dynamic from "next/dynamic";
import React from "react";

const PlaygroundWorkspace = dynamic(
  () =>
    import("@/modules/playground/components/playground-workspace").then(
      (mod) => mod.PlaygroundWorkspace
    ),
  { ssr: false }
);

export default function DemoPlaygroundPage() {
  return <PlaygroundWorkspace playgroundId="demo" isDemo={true} />;
}
