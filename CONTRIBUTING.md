# Add a useful repository

The catalog and README share one source of truth: [`data/repositories.json`](data/repositories.json). You do not need to edit HTML or JavaScript to add a repo.

1. Check for the repository’s `owner/repo` ID first. IDs are unique regardless of case.
2. Append an entry to the JSON array. Keep existing entries in place: array order powers **Recently added**.
3. Use a concise description based on the project’s README. Use cases and capabilities are more useful than promotional claims or changing star counts.
4. Choose one or more IDs from [`data/categories.json`](data/categories.json). Put the primary niche first; it determines the README section and card label. All niches are searchable and filterable in the catalog.
5. Reuse existing topic spellings when possible. Put the three most useful topics first; cards display those three, and search and the topic filter use them all.

```json
{
  "id": "owner/repository",
  "name": "Repository Name",
  "description": "What the project helps someone do.",
  "categories": ["developer-tools", "ai-agents"],
  "tags": ["Automation", "AI agents", "Python"]
}
```

Use Node.js 22 or later. No dependency installation is necessary.

```bash
npm run docs
npm run check
npm start
```

Open `http://localhost:4173` to check the entry in the web catalog. Verify that its link, description, search terms, niches, and topics are correct. `npm run check` validates the data, checks generated README content, and runs the filtering, URL state, and pagination tests.

To add a new niche, append a unique kebab-case `id`, human-readable `name`, and `description` to `data/categories.json`. The sidebar, mobile select, counts, and README update from those definitions. An optional icon can be registered in `src/icons.js`; new niches otherwise use a code icon.

Open a pull request with your data change and regenerated README. You can also [open a GitHub issue](https://github.com/Tayyab-Raza/allrepolinks/issues/new) with the repo URL, what it does, and a suggested niche.
