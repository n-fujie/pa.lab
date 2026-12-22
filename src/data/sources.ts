import type { Source } from "@/types/research";

const R = "2026-11-02";

/** Every source read during Phase 0 recovery. Nothing is cited that is not listed here. */
export const sources: Source[] = [
  { id: "ps-home", kind: "personal-site", title: "platodesignlab.com — home", url: "https://www.platodesignlab.com/", retrieved: R, scope: "Full page text" },
  { id: "ps-research", kind: "personal-site", title: "platodesignlab.com — Research Programme", url: "https://www.platodesignlab.com/research", retrieved: R, scope: "Full page text" },
  { id: "ps-systems", kind: "personal-site", title: "platodesignlab.com — Systems", url: "https://www.platodesignlab.com/systems", retrieved: R, scope: "Full page text" },
  { id: "ps-simulator", kind: "personal-site", title: "platodesignlab.com — Simulator", url: "https://www.platodesignlab.com/simulator", retrieved: R, scope: "Full page text" },
  { id: "ps-publications", kind: "personal-site", title: "platodesignlab.com — Publications", url: "https://www.platodesignlab.com/publications", retrieved: R, scope: "Full page text and outbound links" },
  { id: "ps-about", kind: "personal-site", title: "platodesignlab.com — About", url: "https://www.platodesignlab.com/about", retrieved: R, scope: "Full page text" },
  { id: "gh-simulator", kind: "repository", title: "n-fujie/ziran-xeno-simulator — README (v0.4.0)", url: "https://github.com/n-fujie/ziran-xeno-simulator", retrieved: R, scope: "README sections 1–4, CHANGELOG headings" },
  { id: "gh-simulator-limits", kind: "repository-doc", title: "n-fujie/ziran-xeno-simulator — LIMITATIONS.md", url: "https://github.com/n-fujie/ziran-xeno-simulator/blob/main/LIMITATIONS.md", retrieved: R, scope: "Evidence, Models, Meta-boundedness sections" },
  { id: "gh-runtime", kind: "repository", title: "n-fujie/xeno-ziran-runtime — README", url: "https://github.com/n-fujie/xeno-ziran-runtime", retrieved: R, scope: "README through the Post-Active-Inference benchmark section, CHANGELOG headings" },
  { id: "gh-tii", kind: "repository", title: "n-fujie/TII — README", url: "https://github.com/n-fujie/TII", retrieved: R, scope: "README introduction, public interface, architecture" },
  { id: "archive-api", kind: "archive-api", title: "P/A Archive — /api/records", url: "https://archive.platodesignlab.com/api/records", retrieved: R, scope: "Public JSON listing (0 records at retrieval)" },
  { id: "archive-home", kind: "deployment", title: "P/A Archive — home and identifier policy", url: "https://archive.platodesignlab.com/", retrieved: R, scope: "Home page text" },
  { id: "dep-xzs", kind: "deployment", title: "P/A SYSTEM — public research-result viewer", url: "https://xeno-ziran.platodesignlab.com/", retrieved: R, scope: "HTTP reachability only (200)" },
  { id: "dep-xzs-app", kind: "deployment", title: "P/A SYSTEM — Browser Edition", url: "https://xeno-ziran.platodesignlab.com/app/", retrieved: R, scope: "HTTP reachability only (200)" },
  { id: "dep-teoo", kind: "deployment", title: "BODY / TOTAL OBSERVATION — read-only synthetic preview", url: "https://teoo-preview.vercel.app/", retrieved: R, scope: "HTML shell and title only" },
  { id: "dep-tii", kind: "deployment", title: "TII Archive", url: "https://tiiarchive.vercel.app/", retrieved: R, scope: "HTTP reachability only (200)" },
  { id: "author-robotics-23", kind: "author-supplied", title: "Author-supplied design sheet — P/A Xenoantiphilosophical AI Robotics Project, no. 23 “Monolithic Disconnection”", url: "", retrieved: "2026-11-02", scope: "Image supplied by the author in conversation" },
  { id: "author-visuals-batch-2", kind: "author-supplied", title: "Author-supplied images — simulator interface, XB-08 design sheet, robotics artwork", url: "", retrieved: "2026-11-02", scope: "Images supplied by the author in conversation; capture method not stated" },
  { id: "pa-FUJTCI-3", kind: "philpapers", title: "PhilArchive — Transcendental Clues IV: Transcendental Dissolution (FUJTCI-3)", url: "https://philarchive.org/rec/FUJTCI-3", retrieved: "2026-12-05", scope: "Record page: title, abstract, keywords; full-text file reachable" },
  { id: "pa-FUJXES", kind: "philpapers", title: "PhilArchive — Xenoneural Engineering (FUJXES)", url: "https://philarchive.org/rec/FUJXES", retrieved: "2026-12-05", scope: "Record page: title, abstract, keywords; full-text file reachable" },
  { id: "pa-FUJVTB", kind: "philpapers", title: "PhilArchive — 10V: The Genesis of Reality, Knowledge, and Operation (FUJVTB)", url: "https://philarchive.org/rec/FUJVTB", retrieved: "2026-12-05", scope: "Record page: title, abstract, keywords; full-text file reachable" },
  { id: "dep-on14", kind: "deployment", title: "App Store — ON14 Body Engineering (id6837557158)", url: "https://apps.apple.com/jp/app/on14-body-engineering/id6837557158", retrieved: "2026-12-10", scope: "App Store lookup data: name, seller, release date, version, price, devices, description" },
  { id: "pp-profile", kind: "philpapers", title: "PhilPapers — author profile", url: "https://philpeople.org/profiles/naoto-fujie", retrieved: R, scope: "Linked from personal site; not read" },
];

export const sourceById = new Map(sources.map((s) => [s.id, s]));
