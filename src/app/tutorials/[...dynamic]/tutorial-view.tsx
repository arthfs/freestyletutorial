"use client";

import type { ReactNode } from "react";
import { useSession } from "next-auth/react";
import { getcontext } from "@/app/context";
import TutorialClient from "./tutorial-client";

export default function TutorialView({
  params,
  children,
}: {
  params: Promise<{ dynamic?: string[] }>;
  children: ReactNode;
}) {
  const { status } = useSession();
  const { user, loading } = getcontext();

  if (status !== "authenticated") return children;
  if (loading) return <main className="auth-message">Loading your profile...</main>;
  if (!user) {
    return <main className="auth-message" role="alert">Unable to load your profile. Please refresh and try again.</main>;
  }
  return <TutorialClient params={params} />;
}
