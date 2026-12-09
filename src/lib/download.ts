/**
 * @file Saves generated text as a file in the browser.
 * Owns: the Blob + temporary link mechanics.
 * Does not: build file contents (src/domain/exports.ts does).
 * Why: exports must work offline and without a server round trip.
 */

/** A file to save. */
export interface DownloadFile {
  name: string;
  type: string;
  text: string;
}

/**
 * Triggers a download of `file`.
 * @param file - Name, MIME type and contents.
 */
export function download(file: DownloadFile): void {
  const url = URL.createObjectURL(new Blob([file.text], { type: file.type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  URL.revokeObjectURL(url);
}
