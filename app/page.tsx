import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { auth } from "@/auth";
import { WINTERMUTE_HOST, parsePasskeySession } from "@/lib/passkey-session";

export default async function RootPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${encodeURIComponent(c.value)}`)
    .join("; ");

  const passkeySession = await parsePasskeySession(cookieHeader);
  if (passkeySession) redirect("/live");

  const session = await auth();
  if (session?.user) redirect("/live");

  const hdrs = await headers();
  const host = (hdrs.get("x-forwarded-host") || hdrs.get("host") || "")
    .split(",")[0]!
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, "");

  if (host === WINTERMUTE_HOST) {
    redirect("/_auth");
  }

  redirect("/login");
}
