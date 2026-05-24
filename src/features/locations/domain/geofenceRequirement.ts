export function campaignRequiresGeolocation(hasGeofenceLocations: boolean | undefined): boolean {
  return hasGeofenceLocations === true;
}
