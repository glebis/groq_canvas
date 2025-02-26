# Project: Interactive Zoomable Canvas for Audio Recording & Transcription

## Overview

This project is an **interactive, zoomable UI canvas** designed for capturing and organizing thoughts through **audio recordings and automatic transcription** using **Whisper (via Groq SDK)**. Users can freely create, move, and manipulate audio notes while benefiting from **real-time visual feedback** and **AI-powered organization tools**.

---

## Core Features

### 1. Canvas & Interaction

- A **zoomable and draggable infinite canvas** with controls for zooming in/out.
- Users can create new recordings anywhere on the canvas or append to existing ones.
- Each recording appears as a **node** containing:
  - A **waveform visualization**.
  - A **playback button** for listening.
  - The **editable transcribed text**.
- Nodes can be **freely moved and resized**.
- Automatic **stroke-based connections** are drawn between consecutive recordings.
- Users can **merge** recordings by dragging one over another.
- A **scissor tool** allows for **splitting transcribed text** into separate nodes.
- **Deletion** of recordings is supported.

### 2. Recording & Transcription

- **One-minute limit per recording**, but if the recording reaches the limit, a **new node** is automatically created, and recording continues seamlessly.
- **Circular countdown UI** provides real-time visual feedback during recording.
- Recordings are **stored locally but considered ephemeral**, with transcriptions being the primary focus.
- Users can **append new audio** to an existing node by clicking on it while in “Create Recording” mode.
- Users can **export transcripts as Markdown** at any time via **Ctrl + S**.
- Audio files are **saved separately** in a designated storage location.
- **Optional timestamps in transcriptions**, with the ability to include timestamps per sentence.

### 3. Automatic Organization Modes

- **Chronological Mode**: Aligns recordings **from left to right**, sorted by time.
- **Content-Based Clustering** (future implementation): Nodes will be **grouped based on transcription content**.

### 4. AI-Powered Features (Groq API)

- **Summarization & Merging**: Users can **merge multiple nodes** and generate summaries using **LLM-powered processing**.
- **Thinking Section Removal**: The system will **detect and remove "****" sections** from transcriptions before finalizing the text.
- **Merged recordings will lose timestamps**.

### 5. Export & Integration

- **Markdown Export**: Transcripts are instantly exportable via **Ctrl + S**.
- **Future Integrations**: Planned support for **Obsidian to directly create notes in Obsidian vault**
- **Search function**: Users will be able to search for text within transcriptions.

---

## Next Steps & Open Questions

- How should we handle **timestamps** in transcripts? **They will be optional and can be included per sentence.**
- How should **merged recordings** display timestamps? **They will lose timestamps.**
- Should there be a **search function** for finding text within transcriptions? **Yes.**

