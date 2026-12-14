# Project progress workbench

Open **Project progress** in the sidebar, create a project, and add one or more repositories with a remote URL, a local or SSH-accessible checkout path, and a tracked branch. Refreshing runs only Git fetches and read-only Git queries. It never checks out, merges, cleans, or runs repository code or tests.

The week starts at Monday 00:00 in the project's time zone. The Host finds the latest mainline commit before that point and compares it with the fetched head. The commit list contains everything newly landed on the branch in that interval; the review uses the net diff so a merge is not counted twice. Every changed text file is read in full (complete after-change or deleted-file source plus its complete diff). Oversized files are split across calls instead of being silently truncated. Local commits ahead of or behind the fetched branch, and uncommitted files, are shown separately and are not mixed into the landed report.

DeepSeek compares incoming claims with the actual diff and complete file source, and reports only conclusions: added/changed interfaces and the features they now support, fixed problems, current code/delivery risks, and a progress verdict (normal / slow / ahead). Findings aim to cite file and line evidence. The model cannot run tools or code. Without a plan, milestones, and deadlines, the verdict is explicitly a code-evidence judgment rather than a day-level schedule calculation; any high-severity risk downgrades normal/ahead to slow.

Source and evidence are sent to the configured DeepSeek endpoint. Before upload, common credential/secret paths are skipped and credential-shaped values (tokens, private keys, URL userinfo) are redacted; this is defense in depth, not a guarantee that every possible secret is recognized. The API key is held only in DSH credentials. Generated files, lockfiles, binaries, and content over budget are listed as omitted rather than silently reviewed.

Limits: only the selected branch is analyzed; there is no scheduled refresh, issue/MR integration, team RBAC, or schedule baseline; static analysis is not runtime verification.
