import { redirect } from "next/navigation";

// The chapter list moved to /student (Milestone 2).
export default function ChaptersRedirect() {
  redirect("/student");
}
