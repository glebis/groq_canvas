/**
 * Canvas.js - Handles the canvas functionality, including zooming, panning, and node management
 */

class Canvas {
    constructor() {
        this.canvasElement = document.getElementById('canvas');
        this.nodes = [];
        this.connections = [];
        this.selectedNodes = new Set();
        this.mode = 'select'; // select, record, split, merge
        this.isDragging = false;
        this.draggedNode = null;
        this.dragOffset = { x: 0, y: 0 };
        this.splitPoints = [];
        this.deletedNodes = []; // Track deleted nodes for undo
        
        // Initialize panzoom
        this.panzoom = panzoom(this.canvasElement, {
            maxZoom: 5,
            minZoom: 0.1,
            zoomSpeed: 0.1,
            bounds: true,
            boundsPadding: 0.1
        });
        
        // Disable panzoom when interacting with nodes
        this.canvasElement.addEventListener('mousedown', (e) => {
            if (e.target.closest('.node')) {
                this.panzoom.pause();
            }
        });
        
        document.addEventListener('mouseup', () => {
            this.panzoom.resume();
            this.isDragging = false;
            this.draggedNode = null;
        });
        
        // Handle node selection
        this.canvasElement.addEventListener('click', (e) => {
            const node = e.target.closest('.node');
            
            if (this.mode === 'select') {
                if (node) {
                    const nodeId = node.dataset.id;
                    
                    // Handle multi-select with shift key
                    if (e.shiftKey) {
                        if (this.selectedNodes.has(nodeId)) {
                            this.selectedNodes.delete(nodeId);
                            node.classList.remove('selected');
                        } else {
                            this.selectedNodes.add(nodeId);
                            node.classList.add('selected');
                        }
                    } else {
                        // Clear previous selection
                        this.clearSelection();
                        
                        this.selectedNodes.add(nodeId);
                        node.classList.add('selected');
                    }
                } else {
                    // Clicked on empty canvas
                    this.clearSelection();
                }
            } else if (this.mode === 'record') {
                // Handle recording at the clicked position
                if (node) {
                    // Append to existing node
                    const nodeId = node.dataset.id;
                    audioRecorder.startRecording(nodeId);
                } else {
                    // Create new recording at click position
                    const transform = this.panzoom.getTransform();
                    const x = (e.clientX - transform.x) / transform.scale;
                    const y = (e.clientY - transform.y) / transform.scale;
                    
                    audioRecorder.startRecording(null, x, y);
                }
            } else if (this.mode === 'split' && node) {
                // Handle split mode
                const transcription = node.querySelector('.transcription');
                
                if (transcription) {
                    const selection = window.getSelection();
                    const range = selection.getRangeAt(0);
                    
                    if (range.startContainer.parentNode === transcription) {
                        const offset = range.startOffset;
                        this.splitPoints.push(offset);
                        
                        // Highlight the split point
                        const marker = document.createElement('span');
                        marker.className = 'split-marker';
                        marker.style.backgroundColor = 'yellow';
                        marker.textContent = '✂️';
                        
                        range.insertNode(marker);
                    }
                }
            }
        });
        
        // Handle node dragging
        this.canvasElement.addEventListener('mousedown', (e) => {
            const node = e.target.closest('.node');
            
            if (node && this.mode === 'select') {
                this.isDragging = true;
                this.draggedNode = node;
                
                const rect = node.getBoundingClientRect();
                const transform = this.panzoom.getTransform();
                
                this.dragOffset = {
                    x: e.clientX - rect.left,
                    y: e.clientY - rect.top
                };
                
                // Bring the dragged node to front
                node.style.zIndex = '10';
            }
        });
        
        document.addEventListener('mousemove', (e) => {
            if (this.isDragging && this.draggedNode) {
                const transform = this.panzoom.getTransform();
                const x = (e.clientX - this.dragOffset.x - transform.x) / transform.scale;
                const y = (e.clientY - this.dragOffset.y - transform.y) / transform.scale;
                
                this.draggedNode.style.left = `${x}px`;
                this.draggedNode.style.top = `${y}px`;
                
                // Update connections
                this.updateConnections();
            }
        });
        
        document.addEventListener('mouseup', () => {
            if (this.isDragging && this.draggedNode) {
                // Reset z-index
                this.draggedNode.style.zIndex = '';
                
                // Save the new position to the server
                const nodeId = this.draggedNode.dataset.id;
                const x = parseFloat(this.draggedNode.style.left);
                const y = parseFloat(this.draggedNode.style.top);
                
                this.updateNodePosition(nodeId, x, y);
            }
        });
        
        // Initialize by loading nodes and connections
        this.loadNodes();
    }
    
