# Start here (for Graeme)

1. **Unzip** this folder somewhere permanent, for example `C:\Users\<you>\Herbarium`, next to your other projects.
2. **Get your real data.** In the Herbarium in Claude, open **Garden details** and choose **Download a backup**. Save the file into this folder's `data` subfolder. It includes every photo, so it's around 25 MB.
3. **Open the folder in Antigravity** (File > Open Folder). Antigravity reads `AGENTS.md` by itself.
4. **Paste this as the first message:**

   > Read AGENTS.md and BRIEF.md in full, and look through reference/artifact-index.html. Then write an implementation plan for Milestone 1 only. Don't write any code until I approve the plan.

5. **After each milestone**, Gemini stops and reports. Push the work to GitHub (or zip the folder) and bring it back to Claude: "Review milestone 1 of the Herbarium" with the repo link. Approve the next milestone once the review is clean.
6. **Before Milestone 5**, decide whether the GitHub repository is public or private. The code can be public safely, because your API key and garden data never go into the repository.

The Claude version of the Herbarium keeps working the whole time, so you can carry on using it until the GitHub version has caught up.
