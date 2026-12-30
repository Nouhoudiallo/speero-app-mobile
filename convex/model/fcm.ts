/** Envoi de notifications avec l'API HTTP v1 de Firebase Cloud Messaging. */

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
const TIMEOUT_MS = 15 * 1000;

// Une alerte de circulation n'a plus d'intérêt après une heure
const TIME_TO_LIVE_SECONDS = 60 * 60;

// Même identifiant que dans l'application (notification_service.dart)
const ANDROID_CHANNEL_ID = "speero_new_reports";

export type FcmCredentials = {
  project_id: string;
  client_email: string;
  private_key: string;
};

export type PushMessage = {
  reportId: string;
  title: string;
  body: string;
};

export type SendResult = "sent" | "unregistered" | "retry" | "rejected";

/** Clé du compte de service, ou `null` si elle est absente ou illisible. */
export function getFcmCredentials(): FcmCredentials | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return null;
  try {
    const { project_id, client_email, private_key } = JSON.parse(raw);
    if (project_id && client_email && private_key) {
      return { project_id, client_email, private_key };
    }
  } catch {
    // Ne pas afficher le contenu : c'est une clé secrète
  }
  console.error("FIREBASE_SERVICE_ACCOUNT is not a valid service account key");
  return null;
}

const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

async function createSignedJwt(credentials: FcmCredentials): Promise<string> {
  const encoder = new TextEncoder();
  const encode = (value: object) =>
    base64Url(encoder.encode(JSON.stringify(value)));
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss: credentials.client_email,
    scope: SCOPE,
    aud: TOKEN_URL,
    iat: now,
    exp: now + 3600,
  })}`;

  const der = atob(
    credentials.private_key.replace(/-----[^-]+-----/g, "").replace(/\s/g, ""),
  );
  const key = await crypto.subtle.importKey(
    "pkcs8",
    Uint8Array.from(der, (char) => char.charCodeAt(0)),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    encoder.encode(unsigned),
  );
  return `${unsigned}.${base64Url(new Uint8Array(signature))}`;
}

// Le jeton Google vaut une heure : le garder tant que ce processus vit
let cached: { email: string; token: string; expiresAt: number } | null = null;
let pending: Promise<string> | null = null;

async function getAccessToken(credentials: FcmCredentials): Promise<string> {
  if (
    cached &&
    cached.email === credentials.client_email &&
    cached.expiresAt > Date.now()
  ) {
    return cached.token;
  }
  // Les envois simultanés partagent la même demande
  pending ??= requestAccessToken(credentials).finally(() => {
    pending = null;
  });
  return await pending;
}

async function requestAccessToken(
  credentials: FcmCredentials,
): Promise<string> {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: await createSignedJwt(credentials),
    }).toString(),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Google OAuth returned ${response.status}`);
  }
  const { access_token, expires_in } = await response.json();
  cached = {
    email: credentials.client_email,
    token: access_token,
    expiresAt: Date.now() + (expires_in - 300) * 1000,
  };
  return access_token;
}

export async function sendToDevice(
  credentials: FcmCredentials,
  fid: string,
  message: PushMessage,
): Promise<SendResult> {
  let response: Response;
  try {
    const accessToken = await getAccessToken(credentials);
    response = await fetch(
      `https://fcm.googleapis.com/v1/projects/${credentials.project_id}/messages:send`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: {
            fid,
            notification: { title: message.title, body: message.body },
            data: { reportId: message.reportId },
            // `tag` / `apns-collapse-id` : un nouvel essai remplace la
            // notification au lieu de l'afficher deux fois
            android: {
              priority: "HIGH",
              ttl: `${TIME_TO_LIVE_SECONDS}s`,
              notification: {
                channel_id: ANDROID_CHANNEL_ID,
                tag: message.reportId,
              },
            },
            apns: {
              headers: {
                "apns-priority": "10",
                "apns-expiration": String(
                  Math.floor(Date.now() / 1000) + TIME_TO_LIVE_SECONDS,
                ),
                "apns-collapse-id": message.reportId,
              },
              payload: { aps: { sound: "default" } },
            },
          },
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
  } catch (error) {
    console.error("sendToDevice failed:", error);
    return "retry";
  }

  if (response.ok) return "sent";

  const errorBody = await response.json().catch(() => null);
  const details: { errorCode?: string }[] = errorBody?.error?.details ?? [];
  if (details.some((detail) => detail.errorCode === "UNREGISTERED")) {
    return "unregistered";
  }
  console.error(
    `FCM returned ${response.status} ${errorBody?.error?.status ?? ""}`,
  );
  return response.status === 429 || response.status >= 500
    ? "retry"
    : "rejected";
}
