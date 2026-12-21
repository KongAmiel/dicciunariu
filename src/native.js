// Helpers for the Android app (Capacitor). On the web each one does nothing.
const cap = typeof window !== 'undefined' ? window.Capacitor : null;

export const isNative = Boolean(
  cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()
);

// Android back button. The handler decides; `exit` closes the app.
export async function onBack(handler) {
  if (!isNative) return;
  try {
    const { App } = await import('@capacitor/app');
    await App.addListener('backButton', () => handler({ exit: () => App.exitApp() }));
  } catch {}
}
