import { createHash } from "node:crypto";
import { IndexView } from "@/components/index-view";
import { maxSnapshotLength, restoreSnapshot } from "@/lib/shared-index";
import { getStocks } from "@/lib/stocks";

export const instant = false;

function readSnapshot(encoded: unknown) {
  if (typeof encoded !== "string" || encoded.length > maxSnapshotLength || !/^[\w-]+$/.test(encoded)) return null;
  try {
    const json = Buffer.from(encoded, "base64url").toString("utf8");
    const digest = createHash("sha256").update(json).digest("hex").slice(0, 24);
    return restoreSnapshot(JSON.parse(json), `snapshot-${digest}`);
  } catch {
    return null;
  }
}

export default async function Page({ params, searchParams }: PageProps<"/i/[id]">) {
  const [{ id }, { snapshot }] = await Promise.all([params, searchParams]);
  const shared = snapshot === undefined ? null : readSnapshot(snapshot);
  if (snapshot !== undefined && !shared) {
    return <h1 className="pt-16 text-xl font-semibold">This index snapshot link is invalid.</h1>;
  }
  return <IndexView key={shared?.id ?? id} id={shared?.id ?? id} shared={shared} stocks={await getStocks()} />;
}
