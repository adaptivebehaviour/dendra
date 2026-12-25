# Changelog

All notable changes to dendra are recorded here, following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.0.2] - 2026-12-25

### Changed

- Updated to manifesto 4.0.1 (from 2.11.0): the vendored framework packages in `frontend/vendor/` and `backend/vendor/`, the frontend lockfile, the `create-component` skill and `CLAUDE.md`. The `game` collection takes the place of `scenes-records`.
- The toolbar, dialogs, step menu, list of a step's files and the steps have the look of manifesto's `ui` collection. Labels, layout and behaviour are the same.

### Added

- End-to-end tests for creating, showing and opening steps, in `frontend/tests/steps.e2e.ts`.
- The `create-game` skill that ships with manifesto, in `.claude/skills/create-game/`.

## [0.0.1] - 2026-12-08

### Changed

- Updated to manifesto 2.11.0 (from 2.7.0): the vendored framework packages in `frontend/vendor/` and `backend/vendor/`, the frontend lockfile and `CLAUDE.md`.

### Added

- The `create-component` skill that ships with manifesto, in `.claude/skills/create-component/`.
