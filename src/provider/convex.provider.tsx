import { ClerkProvider, useAuth } from "@clerk/clerk-expo";
import { tokenCache } from "@clerk/clerk-expo/token-cache";
import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import Constants from "expo-constants";
import React from "react";

const convexUrl =
  process.env.EXPO_PUBLIC_CONVEX_URL ||
  Constants.expoConfig?.extra?.EXPO_PUBLIC_CONVEX_URL;
if (!convexUrl) throw new Error("Missing Convex URL in env or app.config.js");

const convex = new ConvexReactClient(convexUrl, {
  unsavedChangesWarning: false
});

export default function ConvexClerkProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const clerkPublishableKey =
    process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ||
    Constants.expoConfig?.extra?.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

  if (!clerkPublishableKey) {
    throw new Error("Missing Clerk publishable key in env or app.config.js");
  }

  return (
    <ClerkProvider
      publishableKey={clerkPublishableKey}
      tokenCache={tokenCache}
      telemetry={false}
    >
      <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
        {children}
      </ConvexProviderWithClerk>
    </ClerkProvider>
  );
}
