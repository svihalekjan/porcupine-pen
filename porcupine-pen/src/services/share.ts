import { Share } from 'react-native';

/** Opens the system share sheet. Cancelling, or a device without one, is not an error. */
export function shareText(message: string): void {
  Share.share({ message }).catch(() => {});
}
