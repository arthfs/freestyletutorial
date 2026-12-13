"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import FormDialog from "../request/page";
import { getcontext } from "../../context";

const tutorialRoutes = [
  { label: "Lower", href: "/tutorials/lower" },
  { label: "Upper", href: "/tutorials/upper" },
  { label: "Sit", href: "/tutorials/sit" },
];

export default function BasicMenu() {
  const pathname = usePathname();
  const { user } = getcontext();
  const { status } = useSession();
  const [logoutOpen, setLogoutOpen] = React.useState(false);

  if (pathname === "/login" || pathname === "/register") return null;

  const isCurrent = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  const tutorialIsCurrent = pathname.startsWith("/tutorials/");

  return (
    <>
      <header className="site-header">
        <Link className="site-brand" href="/" aria-label="Freestyle home">
          Freestyle
        </Link>
        <nav className="site-nav" aria-label="Main navigation">
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>
            Home
          </Link>
          <details className="nav-dropdown">
            <summary aria-current={tutorialIsCurrent ? "page" : undefined}>
              Tutorials
            </summary>
            <div className="nav-dropdown-menu">
              {tutorialRoutes.map((route) => (
                <Link
                  key={route.href}
                  href={route.href}
                  aria-current={isCurrent(route.href) ? "page" : undefined}
                >
                  {route.label}
                </Link>
              ))}
            </div>
          </details>
          <Link
            href="/progress-tracker"
            aria-current={isCurrent("/progress-tracker") ? "page" : undefined}
          >
            Progress
          </Link>
          <Link
            href="/bookmarked"
            aria-current={isCurrent("/bookmarked") ? "page" : undefined}
          >
            Saved
          </Link>
          <Link
            href="/glossary"
            aria-current={isCurrent("/glossary") ? "page" : undefined}
          >
            Glossary
          </Link>
        </nav>
        <div className="site-actions">
          {status === "authenticated" ? <>
          <FormDialog />
          <details className="site-menu">
            <summary className="site-account">
              {user?.name || "Account"}
            </summary>
            <div className="site-menu-panel">
              <Link href="/settings">Settings</Link>
              <Link href="/about">About</Link>
              <a href="mailto:arthursaintlouis96@gmail.com">Contact</a>
              <button type="button" onClick={() => setLogoutOpen(true)}>
                Sign out
              </button>
            </div>
          </details>
          </> : (
            <Link className="site-account" href={`/login?callbackUrl=${encodeURIComponent(pathname)}`}>
              Sign in
            </Link>
          )}
        </div>
      </header>
      <Dialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        aria-labelledby="logout-dialog-title"
      >
        <DialogTitle id="logout-dialog-title">Sign out of Freestyle?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            You can sign in again at any time to return to your tutorials and
            progress.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button className="button" onClick={() => setLogoutOpen(false)}>
            Cancel
          </Button>
          <Button
            className="button button-primary"
            onClick={async () => {
              setLogoutOpen(false);
              await signOut({ redirectTo: "/login" });
            }}
          >
            Sign out
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
