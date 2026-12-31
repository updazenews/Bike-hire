export type NotificationEvent = "application_submitted" | "rental_agreement_created" | "rental_agreement_accepted" | "rental_agreement_declined" | "rental_collection_scheduled";

const ENDPOINT = process.env.NEXT_PUBLIC_DRIVE_UPLOAD_ENDPOINT || "https://script.google.com/macros/s/AKfycbyFIMZEZQfL6ZryBZgFZiP9EYdxHEKseDUi5PYF4afTcVHiXcO_Qx7vQOtiY5mArvBLmw/exec";

export async function sendEmailNotification({ token, event, entityId }: { token: string; event: NotificationEvent; entityId: string }): Promise<void> {
  const requestId = crypto.randomUUID();
  await new Promise<void>((resolve, reject) => {
    const iframe = document.createElement("iframe");
    const form = document.createElement("form");
    const target = `updaze-email-${requestId}`;
    let complete = false;
    const finish = (error?: Error) => {
      if (complete) return;
      complete = true;
      window.clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      form.remove();
      iframe.remove();
      if (error) reject(error); else resolve();
    };
    const timer = window.setTimeout(() => finish(new Error("Email notification timed out.")), 30_000);
    iframe.name = target;
    iframe.hidden = true;
    form.method = "POST";
    form.action = ENDPOINT;
    form.target = target;
    form.hidden = true;
    const fields: Record<string, string> = { action: "email_notification", requestId, idToken: token, eventType: event, entityId };
    Object.entries(fields).forEach(([name, value]) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.appendChild(input);
    });
    function onMessage(message: MessageEvent) {
      const data = message.data as { type?: unknown; requestId?: unknown; ok?: unknown; error?: unknown };
      if (data?.type !== "updaze-email-notification" || data.requestId !== requestId) return;
      if (data.ok === true) finish();
      else finish(new Error(typeof data.error === "string" ? data.error : "Email notification failed."));
    }
    window.addEventListener("message", onMessage);
    document.body.append(iframe, form);
    form.submit();
  });
}
