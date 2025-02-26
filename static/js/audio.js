/**
 * Audio.js - Handles audio recording and playback
 */

class AudioRecorder {
    constructor() {
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.isRecording = false;
        this.recordingStartTime = null;
        this.recordingTimer = null;
        this.recordingOverlay = document.getElementById('recordingOverlay');
        this.recordingTimeDisplay = document.querySelector('.recording-time');
        this.recordingTimerProgress = document.querySelector('.recording-timer-progress');
        this.stopRecordingBtn = document.getElementById('stopRecordingBtn');
        this.parentNodeId = null;
        this.recordingPosition = { x: 0, y: 0 };
        
        // Maximum recording time in seconds (1 minute)
        this.maxRecordingTime = 60;
        
        // Set up event listeners
        this.stopRecordingBtn.addEventListener('click', () => {
            this.stopRecording();
        });
        
        // Handle keyboard shortcut (Escape to stop recording)
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isRecording) {
                this.stopRecording();
            }
        });
    }
    
    async startRecording(parentId = null, x = 0, y = 0) {
        try {
            // Request microphone access
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            
            this.mediaRecorder = new MediaRecorder(stream);
            this.audioChunks = [];
            this.parentNodeId = parentId;
            this.recordingPosition = { x, y };
            
            this.mediaRecorder.addEventListener('dataavailable', (event) => {
                this.audioChunks.push(event.data);
            });
            
            this.mediaRecorder.addEventListener('stop', () => {
                this.processRecording();
                
                // Stop all tracks to release the microphone
                stream.getTracks().forEach(track => track.stop());
            });
            
            // Start recording
            this.mediaRecorder.start();
            this.isRecording = true;
            this.recordingStartTime = Date.now();
            
            // Show recording overlay
            this.recordingOverlay.classList.remove('hidden');
            
            // Start timer
            this.startTimer();
            
            // Set automatic stop after max recording time
            setTimeout(() => {
                if (this.isRecording) {
                    this.stopRecording();
                }
            }, this.maxRecordingTime * 1000);
            
        } catch (error) {
            console.error('Error starting recording:', error);
            alert('Could not access microphone. Please check permissions.');
        }
    }
    
    stopRecording() {
        if (this.mediaRecorder && this.isRecording) {
            this.mediaRecorder.stop();
            this.isRecording = false;
            
            // Hide recording overlay
            this.recordingOverlay.classList.add('hidden');
            
            // Stop timer
            clearInterval(this.recordingTimer);
        }
    }
    
    async processRecording() {
        if (this.audioChunks.length === 0) return;
        
        // Create audio blob
        const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
        
        // Create form data for upload
        const formData = new FormData();
        formData.append('audio', audioBlob, 'recording.webm');
        formData.append('x', this.recordingPosition.x);
        formData.append('y', this.recordingPosition.y);
        
        if (this.parentNodeId) {
            formData.append('parent_id', this.parentNodeId);
        }
        
        try {
            // Upload to server
            const response = await fetch('/api/record', {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                throw new Error('Failed to upload recording');
            }
            
            // Refresh the canvas to show the new recording
            canvas.loadNodes();
            
        } catch (error) {
            console.error('Error processing recording:', error);
            alert('Failed to process recording. Please try again.');
        }
    }
    
    startTimer() {
        // Reset timer display
        this.updateTimerDisplay(0);
        
        // Update timer every 100ms
        this.recordingTimer = setInterval(() => {
            const elapsedTime = (Date.now() - this.recordingStartTime) / 1000;
            this.updateTimerDisplay(elapsedTime);
            
            // Update circular progress
            const progress = elapsedTime / this.maxRecordingTime;
            const circumference = 2 * Math.PI * 45; // Circle radius is 45
            const offset = circumference * (1 - progress);
            this.recordingTimerProgress.style.strokeDashoffset = offset;
            this.recordingTimerProgress.style.strokeDasharray = circumference;
            
            // Change color as time runs out
            if (progress > 0.8) {
                this.recordingTimerProgress.style.stroke = '#ff3b30'; // Red
            } else if (progress > 0.6) {
                this.recordingTimerProgress.style.stroke = '#ff9500'; // Orange
            } else {
                this.recordingTimerProgress.style.stroke = '#34c759'; // Green
            }
        }, 100);
    }
    
    updateTimerDisplay(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        this.recordingTimeDisplay.textContent = `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    }
}

class AudioPlayer {
    constructor() {
        this.audio = new Audio();
        this.isPlaying = false;
        
        this.audio.addEventListener('ended', () => {
            this.isPlaying = false;
        });
    }
    
    play(url) {
        if (this.isPlaying) {
            this.audio.pause();
        }
        
        this.audio.src = url;
        this.audio.play();
        this.isPlaying = true;
    }
    
    stop() {
        if (this.isPlaying) {
            this.audio.pause();
            this.audio.currentTime = 0;
            this.isPlaying = false;
        }
    }
}

// Initialize audio recorder and player
const audioRecorder = new AudioRecorder();
const audioPlayer = new AudioPlayer();
