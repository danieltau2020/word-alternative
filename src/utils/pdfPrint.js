const MM_TO_PX = 96 / 25.4;

async function waitForImages(element) {
  const imgs = element.querySelectorAll('img');
  await Promise.all(Array.from(imgs).map((img) =>
    img.complete ? Promise.resolve()
      : new Promise((r) => { img.onload = r; img.onerror = r; })
  ));
}

export async function measureAndPaginate(html, margins) {
  const contentWidthPx  = (210 - margins.left - margins.right) * MM_TO_PX;
  const contentHeightPx = (297 - margins.top  - margins.bottom) * MM_TO_PX;

  const measure = document.createElement('div');
  measure.style.cssText =
    `position:fixed;left:-100000px;top:0;width:${contentWidthPx}px;visibility:hidden;pointer-events:none;`;
  const wrap = document.createElement('div');
  wrap.className = 'tiptap';
  wrap.style.cssText = 'width:100%;min-height:0;';
  wrap.innerHTML = html || '';
  measure.appendChild(wrap);
  document.body.appendChild(measure);

  await waitForImages(wrap);
  measure.getBoundingClientRect();

  const children = Array.from(wrap.children);
  const blocks = children.map((el, i) => {
    const top = el.offsetTop;
    const bottom = i + 1 < children.length ? children[i + 1].offsetTop : top + el.offsetHeight;
    return { el, top, advance: bottom - top, page: 0 };
  });

  let page = 0, used = 0;
  for (let i = 0; i < blocks.length; i++) {
    if (i > 0 && used + blocks[i].advance > contentHeightPx) { page++; used = 0; }
    blocks[i].page = page;
    used += blocks[i].advance;
  }

  document.body.removeChild(measure);
  return { blocks, totalPages: page + 1 };
}

export function buildPrintPages(blocks, margins, pageNumbers) {
  let root = document.getElementById('print-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'print-root';
    document.body.appendChild(root);
  }
  root.innerHTML = '';

  let curPage = null, curContent = null, curIdx = -1;

  blocks.forEach((block) => {
    if (block.page !== curIdx) {
      curIdx = block.page;
      curPage = document.createElement('div');
      // INLINE styles so no stylesheet can blank them out
      curPage.style.cssText =
        'position:relative;width:210mm;min-height:297mm;background:#fff;' +
        'page-break-after:always;break-after:page;overflow:visible;';
      curContent = document.createElement('div');
      curContent.className = 'tiptap';
      curContent.style.cssText =
        `width:100%;min-height:0;box-sizing:border-box;` +
        `padding:${margins.top}mm ${margins.right}mm ${margins.bottom}mm ${margins.left}mm;`;
      curPage.appendChild(curContent);
      root.appendChild(curPage);
    }
    const clone = block.el.cloneNode(true);
    clone.querySelectorAll('img').forEach((img) => {
      img.style.cssText += 'max-width:100%;height:auto;display:block;';
    });
    curContent.appendChild(clone);
  });

  if (pageNumbers && pageNumbers.enabled) {
    root.querySelectorAll('div').forEach((pageEl, idx) => {
      if (pageEl.style.width !== '210mm') return; // only .print-page elements
      const num = document.createElement('div');
      num.textContent = String((pageNumbers.startAt || 1) + idx);
      const [vert, horiz] = String(pageNumbers.position || 'bottom-center').split('-');
      let s = 'position:absolute;font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#000;';
      s += vert === 'top' ? 'top:6mm;' : 'bottom:6mm;';
      if (horiz === 'left')  s += 'left:0;text-align:left;padding-left:' + margins.left + 'mm;';
      else if (horiz === 'right') s += 'right:0;text-align:right;padding-right:' + margins.right + 'mm;';
      else s += 'left:0;right:0;text-align:center;';
      num.style.cssText = s;
      pageEl.appendChild(num);
    });
  }
}

export async function paginateAndPrint({ html, margins, pageNumbers }) {
  const { blocks } = await measureAndPaginate(html, margins);
  buildPrintPages(blocks, margins, pageNumbers);
  await new Promise((r) => setTimeout(r, 150));
  window.print();
}

export async function measurePagination(html, margins) {
  const { blocks, totalPages } = await measureAndPaginate(html, margins);
  return { blocks: blocks.map((b) => ({ top: b.top, advance: b.advance, page: b.page })), total: totalPages };
}

export function pageAtOffset(pag, y) {
  if (!pag || !pag.blocks.length) return 0;
  if (y <= pag.blocks[0].top) return 0;
  let page = 0;
  for (const b of pag.blocks) { if (y >= b.top) page = b.page; else break; }
  return page;
}