import { type as osType } from '@tauri-apps/plugin-os';

// Resolve once because the platform cannot change during an app session.
export function isWindowsPlatform(): boolean {
  try {
    return osType() === 'windows';
  } catch {
    return typeof navigator !== 'undefined' && /windows/i.test(navigator.userAgent);
  }
}
