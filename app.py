from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import os
from dotenv import load_dotenv
import uuid
import json
from datetime import datetime
import requests
from werkzeug.utils import secure_filename

# Load environment variables
load_dotenv()

app = Flask(__name__, static_folder='static')
CORS(app)

# Configuration
GROQ_API_KEY = os.getenv('GROQ_API_KEY')
AUDIO_STORAGE_PATH = os.getenv('AUDIO_STORAGE_PATH', './audio_files')

# Create audio storage directory if it doesn't exist
os.makedirs(AUDIO_STORAGE_PATH, exist_ok=True)

# Data storage (in-memory for now, could be replaced with a database)
canvas_data = {
    'nodes': [],
    'connections': []
}

@app.route('/')
def index():
    return send_from_directory('static', 'index.html')

@app.route('/api/record', methods=['POST'])
def save_recording():
    """Save an audio recording and get its transcription"""
    if 'audio' not in request.files:
        return jsonify({'error': 'No audio file provided'}), 400
    
    audio_file = request.files['audio']
    position_x = request.form.get('x', 0)
    position_y = request.form.get('y', 0)
    parent_id = request.form.get('parent_id', None)
    
    # Generate a unique filename
    filename = f"{uuid.uuid4()}.webm"
    filepath = os.path.join(AUDIO_STORAGE_PATH, filename)
    
    # Save the audio file
    audio_file.save(filepath)
    
    # Transcribe the audio using Groq API
    transcription = transcribe_audio(filepath)
    
    # Create a new node
    node_id = str(uuid.uuid4())
    timestamp = datetime.now().isoformat()
    
    node = {
        'id': node_id,
        'audio_path': filename,
        'transcription': transcription,
        'position': {'x': float(position_x), 'y': float(position_y)},
        'timestamp': timestamp,
        'size': {'width': 300, 'height': 200}  # Default size
    }
    
    # Add to canvas data
    canvas_data['nodes'].append(node)
    
    # If this is connected to a parent node, create a connection
    if parent_id:
        connection = {
            'id': str(uuid.uuid4()),
            'source': parent_id,
            'target': node_id
        }
        canvas_data['connections'].append(connection)
    
    return jsonify(node), 201

@app.route('/api/nodes', methods=['GET'])
def get_nodes():
    """Get all nodes on the canvas"""
    return jsonify(canvas_data['nodes'])

@app.route('/api/nodes/<node_id>', methods=['GET'])
def get_node(node_id):
    """Get a specific node by ID"""
    node = next((n for n in canvas_data['nodes'] if n['id'] == node_id), None)
    if not node:
        return jsonify({'error': 'Node not found'}), 404
    return jsonify(node)

@app.route('/api/nodes/<node_id>', methods=['PUT'])
def update_node(node_id):
    """Update a node (position, size, transcription)"""
    data = request.json
    node = next((n for n in canvas_data['nodes'] if n['id'] == node_id), None)
    
    if not node:
        return jsonify({'error': 'Node not found'}), 404
    
    # Update node properties
    if 'position' in data:
        node['position'] = data['position']
    if 'size' in data:
        node['size'] = data['size']
    if 'transcription' in data:
        node['transcription'] = data['transcription']
    
    return jsonify(node)

@app.route('/api/nodes/<node_id>', methods=['DELETE'])
def delete_node(node_id):
    """Delete a node and its associated audio file"""
    node = next((n for n in canvas_data['nodes'] if n['id'] == node_id), None)
    
    if not node:
        return jsonify({'error': 'Node not found'}), 404
    
    # Delete the audio file
    try:
        os.remove(os.path.join(AUDIO_STORAGE_PATH, node['audio_path']))
    except OSError:
        pass  # File might not exist
    
    # Remove the node from canvas data
    canvas_data['nodes'] = [n for n in canvas_data['nodes'] if n['id'] != node_id]
    
    # Remove any connections involving this node
    canvas_data['connections'] = [
        c for c in canvas_data['connections'] 
        if c['source'] != node_id and c['target'] != node_id
    ]
    
    return jsonify({'success': True})

