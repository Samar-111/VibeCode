"use client";

import React from "react";
import { LogoutButtonProps } from "../types";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";

const LogoutButton = ({ children }: LogoutButtonProps) => {
  const router = useRouter();
  const onLogout = async () => {
    await signOut({ redirect: false });
    router.push("/");
    router.refresh();
  };
  return (
    <span className="cursor-pointer block" onClick={onLogout}>
      {children}
    </span>
  );
};

export default LogoutButton;
