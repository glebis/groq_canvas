# Groq Canvas Setup Guide

This guide will help you set up and run the Groq Canvas application for audio recording and transcription.

## Prerequisites

- Python 3.8 or higher
- A Groq API key (sign up at [console.groq.com](https://console.groq.com))
- Modern web browser (Chrome, Firefox, Safari, or Edge)

## Installation

1. Clone this repository:
   ```
   git clone <repository-url>
   cd groq_canvas
   ```

2. Create a virtual environment and activate it:
   ```
   python -m venv venv
   source venv/bin/activate  # On Windows, use: venv\Scripts\activate
   ```

3. Install dependencies:
   ```
   pip install -r requirements.txt
   ```

4. Create a `.env` file with your Groq API key:
   ```
   cp .env.example .env
   ```
   
   Edit the `.env` file and add your Groq API key:
   ```
   GROQ_API_KEY=your_groq_api_key_here
   AUDIO_STORAGE_PATH=./audio_files
   ```

## Running the Application

1. Start the Flask server:
   ```
   python app.py
   ```

2. Open your web browser and navigate to:
   ```
   http://localhost:5000
   ```

## Usage

### Recording Audio
1. Click the "Record" button in the toolbar.
2. Click anywhere on the canvas to start recording.
3. Speak into your microphone.
4. Click "Stop" or press ESC to stop recording.
5. The audio will be transcribed automatically using Groq's Whisper API.

### Canvas Interaction
- **Select Mode**: Click on nodes to select them. Hold Shift to select multiple nodes.
- **Record Mode**: Click on the canvas to create a new recording, or on an existing node to append to it.
- **Split Mode**: Select a node, then click within the text to mark split points. Click "Apply Split" to split the node.
- **Merge Mode**: Select multiple nodes, then click "Merge" to combine them.
- **Delete**: Select nodes and press Delete or click the Delete button.

### Keyboard Shortcuts
- **Ctrl+S**: Export all transcriptions as Markdown
- **Escape**: Cancel current mode or stop recording
- **Delete**: Delete selected nodes
- **Ctrl+A**: Select all nodes
- **Ctrl+D**: Deselect all nodes
- **Ctrl+F**: Focus search input

## Troubleshooting

- If you encounter issues with audio recording, ensure your browser has permission to access your microphone.
- If transcription fails, check your Groq API key and internet connection.
- For other issues, check the browser console for error messages.

## License

This project is licensed under the MIT License - see the LICENSE file for details.
