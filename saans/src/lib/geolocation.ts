import { UI_TIMINGS } from './constants';
import { roundCoordinate } from './sanitize';
import type { Coordinates } from './apiClient';

/** Error with a message that is safe to show to the user. */
export class GeolocationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GeolocationError';
  }
}

/**
 * Resolves the device's position, rounded to ≈1.1 km for privacy.
 * @throws {GeolocationError} when unsupported, denied or unavailable
 */
export function getCurrentCoordinates(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new GeolocationError('Geolocation is not supported by your browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({ lat: roundCoordinate(coords.latitude), lon: roundCoordinate(coords.longitude) }),
      err =>
        reject(
          new GeolocationError(
            err.code === err.PERMISSION_DENIED
              ? 'Location access denied.'
              : 'Could not get your location.',
          ),
        ),
      { timeout: UI_TIMINGS.geolocationTimeoutMs },
    );
  });
}
