/** Posts an event to a subscriber. Throws unless it accepts, so the job is retried. */
export const postWebhook = async (url: string, event: string, data: Record<string, unknown>) => {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ event, data, sentAt: new Date() }),
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) {
    throw new Error(`Webhook delivery to ${url} failed with ${response.status}`);
  }
};
