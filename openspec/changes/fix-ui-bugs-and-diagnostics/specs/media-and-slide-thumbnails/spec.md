# Spec Delta

## Purpose

Keeps unified folder/media card rows visually aligned and ensures `.webm` and other video backgrounds render real poster thumbnails in `LiveSlideStrip` and preview cards rather than blank film icons.

## ADDED Requirements

### Requirement: Folder and media cards align vertically in unified grid rows
In unified grid rows containing both folders and media items, `MediaThumbCard` and `FolderCard` SHALL share aligned total height and consistent footer label spacing without an 8px step mismatch.

#### Scenario: Folder and image card appear side by side in the same grid row
- **WHEN** a folder card and a media thumbnail card render adjacent in the same unified grid row
- **THEN** their top and bottom visual edges align cleanly and stem/extension footer spacing matches the design standard

### Requirement: Video and WebM backgrounds render thumbnails in LiveSlideStrip
`LiveSlideStrip` cards with `background.type === 'video'` (including `.webm` backgrounds) SHALL resolve and display the daemon/cached poster thumbnail (with client-side video frame extraction fallback when the daemon returns HTTP 204 or fails) rather than unconditionally rendering a blank `<Film>` icon.

#### Scenario: Active WebM background appears in LiveSlideStrip thumbnails
- **WHEN** a song or item with a `.webm` background is live in the operator console
- **THEN** `LiveSlideStrip` displays the `.webm` poster thumbnail behind the slide text instead of a blank film icon

#### Scenario: Missing daemon thumbnail triggers client fallback without blanking
- **WHEN** `GET /api/media/thumb/:id` returns HTTP 204 or fails for a `.webm` video (e.g. missing `ffmpeg` or short clip)
- **THEN** the UI attempts client-side frame extraction and falls back to the `<Film>` icon only if extraction also fails
