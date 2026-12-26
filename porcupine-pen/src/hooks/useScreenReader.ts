import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Platform, type Text } from 'react-native';

/** The app is made for phones; in the browser these calls are missing or always say "on". */
const SUPPORTED = Platform.OS !== 'web';
/** Long enough for a card to appear, as a view that isn't there yet can't take the focus. */
const FOCUS_DELAY_MS = 500;

/** True while VoiceOver or TalkBack is on. */
export function useScreenReader(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!SUPPORTED) return;
    let mounted = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((enabled) => {
        if (mounted) setOn(enabled);
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);
  return on;
}

/** Says something without moving the focus. Does nothing when no screen reader is on. */
export function announce(text: string): void {
  // Queued, so iOS doesn't drop it while it still reads the button that was pressed.
  if (SUPPORTED) AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: true });
}

/**
 * Reads out a text on screen whenever `key` changes, but not when the screen opens.
 * Used instead of `accessibilityLiveRegion`, which only works on Android.
 */
export function useAnnouncement(text: string | null, key: string | null = text): void {
  const spoken = useRef(key);
  useEffect(() => {
    if (spoken.current === key) return;
    spoken.current = key;
    if (text) announce(text);
  }, [text, key]);
}

/** Moves the screen reader to a heading when `active` turns true (a card opened over the screen). */
export function useReaderFocus(active: boolean) {
  const ref = useRef<ComponentRef<typeof Text>>(null);
  useEffect(() => {
    if (!active || !SUPPORTED) return;
    const timer = setTimeout(() => {
      if (ref.current) AccessibilityInfo.sendAccessibilityEvent(ref.current, 'focus');
    }, FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, [active]);
  return ref;
}
