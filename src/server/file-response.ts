type GeneratedFile = { body: Uint8Array; contentType: string; filename: string };

/** The body and options of `respond()` for a file download. */
export const fileDownload = ({ body, contentType, filename }: GeneratedFile) =>
  [
    new Blob([new Uint8Array(body)], { type: contentType }),
    {
      headers: {
        "content-type": contentType,
        "content-disposition": `attachment; filename="${filename.replaceAll('"', '\\"')}"`,
        "cache-control": "private, no-store",
      },
    },
  ] as const;
