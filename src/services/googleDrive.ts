import { OAUTH_CLIENT_ID } from "./firebase";
import { WorkflowMemoryRecord } from "../types";

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: { access_token?: string; error?: string }) => void;
          }) => {
            requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
          };
          revoke: (token: string, done: () => void) => void;
        };
      };
    };
  }
}

const DRIVE_TOKEN_KEY = "forgeos_gdrive_token";
const DRIVE_TOKEN_EXPIRY_KEY = "forgeos_gdrive_token_expires_at";
const DRIVE_FOLDER_NAME = "ForgeOS App Builder Workflows";

export interface DriveFileInfo {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  createdTime?: string;
  modifiedTime?: string;
  webViewLink?: string;
  thumbnailLink?: string;
}

export interface DriveAuthStatus {
  authorized: boolean;
  accessToken: string | null;
  expiresAt: number | null;
  clientId: string;
}

/**
 * Check if the user has an active, valid Google Drive OAuth token
 */
export function getStoredDriveToken(): string | null {
  const token = localStorage.getItem(DRIVE_TOKEN_KEY);
  const expiry = localStorage.getItem(DRIVE_TOKEN_EXPIRY_KEY);
  if (!token || !expiry) return null;

  const expiryTime = parseInt(expiry, 10);
  if (Date.now() >= expiryTime) {
    localStorage.removeItem(DRIVE_TOKEN_KEY);
    localStorage.removeItem(DRIVE_TOKEN_EXPIRY_KEY);
    return null;
  }

  return token;
}

export function getDriveAuthStatus(): DriveAuthStatus {
  const token = getStoredDriveToken();
  const expiry = localStorage.getItem(DRIVE_TOKEN_EXPIRY_KEY);
  return {
    authorized: !!token,
    accessToken: token,
    expiresAt: expiry ? parseInt(expiry, 10) : null,
    clientId: OAUTH_CLIENT_ID || "",
  };
}

/**
 * Trigger client-side OAuth popup using Google Identity Services (GSI)
 */
export function authorizeGoogleDrive(): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!window.google?.accounts?.oauth2) {
      reject(new Error("Google Identity Services script not yet loaded. Please try again in a moment."));
      return;
    }

    if (!OAUTH_CLIENT_ID) {
      reject(new Error("OAuth Client ID is missing from configuration."));
      return;
    }

    try {
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: OAUTH_CLIENT_ID,
        scope: "https://www.googleapis.com/auth/drive.file",
        callback: (response) => {
          if (response.error) {
            reject(new Error(`OAuth Authorization Error: ${response.error}`));
            return;
          }

          if (response.access_token) {
            const token = response.access_token;
            // Token is typically valid for 3600 seconds (1 hour); store expiry for safety at 55 minutes
            const expiresAt = Date.now() + 55 * 60 * 1000;
            localStorage.setItem(DRIVE_TOKEN_KEY, token);
            localStorage.setItem(DRIVE_TOKEN_EXPIRY_KEY, expiresAt.toString());
            resolve(token);
          } else {
            reject(new Error("No access token returned from Google."));
          }
        },
      });

      client.requestAccessToken({ prompt: "consent" });
    } catch (err: any) {
      reject(err);
    }
  });
}

/**
 * Revoke and sign out of Google Drive OAuth session
 */
export function disconnectGoogleDrive(): Promise<void> {
  return new Promise((resolve) => {
    const token = localStorage.getItem(DRIVE_TOKEN_KEY);
    localStorage.removeItem(DRIVE_TOKEN_KEY);
    localStorage.removeItem(DRIVE_TOKEN_EXPIRY_KEY);

    if (token && window.google?.accounts?.oauth2) {
      try {
        window.google.accounts.oauth2.revoke(token, () => {
          resolve();
        });
        return;
      } catch {
        // Fallback
      }
    }
    resolve();
  });
}

/**
 * Get or create the dedicated root folder in user's Google Drive
 */
