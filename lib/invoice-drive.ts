export type InvoiceDriveResult = { invoiceNumber: string; driveFileId: string; driveUrl: string; name: string };

const endpoint = process.env.NEXT_PUBLIC_DRIVE_UPLOAD_ENDPOINT || "https://script.google.com/macros/s/AKfycbyFIMZEZQfL6ZryBZgFZiP9EYdxHEKseDUi5PYF4afTcVHiXcO_Qx7vQOtiY5mArvBLmw/exec";

export async function saveInvoicePdfToDrive(token: string, invoiceId: string): Promise<InvoiceDriveResult> {
  const requestId = crypto.randomUUID();
  return new Promise((resolve, reject) => {
    const iframe = document.createElement("iframe");
    const form = document.createElement("form");
    const target = `updaze-invoice-${requestId}`;
    const timer = window.setTimeout(() => finish(new Error("Invoice Drive save timed out. Check Apps Script executions and retry.")), 330_000);
    iframe.name = target; iframe.hidden = true; form.method = "POST"; form.action = endpoint; form.target = target; form.hidden = true;
    for (const [name, value] of Object.entries({ action: "invoice_pdf", requestId, idToken: token, invoiceId })) {
      const input = document.createElement("input"); input.type = "hidden"; input.name = name; input.value = value; form.appendChild(input);
    }
    let complete = false;
    function finish(error?: Error, result?: InvoiceDriveResult) {
      if (complete) return; complete = true; window.clearTimeout(timer); window.removeEventListener("message", onMessage); form.remove(); iframe.remove();
      if (error) reject(error); else if (result) resolve(result); else reject(new Error("Invoice PDF save failed."));
    }
    function onMessage(event: MessageEvent) {
      const data = event.data as { type?: unknown; requestId?: unknown; ok?: unknown; error?: unknown; invoiceNumber?: unknown; driveFileId?: unknown; driveUrl?: unknown; name?: unknown };
      if (!data || data.type !== "updaze-invoice-pdf" || data.requestId !== requestId) return;
      if (data.ok !== true || typeof data.invoiceNumber !== "string" || typeof data.driveFileId !== "string" || typeof data.driveUrl !== "string" || typeof data.name !== "string") {
        finish(new Error(typeof data.error === "string" ? data.error : "Invoice PDF save failed.")); return;
      }
      finish(undefined, { invoiceNumber: data.invoiceNumber, driveFileId: data.driveFileId, driveUrl: data.driveUrl, name: data.name });
    }
    window.addEventListener("message", onMessage); document.body.append(iframe, form); form.submit();
  });
}
