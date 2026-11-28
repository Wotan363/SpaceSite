# Catalogue data and AI assistance

## AI assistance disclosure

Some book metadata and cover links in the catalogue were researched, matched, or entered with assistance from AI tools. The assisted work included ISBN lookups based on titles and authors, checks against publisher and library catalogue records, and retrieval of cover images using ISBNs. The original catalogue also contains data entered before this work.

AI-assisted matches can be wrong or refer to a different edition, translation, format, or volume. Source quality varies, and some records are incomplete. Treat the catalogue as a personal project dataset, not an authoritative bibliographic source. Check the physical or ebook edition, publisher, or a trusted library catalogue before relying on an ISBN or cover.

Generic placeholder images returned by an ISBN image endpoint were rejected and their database references removed. A cover path is retained only when an image file was stored locally and linked to a catalogue record. This does not guarantee that every retained image is the correct edition; review is still recommended.

## Current completeness snapshot

Snapshot date: 2026-11-28. These counts describe `backend/db/library.db` at the time of the last data review and can become outdated as the catalogue changes.

| Measure | Count |
| --- | ---: |
| Catalogue records | 365 |
| Records without ISBN | 30 |
| Records without cover image | 88 |
| Records with ISBN but without cover image | 58 |

The ISBN for *Lederstrumpf* and *Das Dschungelbuch* was intentionally left empty at the user's request because those works predate ISBNs. The remaining blank ISBNs include private, local, school, periodical, course, and other nonstandard publications, as well as unresolved book records. A publication may have an ISSN, product number, or no standard identifier instead of an ISBN.

## Review files

- [Current missing ISBN or cover list](data-enrichment/missing-metadata.csv) — one row per catalogue record missing either field.
- [Remaining-data review](data-enrichment/remaining-review.json) — counts and full lists of records missing each field.
- [Cover enrichment audit](data-enrichment/cover-audit.json) — sources, rejected placeholder count, and final cover counts.

## Local assets and backups

Cover images are stored under `backend/src/public/covers/`; database values use paths such as `/covers/isbn/...`. Local SQLite snapshots and temporary lookup results are not application assets and should stay outside the repository. The current catalogue database is tracked separately at `backend/db/library.db`.