@app.route('/api/nodes/<node_id>', methods=['POST'])
def restore_node(node_id):
    """Restore a deleted node (for undo functionality)"""
    data = request.json
    
    # Check if the node exists
    existing_node = next((node for node in canvas_data['nodes'] if node['id'] == node_id), None)
    
    if existing_node:
        # Node already exists, update it
        return jsonify({"error": "Node already exists"}), 400
    
    # Add the node back to the canvas
    canvas_data['nodes'].append(data)
    
    # Restore connections if they were deleted
    for connection in data.get('connections', []):
        if connection not in canvas_data['connections']:
            canvas_data['connections'].append(connection)
    
    return jsonify(data), 201

@app.route('/api/connections', methods=['GET'])
def get_connections():
    """Get all connections between nodes"""
    return jsonify(canvas_data['connections'])

@app.route('/api/audio/<filename>', methods=['GET'])
def get_audio(filename):
    """Serve an audio file"""
    return send_from_directory(AUDIO_STORAGE_PATH, filename)

@app.route('/api/merge', methods=['POST'])
def merge_nodes():
    """Merge multiple nodes into one"""
    data = request.json
    node_ids = data.get('node_ids', [])
    
    if len(node_ids) < 2:
        return jsonify({'error': 'At least two nodes are required for merging'}), 400
    
    # Get the nodes to merge
    nodes_to_merge = [n for n in canvas_data['nodes'] if n['id'] in node_ids]
    
    if len(nodes_to_merge) != len(node_ids):
        return jsonify({'error': 'One or more nodes not found'}), 404
    
    # Sort nodes by timestamp
    nodes_to_merge.sort(key=lambda n: n['timestamp'])
    
    # Combine transcriptions
    combined_text = ' '.join([n['transcription'] for n in nodes_to_merge])
    
    # Use Groq API to summarize the combined text
    summary = summarize_text(combined_text)
    
    # Create a new merged node
    merged_node_id = str(uuid.uuid4())
    timestamp = datetime.now().isoformat()
    
    # Use the position of the first node
    position = nodes_to_merge[0]['position']
    
    merged_node = {
        'id': merged_node_id,
        'audio_path': None,  # Merged nodes don't have a single audio file
        'transcription': summary,
        'position': position,
        'timestamp': timestamp,
        'size': {'width': 400, 'height': 300},  # Larger size for merged nodes
        'merged': True,
        'merged_from': node_ids
    }
    
    # Add the merged node
    canvas_data['nodes'].append(merged_node)
    
    # Remove the original nodes
    canvas_data['nodes'] = [n for n in canvas_data['nodes'] if n['id'] not in node_ids]
    
    # Update connections
    for connection in canvas_data['connections']:
        if connection['source'] in node_ids:
            connection['source'] = merged_node_id
        if connection['target'] in node_ids:
            connection['target'] = merged_node_id
    
    # Remove duplicate connections
    unique_connections = {}
    for connection in canvas_data['connections']:
        key = f"{connection['source']}-{connection['target']}"
        unique_connections[key] = connection
    
    canvas_data['connections'] = list(unique_connections.values())
    
    return jsonify(merged_node), 201

@app.route('/api/export', methods=['GET'])
def export_markdown():
    """Export all transcriptions as Markdown"""
    markdown = "# Canvas Transcriptions\n\n"
    
    # Sort nodes by timestamp
    sorted_nodes = sorted(canvas_data['nodes'], key=lambda n: n['timestamp'])
    
    for node in sorted_nodes:
        timestamp = datetime.fromisoformat(node['timestamp']).strftime('%Y-%m-%d %H:%M:%S')
        markdown += f"## Note {timestamp}\n\n"
        markdown += f"{node['transcription']}\n\n"
    
    return jsonify({'markdown': markdown})

