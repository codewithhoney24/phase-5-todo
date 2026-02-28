// Sound notification utility with embedded base64 sounds
// Using short beep sounds encoded as base64

export const playNotificationSound = (type: 'info' | 'success' | 'urgent') => {
  try {
    // Create audio element
    const audio = new Audio();
    
    // Set volume
    audio.volume = 0.4;
    
    // Use different sounds based on notification type
    switch (type) {
      case 'success':
        // Pleasant high-pitched chime for success
        audio.src = 'data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU';
        // Generate a pleasant success sound using Web Audio API instead
        playTone(523.25, 'sine', 0.1); // C5
        setTimeout(() => playTone(659.25, 'sine', 0.1), 100); // E5
        setTimeout(() => playTone(783.99, 'sine', 0.2), 200); // G5
        return;
        
      case 'urgent':
        // Attention-grabbing alert
        playTone(880, 'square', 0.15); // A5
        setTimeout(() => playTone(880, 'square', 0.15), 150); // A5 again
        setTimeout(() => playTone(880, 'square', 0.3), 300); // A5 longer
        return;
        
      case 'info':
      default:
        // Gentle notification
        playTone(440, 'sine', 0.1); // A4
        setTimeout(() => playTone(554.37, 'sine', 0.15), 100); // C#5
        return;
    }
  } catch (error) {
    console.error('Error creating sound:', error);
  }
};

// Helper function to play a tone using Web Audio API
const playTone = (frequency: number, type: OscillatorType, duration: number) => {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = frequency;
    oscillator.type = type;
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
    
    // Cleanup
    setTimeout(() => {
      audioContext.close();
    }, duration * 1000 + 100);
  } catch (error) {
    console.warn('Web Audio API not supported:', error);
  }
};
