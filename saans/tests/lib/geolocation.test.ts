import { describe, expect, it, vi } from 'vitest';
import { getCurrentCoordinates, GeolocationError } from '@/lib/geolocation';

function stubGeolocation(impl: Geolocation['getCurrentPosition'] | undefined) {
  const stubbed: Record<string, unknown> = { ...navigator };
  if (impl) stubbed.geolocation = { getCurrentPosition: impl };
  else delete stubbed.geolocation;
  vi.stubGlobal('navigator', stubbed);
}

const positionError = (code: number) =>
  ({
    code,
    PERMISSION_DENIED: 1,
    POSITION_UNAVAILABLE: 2,
    TIMEOUT: 3,
    message: '',
  }) as GeolocationPositionError;

describe('getCurrentCoordinates', () => {
  it('resolves rounded coordinates', async () => {
    stubGeolocation(success =>
      success({ coords: { latitude: 28.61394, longitude: 77.20901 } } as GeolocationPosition),
    );
    await expect(getCurrentCoordinates()).resolves.toEqual({ lat: 28.61, lon: 77.21 });
  });

  it('rejects when unsupported', async () => {
    stubGeolocation(undefined);
    await expect(getCurrentCoordinates()).rejects.toThrow('not supported');
  });

  it('distinguishes denied permission from other failures', async () => {
    stubGeolocation((_ok, fail) => fail?.(positionError(1)));
    await expect(getCurrentCoordinates()).rejects.toEqual(
      new GeolocationError('Location access denied.'),
    );
    stubGeolocation((_ok, fail) => fail?.(positionError(3)));
    await expect(getCurrentCoordinates()).rejects.toThrow('Could not get your location.');
  });
});
