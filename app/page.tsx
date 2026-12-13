import { redirect } from "next/navigation";

// Signed-out visitors are sent to /login by proxy.ts before reaching here.
export default function Home() {
  redirect("/chapters");
}
