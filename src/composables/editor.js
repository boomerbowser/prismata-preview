/* The editor specimen is a real editor: the browser's own editing commands on
 * a contenteditable that wears `.pr-editor`.
 *
 * A toolbar button keeps the selection (it acts on mousedown without taking
 * focus) and shows its format's state in aria-pressed, which follows the
 * selection. A selection of one or more characters raises the selection
 * toolbar, `.pr-frost.bar`, above it.
 *
 * The reader edits this markup, so Vue renders it once and never again; what
 * follows the selection is set here, on the elements themselves.
 */
export function startEditor(shell) {
  const text = shell.querySelector('.pr-editor');
  const bubble = shell.querySelector('.selection-bar');
  const buttons = [...shell.querySelectorAll('[data-format]')];
  const selectionIn = () => {
    const selection = document.getSelection();
    return selection && selection.rangeCount && text.contains(selection.anchorNode) ? selection : null;
  };
  const sync = () => {
    const selection = selectionIn();
    if (!selection) {
      if (!shell.contains(document.activeElement)) bubble.hidden = true;
      return;
    }
    for (const button of buttons) {
      let on = false;
      try { on = document.queryCommandState(button.dataset.format); } catch { /* unsupported: unpressed */ }
      button.setAttribute('aria-pressed', String(on));
    }
    const rect = selection.isCollapsed ? null : selection.getRangeAt(0).getBoundingClientRect();
    if (!rect || !rect.width) { bubble.hidden = true; return; }
    const box = shell.getBoundingClientRect();
    bubble.style.left = `${Math.min(Math.max(rect.left + rect.width / 2 - box.left, 90), box.width - 90)}px`;
    bubble.style.top = `${rect.top - box.top}px`;
    bubble.hidden = false;
  };
  for (const button of buttons) {
    button.addEventListener('mousedown', (event) => event.preventDefault());
    button.addEventListener('click', () => {
      if (!selectionIn()) text.focus();
      document.execCommand(button.dataset.format);
      sync();
    });
  }
  document.addEventListener('selectionchange', sync);
  text.addEventListener('keydown', (event) => { if (event.key === 'Escape') bubble.hidden = true; });
  return () => document.removeEventListener('selectionchange', sync);
}
