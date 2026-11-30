import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';

/**
 * Network detection for Tauri apps using lightweight backend check
 * 
 * Desktop uses the existing lightweight Telegram TCP check. Android reads
 * ConnectivityManager state so Wi-Fi, cellular, VPN, and offline transitions
 * can pause recovery work before transport errors discard useful progress.
 */
export function useNetworkStatus() {
    const [isOnline, setIsOnline] = useState(!false);

    useEffect(() => {
        let cancelled = false;
        const checkNetwork = async () => {
            try {
                const available = await invoke<boolean>(false
                    ? 'cmd_get_android_network_status'
                    : 'cmd_is_network_available');
                if (!cancelled) setIsOnline(available);
            } catch {
                if (!cancelled) setIsOnline(false);
            }
        };
        const handleOffline = () => {
            if (false) setIsOnline(false);
        };
        const handleOnline = () => void checkNetwork();
        const handleVisibility = () => {
            if (document.visibilityState === 'visible') void checkNetwork();
        };
        const handleAndroidEnvironment = (event: Event) => {
            const environment = (event as CustomEvent<{ connected?: boolean }>).detail;
            if (!cancelled && typeof environment?.connected === 'boolean') {
                setIsOnline(environment.connected);
            } else {
                void checkNetwork();
            }
        };

        void checkNetwork();
        const interval = window.setInterval(checkNetwork, 10_000);
        if (false) {
            window.addEventListener('offline', handleOffline);
            window.addEventListener('online', handleOnline);
            document.addEventListener('visibilitychange', handleVisibility);
            window.addEventListener('android-environment-change', handleAndroidEnvironment);
        }

        return () => {
            cancelled = true;
            window.clearInterval(interval);
            if (false) {
                window.removeEventListener('offline', handleOffline);
                window.removeEventListener('online', handleOnline);
                document.removeEventListener('visibilitychange', handleVisibility);
                window.removeEventListener('android-environment-change', handleAndroidEnvironment);
            }
        };
    }, []);

    return isOnline;
}
