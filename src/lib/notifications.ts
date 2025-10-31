
// Notification utilities with mobile support

export interface NotificationResult {
  success: boolean;
  message: string;
}

// Check if notifications are supported
export const isNotificationSupported = (): boolean => {
  if (typeof window === "undefined") return false;
  return "Notification" in window;
};

// Check if vibration is supported (mainly for mobile)
export const isVibrationSupported = (): boolean => {
  if (typeof window === "undefined") return false;
  return "vibrate" in navigator;
};

// Play notification sound (works on most browsers)
export const playNotificationSound = () => {
  if (typeof window === "undefined") return;
  
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 800;
    oscillator.type = "sine";

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
  } catch (error) {
    console.log("Audio notification not available");
  }
};

// Vibrate device (mobile support)
export const vibrateDevice = (pattern: number | number[] = 200) => {
  if (isVibrationSupported()) {
    try {
      navigator.vibrate(pattern);
    } catch (error) {
      console.log("Vibration not available");
    }
  }
};

// Get current notification permission status
export const getNotificationPermission = (): NotificationPermission => {
  if (!isNotificationSupported()) return "denied";
  return Notification.permission;
};

// Request browser notification permission with better UX
export const requestBrowserNotification = async (): Promise<NotificationResult> => {
  if (!isNotificationSupported()) {
    return {
      success: false,
      message: "Notifications are not supported on this browser"
    };
  }

  // iOS Safari doesn't support Notification API
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  if (isIOS) {
    return {
      success: false,
      message: "iOS Safari does not support web notifications. You'll receive visual and sound alerts instead."
    };
  }

  const permission = Notification.permission;

  if (permission === "granted") {
    return {
      success: true,
      message: "Notifications are enabled"
    };
  }

  if (permission === "denied") {
    return {
      success: false,
      message: "Notifications are blocked. Please enable them in your browser settings."
    };
  }

  // Request permission
  try {
    const result = await Notification.requestPermission();
    if (result === "granted") {
      return {
        success: true,
        message: "Notifications enabled successfully"
      };
    } else {
      return {
        success: false,
        message: "Notification permission denied"
      };
    }
  } catch (error) {
    return {
      success: false,
      message: "Unable to request notification permission"
    };
  }
};

// Show browser notification with fallback
export const showBrowserNotification = (title: string, body: string): boolean => {
  if (!isNotificationSupported()) return false;
  
  try {
    if (Notification.permission === "granted") {
      new Notification(title, {
        body,
        icon: "/favicon.ico",
        badge: "/favicon.ico",
        tag: "restaurant-app",
        requireInteraction: false,
        silent: false,
      });
      return true;
    }
  } catch (error) {
    console.log("Unable to show notification");
  }
  
  return false;
};

// Comprehensive notification that works across devices
export const showNotification = (title: string, body: string) => {
  // Try browser notification first
  const notificationShown = showBrowserNotification(title, body);
  
  // Always play sound
  playNotificationSound();
  
  // Vibrate on mobile devices (short pattern)
  vibrateDevice([200, 100, 200]);
  
  return notificationShown;
};

// Test notification for user setup
export const sendTestNotification = (): NotificationResult => {
  const shown = showNotification("Test Notification", "Notifications are working!");
  
  if (shown) {
    return {
      success: true,
      message: "Test notification sent successfully"
    };
  } else {
    return {
      success: false,
      message: "Notification not shown, but sound and vibration were triggered"
    };
  }
};
