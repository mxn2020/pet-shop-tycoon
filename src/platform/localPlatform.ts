export interface Platform {
  name: "local";
  adsEnabled: false;
}

export function localPlatform(): Platform {
  return { name: "local", adsEnabled: false };
}
