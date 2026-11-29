// D17: builds the PDF off the main thread, so a 90-day report never freezes the page.
import { pdf } from "@react-pdf/renderer";
import {
  registerFonts,
  reportDocument,
} from "@/components/export/report-document";
import type { Report } from "@/lib/report";

// The project's TS lib is "dom", so the worker scope is typed by hand.
const scope = self as unknown as {
  location: Location;
  postMessage(message: { blob: Blob } | { error: string }): void;
  onmessage: ((event: MessageEvent<Report>) => void) | null;
};

registerFonts(`${scope.location.origin}/fonts`);

scope.onmessage = async (event) => {
  try {
    const blob = await pdf(reportDocument(event.data)).toBlob();
    scope.postMessage({ blob });
  } catch (error) {
    scope.postMessage({ error: String(error) });
  }
};
