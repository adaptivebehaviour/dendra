# dendra

Scaffolded from manifesto's `electron-fastapi` application. The collections are composed in `frontend/src/renderer/registry.ts`; the project's own
collection is `frontend/collection/` (`dendra-collection`).

The framework is vendored from manifesto release 2.11.0 in `frontend/vendor/` and `backend/vendor/`: **change manifesto and take a new release, never
edit `vendor/`**; upgrade with `update-project`.

The project's metadata (kind, version, lifecycle stage, cloud locations and the manifesto release) is in `project.json`,
and the files the scaffold wrote are listed in `.claude/scaffold-manifest.json`; how to read and update them is in AB's
`PROJECT.md`.
