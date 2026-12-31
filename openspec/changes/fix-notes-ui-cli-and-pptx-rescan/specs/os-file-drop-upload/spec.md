# Spec Delta

## Purpose

Garante que arrastar arquivos do explorador de arquivos do sistema operacional para os painéis de mídia e apresentações execute o upload corretamente tanto no navegador quanto no app desktop Tauri, sem conflitar com o drag-and-drop interno.

## ADDED Requirements

### Requirement: OS file explorer drag-and-drop triggers upload on media and files grids
Dropping supported files from the operating system file explorer onto the media grid or PPTX/PDF files panel MUST trigger file upload into the active library tab/folder in both web browser and Tauri desktop builds.

#### Scenario: User drops image or video from OS explorer onto media grid
- **WHEN** the user drags a supported file from the OS file explorer and drops it onto `MediaGridPanel`
- **THEN** the panel accepts the drop and uploads the file into the current media folder

#### Scenario: Internal Cordis drag is not intercepted as OS upload
- **WHEN** the user drags a card or row internally inside Cordis across the media or PPTX panel
- **THEN** the drop handler ignores it as an OS file upload and preserves internal drag-and-drop behavior
