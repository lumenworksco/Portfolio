"use client";

import { useEffect, useState } from "react";
import { readCache, writeCache, timeAgo } from "@/components/GitHubActivity";

const USERNAME = "iPwnds";
const CACHE_KEY = "dx-feed-hf-v1";

interface Repo {
  id: string;
  kind: "model" | "dataset";
  downloads: number;
  likes: number;
}

interface HFModelDataset {
  id: string;
  downloads?: number;
  likes?: number;
}

interface Snapshot {
  repos: Repo[];
  fetchedAt: number;
}

async function load(): Promise<Snapshot> {
  const get = (kind: "models" | "datasets") =>
    fetch(`https://huggingface.co/api/${kind}?author=${USERNAME}`).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<HFModelDataset[]>;
    });
  const [models, datasets] = await Promise.all([get("models"), get("datasets")]);
  const repos: Repo[] = [
    ...(Array.isArray(models) ? models : []).map((m) => ({
      id: m.id,
      kind: "model" as const,
      downloads: m.downloads ?? 0,
      likes: m.likes ?? 0,
    })),
    ...(Array.isArray(datasets) ? datasets : []).map((d) => ({
      id: d.id,
      kind: "dataset" as const,
      downloads: d.downloads ?? 0,
      likes: d.likes ?? 0,
    })),
  ].sort((a, b) => b.downloads - a.downloads);
  return { repos, fetchedAt: Date.now() };
}

export function HuggingFaceActivity() {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    const cached = readCache<Snapshot>(CACHE_KEY);
    if (cached) {
      queueMicrotask(() => alive && setSnap(cached));
    } else {
      load()
        .then((s) => {
          writeCache(CACHE_KEY, s);
          if (alive) setSnap(s);
        })
        .catch(() => alive && setFailed(true));
    }
    return () => {
      alive = false;
    };
  }, []);

  if (failed) {
    return (
      <p className="gh-msg">
        Hugging Face did not answer just now.{" "}
        <a href={`https://huggingface.co/${USERNAME}`} target="_blank" rel="noopener noreferrer">
          See the profile ↗
        </a>
      </p>
    );
  }

  if (!snap) {
    return (
      <div className="gh-skeleton" aria-busy="true" aria-label="Loading Hugging Face activity">
        <span />
        <span />
        <span />
        <span />
      </div>
    );
  }

  const { repos } = snap;
  const totalDownloads = repos.reduce((n, r) => n + r.downloads, 0);
  const top = repos.slice(0, 6);
  const max = Math.max(1, ...top.map((r) => r.downloads));

  return (
    <div className="gh">
      <div className="gh-head">
        <a href={`https://huggingface.co/${USERNAME}`} target="_blank" rel="noopener noreferrer">
          @{USERNAME}
        </a>
        <span>
          <b>{repos.length}</b> repo{repos.length !== 1 ? "s" : ""} · <b>{totalDownloads.toLocaleString("en-US")}</b> downloads
        </span>
      </div>

      {repos.length === 0 ? (
        <p className="gh-msg">No public repos yet.</p>
      ) : (
        <ul className="hf-list">
          {top.map((repo) => (
            <li key={repo.id} style={{ ["--w" as string]: `${(repo.downloads / max) * 100}%` }}>
              <span className="hf-kind" data-kind={repo.kind}>
                {repo.kind}
              </span>
              <a
                href={`https://huggingface.co/${repo.kind === "dataset" ? "datasets/" : ""}${repo.id}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {repo.id.split("/").pop()}
              </a>
              <span className="hf-dl">{repo.downloads.toLocaleString("en-US")}↓</span>
            </li>
          ))}
        </ul>
      )}
      <p className="gh-fetched">fetched {timeAgo(snap.fetchedAt)}</p>
    </div>
  );
}
