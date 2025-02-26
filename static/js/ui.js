/**
 * UI.js - Handles user interface interactions
 */

class UI {
    constructor() {
        // Tool buttons
        this.recordBtn = document.getElementById('recordBtn');
        this.selectBtn = document.getElementById('selectBtn');
        this.splitBtn = document.getElementById('splitBtn');
        this.mergeBtn = document.getElementById('mergeBtn');
        this.deleteBtn = document.getElementById('deleteBtn');
        this.zoomInBtn = document.getElementById('zoomInBtn');
        this.zoomOutBtn = document.getElementById('zoomOutBtn');
        this.resetViewBtn = document.getElementById('resetViewBtn');
        this.exportBtn = document.getElementById('exportBtn');
        this.chronoBtn = document.getElementById('chronoBtn');
        this.searchBtn = document.getElementById('searchBtn');
        this.searchInput = document.getElementById('searchInput');
        
        // Set up event listeners
        this.setupEventListeners();
        
        // Set up keyboard shortcuts
        this.setupKeyboardShortcuts();
    }
    
    setupEventListeners() {
        // Mode selection
        this.recordBtn.addEventListener('click', () => this.setActiveMode('record'));
        this.selectBtn.addEventListener('click', () => this.setActiveMode('select'));
        this.splitBtn.addEventListener('click', () => this.setActiveMode('split'));
        this.mergeBtn.addEventListener('click', () => this.setActiveMode('merge'));
        
        // Actions
        this.deleteBtn.addEventListener('click', () => canvas.deleteSelectedNodes());
        this.zoomInBtn.addEventListener('click', () => canvas.zoomIn());
        this.zoomOutBtn.addEventListener('click', () => canvas.zoomOut());
        this.resetViewBtn.addEventListener('click', () => canvas.resetView());
        this.exportBtn.addEventListener('click', () => canvas.exportMarkdown());
        this.chronoBtn.addEventListener('click', () => canvas.arrangeChronologically());
        
        // Search
        this.searchBtn.addEventListener('click', () => {
            canvas.searchNodes(this.searchInput.value);
        });
        
        this.searchInput.addEventListener('keyup', (e) => {
            if (e.key === 'Enter') {
                canvas.searchNodes(this.searchInput.value);
            }
        });
        
        // Handle merge action when in merge mode
        document.addEventListener('click', (e) => {
            if (canvas.mode === 'merge' && canvas.selectedNodes.size >= 2) {
                canvas.mergeSelectedNodes();
                this.setActiveMode('select');
            }
        });
        
        // Handle split action when in split mode
        document.addEventListener('click', (e) => {
            if (canvas.mode === 'split' && canvas.splitPoints.length > 0) {
                const splitBtn = e.target.closest('.split-btn');
                
                if (splitBtn) {
                    canvas.splitNode();
                    this.setActiveMode('select');
                }
            }
        });
    }
    
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl+S for export
            if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                canvas.exportMarkdown();
            }
            
            // Escape to cancel current mode
            if (e.key === 'Escape') {
                this.setActiveMode('select');
            }
            
            // Delete key to delete selected nodes
            if (e.key === 'Delete' && canvas.selectedNodes.size > 0) {
                canvas.deleteSelectedNodes();
            }
            
            // Ctrl+A to select all nodes
            if (e.ctrlKey && e.key === 'a') {
                e.preventDefault();
                document.querySelectorAll('.node').forEach(node => {
                    node.classList.add('selected');
                    canvas.selectedNodes.add(node.dataset.id);
                });
            }
            
            // Ctrl+D to deselect all nodes
            if (e.ctrlKey && e.key === 'd') {
                e.preventDefault();
                canvas.clearSelection();
            }
            
            // Ctrl+Z for undo (placeholder)
            if (e.ctrlKey && e.key === 'z') {
                e.preventDefault();
                // Implement undo functionality
            }
            
            // Ctrl+Y for redo (placeholder)
            if (e.ctrlKey && e.key === 'y') {
                e.preventDefault();
                // Implement redo functionality
            }
            
            // Ctrl+F for search
            if (e.ctrlKey && e.key === 'f') {
                e.preventDefault();
                this.searchInput.focus();
            }
        });
    }
    
    setActiveMode(mode) {
        // Remove active class from all mode buttons
        this.recordBtn.classList.remove('active');
        this.selectBtn.classList.remove('active');
        this.splitBtn.classList.remove('active');
        this.mergeBtn.classList.remove('active');
        
        // Add active class to the selected mode button
        switch (mode) {
            case 'record':
                this.recordBtn.classList.add('active');
                break;
            case 'split':
                this.splitBtn.classList.add('active');
                break;
            case 'merge':
                this.mergeBtn.classList.add('active');
                break;
            default:
                this.selectBtn.classList.add('active');
                mode = 'select';
        }
        
        // Update canvas mode
        canvas.setMode(mode);
        
        // Add split button if in split mode
        if (mode === 'split') {
            const splitBtnContainer = document.createElement('div');
            splitBtnContainer.className = 'split-btn-container';
            splitBtnContainer.style.position = 'fixed';
            splitBtnContainer.style.bottom = '20px';
            splitBtnContainer.style.right = '20px';
            splitBtnContainer.style.zIndex = '100';
            
            const splitActionBtn = document.createElement('button');
            splitActionBtn.className = 'tool-btn split-btn';
            splitActionBtn.textContent = 'Apply Split';
            
            splitBtnContainer.appendChild(splitActionBtn);
            document.body.appendChild(splitBtnContainer);
            
            splitActionBtn.addEventListener('click', () => {
                canvas.splitNode();
                this.setActiveMode('select');
                splitBtnContainer.remove();
            });
        } else {
            // Remove split button if not in split mode
            const splitBtnContainer = document.querySelector('.split-btn-container');
            if (splitBtnContainer) {
                splitBtnContainer.remove();
            }
        }
    }
}

// Initialize UI
const ui = new UI();
