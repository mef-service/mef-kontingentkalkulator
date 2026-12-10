import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const config = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
const VERT = "mef-kontingentkalkulator.vercel.app";

describe("vercel.json", () => {
  it("sender fortsatt noindex på alle filer", () => {
    assert.deepEqual(config.headers, [
      { source: "/(.*)", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ]);
  });

  it("har én midlertidig omdirigering fra vercel.app til samme sti på kontingentkalkulator.mef.no", () => {
    assert.deepEqual(config.redirects, [
      {
        source: "/:path*",
        has: [{ type: "host", value: VERT }],
        destination: "https://kontingentkalkulator.mef.no/:path*",
        permanent: false,
      },
    ]);
  });

  it("treffer bare den ene verten, ikke forhåndsvisninger eller det nye domenet", () => {
    const verdi = config.redirects[0].has[0].value;
    // Verdien sjekkes både som eksakt tekst og som regulært uttrykk, så testen holder uansett hvordan Vercel tolker den.
    const treffer = (vert) => vert === verdi || new RegExp(`^${verdi}$`).test(vert);
    assert.ok(treffer(VERT));
    for (const vert of [
      "mef-kontingentkalkulator-abc123xyz-team.vercel.app",
      "mef-kontingentkalkulator-git-claude-omdirigering-vercel-app-team.vercel.app",
      "mef-kontingentkalkulator-team.vercel.app",
      "kontingentkalkulator.mef.no",
      "localhost:8000",
    ]) {
      assert.equal(treffer(vert), false, `${vert} skal ikke omdirigeres`);
    }
  });
});