    setMode(mode) {
        this.mode = mode;
        
        // Reset split points when exiting split mode
        if (mode !== 'split') {
            this.splitPoints = [];
            
            // Remove split markers
            document.querySelectorAll('.split-marker').forEach(marker => {
                marker.remove();
            });
        }
        
        // Update cursor based on mode
        switch (mode) {
            case 'record':
                this.canvasElement.style.cursor = 'crosshair';
                break;
            case 'split':
                this.canvasElement.style.cursor = 'text';
                break;
            case 'merge':
                this.canvasElement.style.cursor = 'cell';
                break;
            default:
                this.canvasElement.style.cursor = 'default';
        }
    }
    
    clearSelection() {
        document.querySelectorAll('.node.selected').forEach(node => {
            node.classList.remove('selected');
        });
        this.selectedNodes.clear();
    }
    
    async loadNodes() {
        try {
            const response = await fetch('/api/nodes');
            const nodes = await response.json();
            
            this.nodes = nodes;
            this.renderNodes();
            
            // Load connections
            await this.loadConnections();
        } catch (error) {
            console.error('Error loading nodes:', error);
        }
    }
    
    async loadConnections() {
        try {
            const response = await fetch('/api/connections');
            const connections = await response.json();
            
            this.connections = connections;
            this.renderConnections();
        } catch (error) {
            console.error('Error loading connections:', error);
        }
    }
    
    renderNodes() {
        // Clear existing nodes
        this.canvasElement.innerHTML = '';
        
        // Render each node
        this.nodes.forEach(node => {
            const nodeElement = document.createElement('div');
            nodeElement.className = 'node';
            nodeElement.dataset.id = node.id;
            nodeElement.style.left = `${node.position.x}px`;
            nodeElement.style.top = `${node.position.y}px`;
            nodeElement.style.width = `${node.size.width}px`;
            nodeElement.style.height = `${node.size.height}px`;
            
            // Format timestamp
            const timestamp = new Date(node.timestamp).toLocaleString();
            
            nodeElement.innerHTML = `
                <div class="node-header">
                    <div class="node-timestamp">${timestamp}</div>
                    <div class="node-controls">
                        <button class="node-control-btn play-btn" title="Play">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polygon points="5 3 19 12 5 21 5 3"></polygon>
                            </svg>
                        </button>
                    </div>
                </div>
                <div class="waveform" data-audio="${node.audio_path || ''}"></div>
                <div class="transcription" contenteditable="true">${node.transcription || ''}</div>
            `;
            
            // Add event listeners
            const playBtn = nodeElement.querySelector('.play-btn');
            const transcription = nodeElement.querySelector('.transcription');
            
            if (playBtn && node.audio_path) {
                playBtn.addEventListener('click', () => {
                    audioPlayer.play(`/api/audio/${node.audio_path}`);
                });
            }
            
            if (transcription) {
                // Add classes for short text to make it proportionally larger
                const text = transcription.textContent || '';
                if (text.length < 30) {
                    transcription.classList.add('very-short-text');
                } else if (text.length < 100) {
                    transcription.classList.add('short-text');
                }
                
                transcription.addEventListener('blur', () => {
                    this.updateNodeTranscription(node.id, transcription.textContent);
                });
            }
            
            this.canvasElement.appendChild(nodeElement);
            
            // Generate waveform if audio path exists
            if (node.audio_path) {
                this.generateWaveform(node.audio_path, nodeElement.querySelector('.waveform'));
            }
        });
    }
    
