# Spec Delta

## Purpose

Helps operators browse, filter, preview, and assign worship backgrounds to songs quickly even when the media library contains dozens of images and animated `.webm` loops.

## ADDED Requirements

### Requirement: Searchable and filterable visual song background picker
The song editor SHALL provide a visual background picker with `16/9` thumbnails, search by name, and filtering by media type (`image` / `video`) and folder or origin, alongside the option to use the global default theme background.

#### Scenario: Operator filters and selects a song background
- **WHEN** the operator opens the background picker for a song and filters by video or searches by name
- **THEN** only matching `16/9` background cards display with their cached thumbnails (falling back to a film icon only when no thumbnail exists)

### Requirement: Live lyric overlay preview before applying background
The song editor SHALL preview the chosen background behind sample/active song lyric text before saving `defaultBackground` to the song.

#### Scenario: Previewing background shows lyric readability
- **WHEN** the operator selects or previews a background candidate in the song editor
- **THEN** the preview card renders the candidate background behind the song's lyric text so contrast and framing can be verified before saving
