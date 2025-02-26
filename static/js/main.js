/**
 * Main.js - Main entry point for the application
 */

document.addEventListener('DOMContentLoaded', () => {
    console.log('Groq Canvas initialized');
    
    // Add keyboard shortcut hint for export
    document.getElementById('exportBtn').setAttribute('title', 'Export (Ctrl+S)');
    
    // Handle window resize
    window.addEventListener('resize', () => {
        // Update connections when window is resized
        canvas.updateConnections();
    });
    
    // Add event listener for Ctrl+S to export
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 's') {
            e.preventDefault();
            canvas.exportMarkdown();
        }
    });
});
