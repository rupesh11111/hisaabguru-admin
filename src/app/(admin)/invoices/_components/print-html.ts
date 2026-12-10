/**
 * Opens a document the API rendered and starts the browser's print dialog, from which
 * it can be saved as PDF. A blank window is opened first, inside the click, so popup
 * blockers allow it; the HTML is written once it has arrived.
 */
export async function printHtml(load: () => Promise<{ html: string }>): Promise<void> {
  const win = window.open('', '_blank');
  if (!win) throw new Error('The browser blocked the print window. Allow popups for this site.');
  try {
    const { html } = await load();
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    // Written documents fire no reliable load event; a tick lets the layout settle.
    setTimeout(() => win.print(), 300);
  } catch (err) {
    win.close();
    throw err;
  }
}
