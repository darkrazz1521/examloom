import { create } from 'zustand';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PwaState {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isStandalone: boolean;
  isIosSafari: boolean;
  isDismissed: boolean;
  isInitialized: boolean;
  initListeners: () => void;
  promptInstall: () => Promise<boolean>;
  dismissBanner: () => void;
}

const checkStandalone = (): boolean => {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean((window.navigator as { standalone?: boolean }).standalone)
  );
};

const checkIosSafari = (): boolean => {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isWebkit = /WebKit/.test(ua);
  const isOtherIosBrowser = /CriOS|FxiOS|OPiOS|EdgiOS/.test(ua);
  return isIos && isWebkit && !isOtherIosBrowser;
};

export const usePwaStore = create<PwaState>((set, get) => ({
  deferredPrompt: null,
  isStandalone: false,
  isIosSafari: false,
  isDismissed: false,
  isInitialized: false,

  initListeners: () => {
    if (typeof window === 'undefined' || get().isInitialized) return;

    const standalone = checkStandalone();
    const iosSafari = checkIosSafari();
    let dismissed = false;
    try {
      dismissed = sessionStorage.getItem('examloom_pwa_dismissed') === '1';
    } catch {
      dismissed = false;
    }

    set({
      isStandalone: standalone,
      isIosSafari: iosSafari,
      isDismissed: dismissed,
      isInitialized: true,
    });

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      set({
        deferredPrompt: e as BeforeInstallPromptEvent,
        isStandalone: checkStandalone(),
      });
    });

    window.addEventListener('appinstalled', () => {
      set({
        deferredPrompt: null,
        isStandalone: true,
      });
    });
  },

  promptInstall: async () => {
    const promptEvent = get().deferredPrompt;
    if (!promptEvent) return false;
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === 'accepted') {
      set({ deferredPrompt: null, isStandalone: true });
      return true;
    }
    set({ deferredPrompt: null });
    return false;
  },

  dismissBanner: () => {
    try {
      sessionStorage.setItem('examloom_pwa_dismissed', '1');
    } catch {
      // ignore storage failure
    }
    set({ isDismissed: true });
  },
}));
