import React, { Suspense } from "react";
import Image from "next/image";
import SignInFormClient from "@/modules/auth/components/sign-in-form-client";

export const dynamic = "force-dynamic";

const Page = () => {
  const googleEnabled =
    Boolean(process.env.AUTH_GOOGLE_ID) &&
    process.env.AUTH_GOOGLE_ID !== "dummy" &&
    Boolean(process.env.AUTH_GOOGLE_SECRET) &&
    process.env.AUTH_GOOGLE_SECRET !== "dummy";

  const githubEnabled =
    Boolean(process.env.AUTH_GITHUB_ID) &&
    process.env.AUTH_GITHUB_ID !== "dummy" &&
    Boolean(process.env.AUTH_GITHUB_SECRET) &&
    process.env.AUTH_GITHUB_SECRET !== "dummy";

  return (
    <div className="flex flex-col items-center justify-center w-full px-4 py-8">
      <Image
        src="/login.svg"
        alt="Login-Image"
        height={240}
        width={240}
        className="mb-4 object-cover"
      />
      <Suspense fallback={<div className="text-zinc-400 text-sm">Loading authentication...</div>}>
        <SignInFormClient
          googleEnabled={googleEnabled}
          githubEnabled={githubEnabled}
        />
      </Suspense>
    </div>
  );
};

export default Page;
