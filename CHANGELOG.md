# Changelog
All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org).

## [Unreleased]
### Added
- Database schema and sample data: 6 users, 24 vehicles, 60 jobs.
- First version of the routes for vehicles, jobs and the summary. They cannot be reached yet.
- First draft of the client pages, set aside in the branch `draft-client` until the server works.
- Project rules, design guide, contribution guide and lock file.

### Known problems
- The server does not start when the folder of the database does not exist.
- Routes are mounted under `/api/api`, and the sign-in route is missing.
