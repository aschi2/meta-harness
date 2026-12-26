# Base pack changelog

## 2026-12-26 — smaller maintenance surface

- Remove the transcript-mining role from the base pack; the other roles are unchanged. Disabled legacy entries are ignored by listing and remain preserved across update. Explicit invocation of a removed role reports an unknown maintenance role.
- Raise the base pack to 0.2.0.

## 2026-11-03 — portable maintenance roles and scheduler recipes

- Add opt-in knowledge-refresh and harness-check roles.
- Add eight scheduler recipes with dated official sources and explicit unverified details. Scheduling remains the user's choice; the core installs no jobs.
