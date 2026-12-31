export type DriveUploadResult = { driveFileId: string; driveUrl: string; name: string; contentType: string; size: number };

export const DRIVE_UPLOAD_ENDPOINT = process.env.NEXT_PUBLIC_DRIVE_UPLOAD_ENDPOINT || "https://script.google.com/macros/s/AKfycbyFIMZEZQfL6ZryBZgFZiP9EYdxHEKseDUi5PYF4afTcVHiXcO_Qx7vQOtiY5mArvBLmw/exec";

function encodeBase64(bytes: Uint8Array) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

export async function uploadPrivateDriveFile({ endpoint, token, ownerUid, ownerType = "rider", rentalId, documentType, file }: { endpoint: string; token: string; ownerUid: string; ownerType?: "rider" | "motorcycle" | "company" | "inspection"; rentalId?: string; documentType: string; file: File }): Promise<DriveUploadResult> {
  const requestId = crypto.randomUUID();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const fileBase64 = encodeBase64(bytes);
  return new Promise((resolve, reject) => {
    const iframe = document.createElement("iframe");
    const form = document.createElement("form");
    const target = `updaze-drive-${requestId}`;
    const timer = window.setTimeout(() => finish(new Error("Drive upload timed out. Check Apps Script → Executions to see whether the upload completed.")), 330_000);
    iframe.name = target;
    iframe.hidden = true;
    form.method = "POST";
    form.action = endpoint;
    form.target = target;
    form.hidden = true;
    const values: Record<string, string> = { requestId, idToken: token, ownerUid, ownerType, rentalId: rentalId ?? "", documentType, mimeType: file.type, fileBase64 };
    Object.entries(values).forEach(([name, value]) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.appendChild(input);
    });
    let complete = false;
    function finish(error?: Error, value?: DriveUploadResult) {
      if (complete) return;
      complete = true;
      window.clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      form.remove();
      iframe.remove();
      if (error) reject(error); else if (value) resolve(value); else reject(new Error("Drive upload failed."));
    }
    function onMessage(event: MessageEvent) {
      const data = event.data as { type?: unknown; requestId?: unknown; ok?: unknown; error?: unknown; driveFileId?: unknown; driveUrl?: unknown; name?: unknown; contentType?: unknown; size?: unknown };
      if (!data || data.type !== "updaze-drive-upload" || data.requestId !== requestId) return;
      if (data.ok !== true || typeof data.driveFileId !== "string" || typeof data.driveUrl !== "string" || typeof data.name !== "string" || typeof data.contentType !== "string" || typeof data.size !== "number") {
        finish(new Error(typeof data.error === "string" ? data.error : "Drive upload failed."));
        return;
      }
      finish(undefined, { driveFileId: data.driveFileId, driveUrl: data.driveUrl, name: data.name, contentType: data.contentType, size: data.size });
    }
    window.addEventListener("message", onMessage);
    document.body.append(iframe, form);
    form.submit();
  });
}
