// Minimal GitHub client for one data repo: read the files at the branch head,
// write several files in a single commit (Git Data API, fast-forward only).
const inBrowser = typeof window !== "undefined";

export function repoClient({ repo, token, branch = "main" }) {
  const base = `https://api.github.com/repos/${repo}`;
  async function req(path, { method = "GET", body } = {}) {
    const r = await fetch(base + path, {
      method,
      ...(inBrowser ? { cache: "no-store" } : {}),
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) {
      let msg = "";
      try {
        msg = (await r.json()).message || "";
      } catch {}
      const e = new Error(
        r.status === 401
          ? "GitHub rejected the token (401) — check or renew it."
          : r.status === 404
            ? `Repo ${repo} or branch ${branch} not found (404) — or the token has no access to it.`
            : r.status === 403
              ? `GitHub refused (403): ${msg || "the token needs Contents: read and write"}`
              : `GitHub ${method} ${path}: ${r.status} ${msg}`,
      );
      e.status = r.status;
      throw e;
    }
    return r.json();
  }

  return {
    /** The branch head: commit sha, tree sha and { path: blobSha } of the files at the root. */
    async head() {
      const ref = await req(`/git/ref/heads/${branch}`);
      const commit = await req(`/git/commits/${ref.object.sha}`);
      const tree = await req(`/git/trees/${commit.tree.sha}`);
      const files = {};
      for (const t of tree.tree) if (t.type === "blob") files[t.path] = t.sha;
      return { commit: ref.object.sha, tree: commit.tree.sha, files };
    },
    async readJson(sha) {
      const b = await req(`/git/blobs/${sha}`);
      const bin = atob(b.content.replace(/\n/g, ""));
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    },
    /** Commit [{ path, json }] on top of `head`. Sets f.sha on each file. Throws with status 422 if the branch moved. */
    async commitFiles(head, files, message) {
      const entries = [];
      for (const f of files) {
        const blob = await req(`/git/blobs`, { method: "POST", body: { content: JSON.stringify(f.json, null, 1) + "\n", encoding: "utf-8" } });
        f.sha = blob.sha;
        entries.push({ path: f.path, mode: "100644", type: "blob", sha: blob.sha });
      }
      const tree = await req(`/git/trees`, { method: "POST", body: { base_tree: head.tree, tree: entries } });
      const commit = await req(`/git/commits`, { method: "POST", body: { message, tree: tree.sha, parents: [head.commit] } });
      await req(`/git/refs/heads/${branch}`, { method: "PATCH", body: { sha: commit.sha, force: false } });
      return commit.sha;
    },
  };
}
