# Project progress workbench

A DSH Web panel for evidence-first weekly progress review across one or more Git repositories.

Create a project, add repositories with a remote URL, a local or SSH-accessible checkout path, and a tracked branch, then press **Refresh**. The Host fetches the tracked branch into a plugin-owned Git reference, never checks it out or changes the working tree. It compares the last pre-Monday first-parent commit with the fetched head, lists commits that newly landed, and sends the complete diff plus complete after-change file content for every changed text file to DeepSeek in as many segments as needed.

The panel reports only concise conclusions: interfaces and the features they now support, fixed problems, current risks, and a progress verdict (normal / slow / ahead). Findings carry file/line citations. Omitted files and any unreadable content stay visible. Analysis never executes repository code or tests, so a closed code path is not the same thing as runtime verification.

Every changed analyzable file is read in full; an oversized file is split across calls instead of being silently truncated. The progress verdict is a code-evidence judgment, not a schedule calculation. A high-severity risk downgrades a `normal`/`ahead` verdict to `slow`.

Before upload, the Host omits common credential/secret paths and redacts credential-shaped values (tokens, private keys, URL userinfo). The panel states that source evidence leaves the machine for the configured DeepSeek endpoint; redaction is a defense in depth, not a guarantee that every possible secret has been recognized.

DeepSeek settings are stored in this plugin's configuration. The API key is stored separately in DSH credentials. Repository data and reports live in the plugin's versioned storage domain.