    renderConnections() {
        // Remove existing connections
        document.querySelectorAll('.connection').forEach(conn => conn.remove());
        
        // Create SVG container for connections
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.classList.add('connection');
        svg.style.position = 'absolute';
        svg.style.top = '0';
        svg.style.left = '0';
        svg.style.width = '100%';
        svg.style.height = '100%';
        svg.style.pointerEvents = 'none';
        svg.style.zIndex = '-1';
        
        this.canvasElement.appendChild(svg);
        
        // Render each connection
        this.connections.forEach(connection => {
            const sourceNode = document.querySelector(`.node[data-id="${connection.source}"]`);
            const targetNode = document.querySelector(`.node[data-id="${connection.target}"]`);
            
            if (sourceNode && targetNode) {
                const sourceRect = sourceNode.getBoundingClientRect();
                const targetRect = targetNode.getBoundingClientRect();
                
                const transform = this.panzoom.getTransform();
                
                // Calculate center points
                const sourceX = parseFloat(sourceNode.style.left) + sourceRect.width / 2;
                const sourceY = parseFloat(sourceNode.style.top) + sourceRect.height / 2;
                const targetX = parseFloat(targetNode.style.left) + targetRect.width / 2;
                const targetY = parseFloat(targetNode.style.top) + targetRect.height / 2;
                
                // Create path
                const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                
                // Calculate control points for curve
                const dx = targetX - sourceX;
                const dy = targetY - sourceY;
                const controlX1 = sourceX + dx * 0.25;
                const controlY1 = sourceY + dy * 0.1;
                const controlX2 = sourceX + dx * 0.75;
                const controlY2 = sourceY + dy * 0.9;
                
                // Set path attributes
                path.setAttribute('d', `M ${sourceX} ${sourceY} C ${controlX1} ${controlY1}, ${controlX2} ${controlY2}, ${targetX} ${targetY}`);
                path.setAttribute('stroke', '#999');
                path.setAttribute('stroke-width', '2');
                path.setAttribute('fill', 'none');
                path.setAttribute('stroke-dasharray', '4 4');
                
                svg.appendChild(path);
            }
        });
    }
    
    updateConnections() {
        // Re-render all connections
        this.renderConnections();
    }
    
    async updateNodePosition(nodeId, x, y) {
        try {
            const response = await fetch(`/api/nodes/${nodeId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    position: { x, y }
                })
            });
            
            if (!response.ok) {
                throw new Error('Failed to update node position');
            }
        } catch (error) {
            console.error('Error updating node position:', error);
        }
    }
    
    async updateNodeTranscription(nodeId, text) {
        try {
            const response = await fetch(`/api/nodes/${nodeId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    transcription: text
                })
            });
            
