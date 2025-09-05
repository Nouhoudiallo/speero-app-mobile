import { useAuth } from "@clerk/clerk-expo";
import { Redirect, Slot } from "expo-router";
import { useEffect, useState } from "react";

export default function AuthLayout() {
  const { isSignedIn, isLoaded } = useAuth();
  const [shouldRedirect, setShouldRedirect] = useState(false);

  useEffect(() => {
    // Attendre que Clerk soit complètement chargé avant de rediriger
    if (isLoaded && isSignedIn) {
      const timeoutId = setTimeout(() => {
        setShouldRedirect(true);
      }, 100); // Court délai pour s'assurer que tout est initialisé

      return () => clearTimeout(timeoutId);
    }
  }, [isLoaded, isSignedIn]);

  // Attendre que Clerk soit chargé
  if (!isLoaded) {
    return null; // Ou un spinner de chargement
  }

  if (shouldRedirect) {
    return <Redirect href={"/"} />;
  }

  return <Slot/>;
}