@app.route('/api/split', methods=['POST'])
def split_node():
    """Split a node's transcription into multiple nodes"""
    data = request.json
    node_id = data.get('node_id')
    split_points = data.get('split_points', [])
    
    if not node_id or not split_points:
        return jsonify({'error': 'Node ID and split points are required'}), 400
    
    # Get the node to split
    node = next((n for n in canvas_data['nodes'] if n['id'] == node_id), None)
    
    if not node:
        return jsonify({'error': 'Node not found'}), 404
    
    # Split the transcription
    transcription = node['transcription']
    parts = []
    last_idx = 0
    
    for idx in sorted(split_points):
        if 0 <= idx < len(transcription):
            parts.append(transcription[last_idx:idx].strip())
            last_idx = idx
    
    parts.append(transcription[last_idx:].strip())
    parts = [p for p in parts if p]  # Remove empty parts
    
    if len(parts) <= 1:
        return jsonify({'error': 'No valid split points provided'}), 400
    
    # Create new nodes for each part
    new_nodes = []
    original_position = node['position']
    spacing = 250  # Horizontal spacing between split nodes
    
    for i, part in enumerate(parts):
        new_node_id = str(uuid.uuid4())
        timestamp = datetime.now().isoformat()
        
        # Position the new nodes in a horizontal line
        position = {
            'x': original_position['x'] + (i - len(parts)/2) * spacing,
            'y': original_position['y'] + 100
        }
        
        new_node = {
            'id': new_node_id,
            'audio_path': node.get('audio_path'),  # Keep the same audio
            'transcription': part,
            'position': position,
            'timestamp': timestamp,
            'size': {'width': 300, 'height': 200},
            'split_from': node_id
        }
        
        canvas_data['nodes'].append(new_node)
        new_nodes.append(new_node)
        
        # Create connections between consecutive split nodes
        if i > 0:
            connection = {
                'id': str(uuid.uuid4()),
                'source': new_nodes[i-1]['id'],
                'target': new_node_id
            }
            canvas_data['connections'].append(connection)
    
    # Remove the original node
    canvas_data['nodes'] = [n for n in canvas_data['nodes'] if n['id'] != node_id]
    
    # Update connections
    for connection in canvas_data['connections']:
        if connection['source'] == node_id:
            connection['source'] = new_nodes[-1]['id']
        if connection['target'] == node_id:
            connection['target'] = new_nodes[0]['id']
    
    return jsonify({'nodes': new_nodes}), 201

def transcribe_audio(file_path):
    """Transcribe audio using Groq API"""
    url = "https://api.groq.com/openai/v1/audio/transcriptions"
    
    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}"
    }
    
    with open(file_path, 'rb') as f:
        files = {
            'file': (os.path.basename(file_path), f, 'audio/webm')
        }
        
        data = {
            'model': 'whisper-large-v3',
            'response_format': 'verbose_json'
        }
        
        response = requests.post(url, headers=headers, files=files, data=data)
    
    if response.status_code == 200:
        result = response.json()
        
        # Process the result to remove "thinking" sections marked with ****
        text = result.get('text', '')
        processed_text = remove_thinking_sections(text)
        
        return processed_text
    else:
        print(f"Error transcribing audio: {response.text}")
        return "Error transcribing audio"

def remove_thinking_sections(text):
    """Remove sections surrounded by **** from the text"""
    import re
    return re.sub(r'\*\*\*\*(.*?)\*\*\*\*', '', text)

def summarize_text(text):
    """Summarize text using Groq API"""
    url = "https://api.groq.com/openai/v1/chat/completions"
    
    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json"
    }
    
    data = {
        "model": "llama3-70b-8192",
        "messages": [
            {
                "role": "system",
                "content": "You are a helpful assistant that summarizes text while preserving the key information."
            },
            {
                "role": "user",
                "content": f"Please summarize the following text, preserving the key information and main points: {text}"
            }
        ],
        "temperature": 0.3,
        "max_completion_tokens": 1024
    }
    
    response = requests.post(url, headers=headers, json=data)
    
    if response.status_code == 200:
        result = response.json()
        return result['choices'][0]['message']['content']
    else:
        print(f"Error summarizing text: {response.text}")
        return text  # Return original text if summarization fails

if __name__ == '__main__':
    app.run(debug=True, port=5000)