            if (!response.ok) {
                throw new Error('Failed to update transcription');
            }
        } catch (error) {
            console.error('Error updating transcription:', error);
        }
    }
    
    async deleteSelectedNodes() {
        if (this.selectedNodes.size === 0) return;
        
        const nodeIds = Array.from(this.selectedNodes);
        
        for (const nodeId of nodeIds) {
            try {
                const response = await fetch(`/api/nodes/${nodeId}`, {
                    method: 'DELETE'
                });
                
                if (!response.ok) {
                    throw new Error(`Failed to delete node ${nodeId}`);
                }
                
                // Add deleted node to the deletedNodes array
                const deletedNode = this.nodes.find(node => node.id === nodeId);
                this.deletedNodes.push(deletedNode);
            } catch (error) {
                console.error('Error deleting node:', error);
            }
        }
        
        // Reload nodes and connections
        this.loadNodes();
    }
    
    async undoDelete() {
        if (this.deletedNodes.length === 0) return;
        
        const deletedNode = this.deletedNodes.pop();
        
        try {
            const response = await fetch(`/api/nodes/${deletedNode.id}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(deletedNode)
            });
            
            if (!response.ok) {
                throw new Error(`Failed to restore node ${deletedNode.id}`);
            }
            
            // Reload nodes and connections
            this.loadNodes();
        } catch (error) {
            console.error('Error restoring node:', error);
        }
    }
    
    async mergeSelectedNodes() {
        if (this.selectedNodes.size < 2) {
            alert('Please select at least two nodes to merge');
            return;
        }
        
        const nodeIds = Array.from(this.selectedNodes);
        
        try {
            const response = await fetch('/api/merge', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    node_ids: nodeIds
                })
            });
            
            if (!response.ok) {
                throw new Error('Failed to merge nodes');
            }
            
            // Reload nodes and connections
            this.loadNodes();
        } catch (error) {
            console.error('Error merging nodes:', error);
        }
    }
    
    async splitNode() {
        if (this.selectedNodes.size !== 1 || this.splitPoints.length === 0) {
            alert('Please select one node and mark split points');
            return;
        }
        
        const nodeId = Array.from(this.selectedNodes)[0];
        
        try {
            const response = await fetch('/api/split', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    node_id: nodeId,
                    split_points: this.splitPoints
                })
            });
            
            if (!response.ok) {
                throw new Error('Failed to split node');
            }
            
            // Reset split points
            this.splitPoints = [];
            
            // Reload nodes and connections
            this.loadNodes();
        } catch (error) {
            console.error('Error splitting node:', error);
        }
    }
    
    async arrangeChronologically() {
        // Sort nodes by timestamp
        const sortedNodes = [...this.nodes].sort((a, b) => {
            return new Date(a.timestamp) - new Date(b.timestamp);
        });
        
        // Arrange nodes from left to right
        const startX = 100;
        const startY = 100;
        const spacing = 350;
        
        for (let i = 0; i < sortedNodes.length; i++) {
            const node = sortedNodes[i];
            const x = startX + i * spacing;
            const y = startY;
            
            // Update node position
            await this.updateNodePosition(node.id, x, y);
        }
        
        // Reload nodes to reflect changes
        this.loadNodes();
    }
    
    async exportMarkdown() {
        try {
            const response = await fetch('/api/export');
            const data = await response.json();
            
            // Create a download link
            const blob = new Blob([data.markdown], { type: 'text/markdown' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `canvas_export_${new Date().toISOString().slice(0, 10)}.md`;
            a.click();
            
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Error exporting markdown:', error);
        }
    }
    
    async searchNodes(query) {
        if (!query) {
            // Reset highlighting
            document.querySelectorAll('.highlight').forEach(el => {
                el.classList.remove('highlight');
            });
            return;
        }
        
        // Highlight nodes containing the search query
        document.querySelectorAll('.node').forEach(node => {
            const transcription = node.querySelector('.transcription');
            
            if (transcription) {
                const text = transcription.textContent.toLowerCase();
                const searchText = query.toLowerCase();
                
                if (text.includes(searchText)) {
                    node.classList.add('highlight');
                    
                    // Scroll to the first match
                    if (document.querySelectorAll('.highlight').length === 1) {
                        node.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                } else {
                    node.classList.remove('highlight');
                }
            }
        });
    }
    
    generateWaveform(audioPath, container) {
        // Placeholder for waveform visualization
        // In a real implementation, you would load the audio file and generate a waveform
        const canvas = document.createElement('canvas');
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
        
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#0071e3';
        
        // Generate a random waveform for demonstration
        const barCount = 50;
        const barWidth = canvas.width / barCount;
        
        for (let i = 0; i < barCount; i++) {
            const barHeight = Math.random() * canvas.height * 0.8;
            ctx.fillRect(
                i * barWidth,
                (canvas.height - barHeight) / 2,
                barWidth - 1,
                barHeight
            );
        }
        
        container.innerHTML = '';
        container.appendChild(canvas);
    }
    
    zoomIn() {
        this.panzoom.zoomIn();
    }
    
    zoomOut() {
        this.panzoom.zoomOut();
    }
    
    resetView() {
        this.panzoom.reset();
    }
}

// Initialize canvas
const canvas = new Canvas();
