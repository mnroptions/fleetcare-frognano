# Contributing

## Branches
One branch per step, made from `main` and named like the step, for example `07-dashboard`. `main` changes only through pull requests.

## Commits
[Conventional Commits](https://www.conventionalcommits.org): `type: short description` in the present tense, for example `fix: create the database folder on start`.
Types: `feat`, `fix`, `test`, `docs`, `refactor`, `style`, `build`, `chore`. One topic per commit.

## Pull requests
Describe what changed, how it was tested and what is still missing. The build runner adds the results of the automatic checks as a comment. During the FrogNano experiment, a pull request is also merged when checks still fail; the comment says so.

## Changelog
Add one line for each visible change under "Unreleased" in `CHANGELOG.md` ([Keep a Changelog](https://keepachangelog.com)). Versions follow [Semantic Versioning](https://semver.org).

## Definition of done
Types, tests and build pass, SPEC.md is met, UI changes follow `docs/DESIGN.md` and work with the keyboard, in dark mode and at 360px width.
