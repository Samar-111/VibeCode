"use client";

import dynamic from "next/dynamic";
import React from "react";
import { useParams } from "next/navigation";

const PlaygroundWorkspace = dynamic(
  () =>
    import("@/modules/playground/components/playground-workspace").then(
      (mod) => mod.PlaygroundWorkspace
    ),
  { ssr: false }
);

const MainPlaygroundPage = () => {
  const { id } = useParams<{ id: string }>();
  return <PlaygroundWorkspace playgroundId={id} isDemo={id === "demo"} />;
};

export default MainPlaygroundPage;