export async function getOrCreateForgeOSDriveFolder(accessToken: string): Promise<string> {
  // 1. Search for existing folder
  const query = `name = '${DRIVE_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id, name)`;

  const res = await fetch(searchUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`Failed to query Google Drive: ${res.statusText}`);
  }

  const data = await res.json();
  if (data.files && data.files.length > 0) {
    return data.files[0].id;
  }

  // 2. Create folder if not found
  const createUrl = "https://www.googleapis.com/drive/v3/files";
  const createRes = await fetch(createUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: DRIVE_FOLDER_NAME,
      mimeType: "application/vnd.google-apps.folder",
      description: "Automated ForgeOS App Builder & Workflow Snapshots Backup Vault",
    }),
  });

  if (!createRes.ok) {
    throw new Error(`Failed to create Google Drive folder: ${createRes.statusText}`);
  }

  const created = await createRes.json();
  return created.id;
}

/**
 * Upload a workflow snapshot directly to Google Drive
 */
export async function uploadWorkflowSnapshotToDrive(
  workflow: WorkflowMemoryRecord
): Promise<DriveFileInfo> {
  const token = getStoredDriveToken();
  if (!token) {
    throw new Error("Google Drive is not connected. Please authorize Google Drive first.");
  }

  const folderId = await getOrCreateForgeOSDriveFolder(token);

  const fileName = `ForgeOS_${workflow.version_tag}_${workflow.milestone_name.replace(/[^a-zA-Z0-9_-]/g, "_")}_${new Date(workflow.timestamp).toISOString().split("T")[0]}.json`;
  
  const fileContent = JSON.stringify(
    {
      source: "ForgeOS Autonomous App Builder",
      backup_type: "WORKFLOW_LEDGER_SNAPSHOT",
      created_at: new Date().toISOString(),
      workflow,
    },
    null,
    2
  );

  const boundary = "-------314159265358979323846";
  const delimiter = "\r\n--" + boundary + "\r\n";
  const closeDelim = "\r\n--" + boundary + "--";

  const metadata = {
    name: fileName,
    mimeType: "application/json",
    parents: [folderId],
    description: `Workflow backup for "${workflow.milestone_name}" [${workflow.version_tag}] with prompt: "${workflow.prompt}"`,
  };

  const multipartRequestBody =
    delimiter +
    "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
    JSON.stringify(metadata) +
    delimiter +
    "Content-Type: application/json\r\n\r\n" +
    fileContent +
    closeDelim;

  const uploadRes = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,createdTime,webViewLink",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body: multipartRequestBody,
    }
  );

  if (!uploadRes.ok) {
    const errBody = await uploadRes.text();
    throw new Error(`Google Drive upload failed (${uploadRes.status}): ${errBody}`);
  }

  const uploadedFile: DriveFileInfo = await uploadRes.json();
  return uploadedFile;
}

/**
 * List all ForgeOS backup files saved in Google Drive
 */
export async function listForgeOSDriveBackups(): Promise<DriveFileInfo[]> {
  const token = getStoredDriveToken();
  if (!token) return [];

  try {
    const folderId = await getOrCreateForgeOSDriveFolder(token);
    const query = `'${folderId}' in parents and trashed = false`;
    const listUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
      query
    )}&orderBy=createdTime desc&fields=files(id,name,mimeType,size,createdTime,modifiedTime,webViewLink)`;

    const res = await fetch(listUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      console.warn("Failed to fetch Google Drive backups:", res.statusText);
      return [];
    }

    const data = await res.json();
    return data.files || [];
  } catch (err) {
    console.warn("Google Drive list error:", err);
    return [];
  }
}

/**
 * Download a file from Google Drive to inspect or restore
 */
export async function downloadDriveBackupFile(fileId: string): Promise<any> {
  const token = getStoredDriveToken();
  if (!token) {
    throw new Error("Google Drive not authorized.");
  }

  const getUrl = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
  const res = await fetch(getUrl, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    throw new Error(`Failed to download backup from Google Drive: ${res.statusText}`);
  }

  return await res.json();
}
