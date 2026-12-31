const demoMode = process.env.EXPO_PUBLIC_DEMO_MODE?.trim().toLowerCase();

export const isDemoMode = demoMode === "true" || demoMode === "1";
