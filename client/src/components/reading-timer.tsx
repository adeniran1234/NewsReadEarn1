import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Clock, CheckCircle } from 'lucide-react';

interface ReadingTimerProps {
  onTimerComplete: () => void;
  onMarkAsRead: () => void;
  initialTime?: number;
}

export default function ReadingTimer({ 
  onTimerComplete, 
  onMarkAsRead, 
  initialTime = 45 
}: ReadingTimerProps) {
  const [timeLeft, setTimeLeft] = useState(initialTime);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (timeLeft > 0 && !isCompleted) {
      const timer = setTimeout(() => {
        setTimeLeft(timeLeft - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && !isCompleted) {
      setIsCompleted(true);
      onTimerComplete();
    }
  }, [timeLeft, isCompleted, onTimerComplete]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const progress = ((initialTime - timeLeft) / initialTime) * 100;

  const handleMarkAsRead = async () => {
    setIsLoading(true);
    try {
      await onMarkAsRead();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-accent border border-border rounded-lg p-4 mb-6 text-center" data-testid="reading-timer">
      <div className={isCompleted ? '' : 'reading-timer'}>
        <Clock className="text-primary w-6 h-6 mx-auto mb-2" />
        <div className="text-lg font-semibold text-primary mb-1" data-testid="timer-display">
          {formatTime(timeLeft)}
        </div>
        <div className="text-sm text-muted-foreground">
          {isCompleted ? 'Timer completed!' : 'Keep reading to earn points'}
        </div>
      </div>
      
      <div className="w-full bg-muted rounded-full h-2 mt-3" data-testid="progress-container">
        <div 
          className="bg-primary h-2 rounded-full transition-all duration-1000" 
          style={{ width: `${progress}%` }}
          data-testid="progress-bar"
        />
      </div>

      <Button
        className="w-full mt-4"
        disabled={!isCompleted || isLoading}
        onClick={handleMarkAsRead}
        data-testid="button-mark-read"
      >
        <CheckCircle className="w-4 h-4 mr-2" />
        {isLoading ? 'Processing...' : 
         isCompleted ? 'Mark as Read & Earn 10 Points' : 
         `Keep reading... (${timeLeft}s remaining)`}
      </Button>
    </div>
  );
}
