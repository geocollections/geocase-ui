import { randomUUID } from "node:crypto";
import { open, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
// The CommonJS entry makes Nitro emit a bare Windows path for cpexcel.js.
import { utils, write } from "xlsx/xlsx.mjs";
import { exportFile, exportRows, type ExportColumn } from "#shared/utils/exportRecords";
import { exportSearch } from "../utils/exportSearch";

type ExportRequest = {
  filters: Record<string, unknown>;
  columns: ExportColumn[];
  format: "csv" | "xlsx" | "clipboard";
  page?: { number: number; size: number };
};

function validRequest(body: ExportRequest) {
  const page = body?.page;
  return body?.filters && typeof body.filters === "object" && !Array.isArray(body.filters)
    && Array.isArray(body.columns) && body.columns.length > 0 && body.columns.length <= 256
    && body.columns.every(column => typeof column?.value === "string" && /^[a-zA-Z][a-zA-Z0-9_]*$/.test(column.value)
      && typeof column.text === "string" && column.text.length <= 256)
    && ["csv", "xlsx", "clipboard"].includes(body.format)
    && (page === undefined ? body.format === "csv" : page && Number.isSafeInteger(page.number) && page.number > 0
      && Number.isSafeInteger(page.size) && page.size > 0 && page.size <= 1000);
}

export default defineEventHandler(async event => {
  // File downloads submit a native form. Clipboard requests still send JSON.
  let body = await readBody<ExportRequest & { payload?: string }>(event);
  if (typeof body?.payload === "string") {
    try {
      body = JSON.parse(body.payload);
    } catch {
      throw createError({ statusCode: 400, statusMessage: "Invalid export request" });
    }
  }
  if (!validRequest(body)) throw createError({ statusCode: 400, statusMessage: "Invalid export request" });
  const { columns, filters, format, page } = body;
  const heading = columns.map(column => column.text);
  const controller = new AbortController();
  event.node.res.once("close", () => controller.abort());
  const { apiBase } = useRuntimeConfig(event);
  const batches = exportSearch(filters, columns.map(column => column.value), page, request =>
    $fetch(`${apiBase.replace(/\/$/, "")}/v1/opensearch/search`, {
      method: "POST", body: request, signal: controller.signal,
    }));

  setResponseHeader(event, "Cache-Control", "private, no-store");
  function setFileHeaders(type: "csv" | "xlsx") {
    const { name, mime } = exportFile(type, page?.number);
    setResponseHeader(event, "Content-Type", type === "csv" ? mime + "; charset=utf-8" : mime);
    setResponseHeader(event, "Content-Disposition", `attachment; filename="${name}"`);
  }
  if (page) {
    const { value: records } = await batches.next();
    const sheet = utils.aoa_to_sheet([heading, ...exportRows(records ?? [], columns)]);
    if (format === "clipboard") {
      setResponseHeader(event, "Content-Type", "text/plain; charset=utf-8");
      return utils.sheet_to_csv(sheet, { FS: "\t" });
    }
    const workbook = utils.book_new();
    utils.book_append_sheet(workbook, sheet, "GeoCASe");
    const file = write(workbook, { type: "buffer", bookType: format }) as Buffer;
    setFileHeaders(format);
    return file;
  }

  // Finish the file before sending headers so an incomplete search never downloads as a valid CSV.
  const path = join(tmpdir(), `geocase-${randomUUID()}.csv`);
  const file = await open(path, "wx+", 0o600);
  try {
    await file.writeFile("\uFEFF" + utils.sheet_to_csv(utils.aoa_to_sheet([heading])) + "\r\n");
    for await (const records of batches) {
      controller.signal.throwIfAborted();
      if (!records.length) continue;
      const sheet = utils.aoa_to_sheet(exportRows(records, columns));
      await file.writeFile(utils.sheet_to_csv(sheet) + "\r\n");
    }
    const { size } = await file.stat();
    controller.signal.throwIfAborted();
    setResponseHeader(event, "Content-Length", size);
    setFileHeaders("csv");
    const stream = file.createReadStream({ start: 0, signal: controller.signal });
    stream.once("close", () => unlink(path).catch(error => console.error("Export cleanup failed", error)));
    return stream;
  } catch (error) {
    await file.close();
    await unlink(path);
    throw error;
  }
});
