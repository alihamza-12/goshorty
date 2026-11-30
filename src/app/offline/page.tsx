import type { Metadata } from "next";
import OfflineView from "@/components/OfflineView";

export const metadata: Metadata = {
  title: "GoShorty — Offline",
  description: "You are offline.",
  robots: { index: false },
};

export default function OfflinePage() {
  return <OfflineView />;
}
