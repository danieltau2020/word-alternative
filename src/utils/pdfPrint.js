const MM_TO_PX = 96 / 25.4; // 3.7795 px per mm at 96 DPI

/**
 * Wait for all images in an element to finish loading
 */
async function waitForImages(element) {
  const imgs = element.querySelectorAll('img');
  await Promise.all(Array.from(imgs).map((img) =>
    img.complete ? Promise.resolve()
      : new Promise((r) => { img.onload = r; img.onerror = r; })
  ));
}

/**
 * Lays out the HTML in a hidden column at the real text width and packs
 * whole top-level blocks into fixed-height A4 pages.
 */
export function layoutBlocks(html, margins) {
  const contentWidthPx  = (210 - margins.left - margins.right) * MM_TO_PX;
  const contentHeightPx = (297 - margins.top  - margins.bottom) * MM_TO_PX;

  const measure = document.createElement('div');
  measure.setAttribute('style',
    `position:fixed;left:-100000px;top:0;width:${contentWidthPx}px;visibility:hidden;pointer-events:none;`);
  const wrap = document.createElement('div');
  wrap.className = 'tiptap print-content';
  wrap.setAttribute('style', 'width:100%;min-height:0;');
  wrap.innerHTML = html || '';
  measure.appendChild(wrap);
  document.body.appendChild(measure);
  measure.getBoundingClientRect(); // force layout

  const children = Array.from(wrap.children);
  
  // FIX: was "blocks[i + 1]" but blocks doesn't exist yet - should be "children[i + 1]"
  const advances = children.map((b, i) => {
    const top = b.offsetTop;
    const bottom = i + 1 < children.length ? children[i + 1].offsetTop : top + b.offsetHeight;
    return bottom - top;
  });

  // Greedy packing -> assign a page index to every block
  const assigned = [];
  let pageIdx = 0, used = 0, started = false;
  for (let i = 0; i < children.length; i++) {
    const h = advances[i];
    if (started && used + h > contentHeightPx) { pageIdx++; used = 0; }
    assigned[i] = pageIdx;
    used += h;
    started = true;
  }
  const total = children.length ? pageIdx + 1 : 1;

  const blocks = children.map((el, i) => ({
    el, top: el.offsetTop, advance: advances[i], page: assigned[i],
  }));

  return { wrap, blocks, total, contentHeightPx, contentWidthPx };
}

/** Convenience wrapper that measures and cleans up (used by the counter). */
export async function measurePagination(html, margins) {
  const probe = document.createElement('div');
  probe.setAttribute('style', 'position:fixed;left:-100000px;visibility:hidden;');
  probe.innerHTML = html || '';
  document.body.appendChild(probe);
  
  // Wait for images to load before measuring
  await waitForImages(probe);
  
  const { wrap, blocks, total } = layoutBlocks(html, margins);
  document.body.removeChild(wrap);
  document.body.removeChild(probe);
  return { blocks: blocks.map(b => ({ top: b.top, advance: b.advance, page: b.page })), total };
}

/** Map an unscaled content Y offset to a 0-based page index. */
export function pageAtOffset(pag, y) {
  if (!pag || !pag.blocks.length) return 0;
  if (y <= pag.blocks[0].top) return 0;
  let page = 0;
  for (const b of pag.blocks) { if (y >= b.top) page = b.page; else break; }
  return page;
}

/** Build the A4 print pages (called by the Save PDF button). */
export function renderPages({ html, margins, pageNumbers }) {
  const { wrap, blocks, total } = layoutBlocks(html, margins);

  let root = document.getElementById('print-root');
  if (!root) { root = document.createElement('div'); root.id = 'print-root'; document.body.appendChild(root); }
  root.innerHTML = '';

  blocks.forEach((b, idx) => {
    // start a new .print-page whenever this block's page differs from previous
    if (idx === 0 || b.page !== blocks[idx - 1].page) {
      const page = document.createElement('div');
      page.className = 'print-page';
      if (idx === blocks.length - 1) page.style.pageBreakAfter = 'auto';
      const content = document.createElement('div');
      content.className = 'tiptap print-content';
      content.style.padding =
        `${margins.top}mm ${margins.right}mm ${margins.bottom}mm ${margins.left}mm`;
      page.appendChild(content);
      root.appendChild(page);
    }
    const target = root.lastChild.firstChild; // the .print-content of current page
    target.appendChild(b.el.cloneNode(true));
  });

  // Append page numbers as REAL elements (print in every browser)
  if (pageNumbers && pageNumbers.enabled) {
    const pageEls = root.querySelectorAll('.print-page');
    pageEls.forEach((page, idx) => {
      const num = document.createElement('div');
      num.className = 'print-page-number';
      num.textContent = String((pageNumbers.startAt || 1) + idx);
      const [vert, horiz] = String(pageNumbers.position || 'bottom-center').split('-');
      let s = 'position:absolute;left:0;right:0;font-family:Calibri,Arial,sans-serif;font-size:10pt;color:#333;';
      s += vert === 'top' ? 'top:8mm;' : 'bottom:8mm;';
      if (horiz === 'left')       s += `text-align:left;padding-left:${margins.left}mm;`;
      else if (horiz === 'right') s += `text-align:right;padding-right:${margins.right}mm;`;
      else                        s += 'text-align:center;';
      num.setAttribute('style', s);
      page.appendChild(num);
    });
  }

  document.body.removeChild(wrap);
}

/** Async path for the Save PDF button: pre-decode images, then paginate + print. */
export async function paginateAndPrint(opts) {
  try {
    const probe = document.createElement('div');
    probe.setAttribute('style', 'position:fixed;left:-100000px;visibility:hidden;');
    probe.innerHTML = opts.html || '';
    document.body.appendChild(probe);
    
    // Wait for all images to load
    await waitForImages(probe);
    document.body.removeChild(probe);

    // Render paginated pages
    renderPages(opts);
    
    // Small delay to ensure DOM is ready
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Trigger print
    window.print();
  } catch (error) {
    console.error('PDF export error:', error);
    throw error;
  }
}