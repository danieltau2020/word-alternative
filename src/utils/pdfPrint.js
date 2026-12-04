const MM_TO_PX = 96 / 25.4;

async function waitForImages(element) {
  const imgs = element.querySelectorAll('img');
  await Promise.all(Array.from(imgs).map((img) =>
    img.complete ? Promise.resolve()
      : new Promise((r) => { img.onload = r; img.onerror = r; })
  ));
}

export async function measureAndPaginate(html, margins) {
  const contentWidthPx = (210 - margins.left - margins.right) * MM_TO_PX;
  const contentHeightPx = (297 - margins.top - margins.bottom) * MM_TO_PX;

  const measure = document.createElement('div');
  measure.style.cssText = `position:fixed;left:-100000px;top:0;width:${contentWidthPx}px;visibility:hidden;pointer-events:none;`;
  
  const wrap = document.createElement('div');
  wrap.className = 'tiptap print-content';
  wrap.style.cssText = 'width:100%;min-height:0;';
  wrap.innerHTML = html || '';
  measure.appendChild(wrap);
  document.body.appendChild(measure);
  
  await waitForImages(wrap);
  measure.getBoundingClientRect();

  const children = Array.from(wrap.children);
  const blocks = children.map((el, i) => {
    const top = el.offsetTop;
    const height = el.offsetHeight;
    const bottom = i + 1 < children.length ? children[i + 1].offsetTop : top + height;
    return { el, top, height, advance: bottom - top, page: 0 };
  });

  let currentPage = 0;
  let usedHeight = 0;
  
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (i > 0 && usedHeight + block.advance > contentHeightPx) {
      currentPage++;
      usedHeight = 0;
    }
    block.page = currentPage;
    usedHeight += block.advance;
  }

  const totalPages = currentPage + 1;
  document.body.removeChild(measure);

  return { blocks, totalPages, contentHeightPx, contentWidthPx };
}

export function buildPrintPages(blocks, margins, pageNumbers) {
  let root = document.getElementById('print-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'print-root';
    document.body.appendChild(root);
  }
  root.innerHTML = '';
  root.style.display = 'block';

  let currentPageEl = null;
  let currentPageContent = null;
  let currentPageIdx = -1;

  blocks.forEach((block) => {
    if (block.page !== currentPageIdx) {
      currentPageIdx = block.page;
      
      currentPageEl = document.createElement('div');
      currentPageEl.className = 'print-page';
      currentPageEl.style.cssText = `position:relative;width:210mm;min-height:297mm;background:#fff;page-break-after:always;overflow:hidden;`;
      
      currentPageContent = document.createElement('div');
      currentPageContent.className = 'tiptap print-content';
      currentPageContent.style.cssText = `padding:${margins.top}mm ${margins.right}mm ${margins.bottom}mm ${margins.left}mm;width:100%;box-sizing:border-box;`;
      
      currentPageEl.appendChild(currentPageContent);
      root.appendChild(currentPageEl);
    }

    const clone = block.el.cloneNode(true);
    clone.style.cssText = 'break-inside:avoid;page-break-inside:avoid;';
    currentPageContent.appendChild(clone);
  });

  if (pageNumbers && pageNumbers.enabled) {
    const pageElements = root.querySelectorAll('.print-page');
    pageElements.forEach((pageEl, idx) => {
      const numEl = document.createElement('div');
      numEl.className = 'print-page-number';
      numEl.textContent = String((pageNumbers.startAt || 1) + idx);
      
      const [vert, horiz] = String(pageNumbers.position || 'bottom-center').split('-');
      
      let styles = 'position:absolute;';
      styles += 'font-family:Calibri,Arial,sans-serif;';
      styles += 'font-size:11pt;';
      styles += 'font-weight:bold;';
      styles += 'color:#000000;';
      styles += 'z-index:1000;';
      
      if (vert === 'top') {
        styles += 'top:5mm;';
      } else {
        styles += 'bottom:5mm;';
      }
      
      if (horiz === 'left') {
        styles += 'left:10mm;';
        styles += 'text-align:left;';
      } else if (horiz === 'right') {
        styles += 'right:10mm;';
        styles += 'text-align:right;';
      } else {
        styles += 'left:0;right:0;';
        styles += 'text-align:center;';
      }
      
      numEl.style.cssText = styles;
      pageEl.appendChild(numEl);
    });
  }

  console.log(`Built ${root.children.length} print pages`);
  return root.children.length;
}

export async function paginateAndPrint({ html, margins, pageNumbers }) {
  try {
    const { blocks, totalPages } = await measureAndPaginate(html, margins);
    console.log(`Paginated into ${totalPages} pages`);
    
    const pageCount = buildPrintPages(blocks, margins, pageNumbers);
    
    if (pageCount === 0) {
      throw new Error('No pages were built');
    }

    // Wait for DOM to fully render
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Force a reflow
    document.getElementById('print-root').offsetHeight;
    
    console.log('Opening print dialog...');
    window.print();
    return true;
  } catch (error) {
    console.error('PDF export failed:', error);
    throw error;
  }
}

export async function measurePagination(html, margins) {
  const { blocks, totalPages } = await measureAndPaginate(html, margins);
  return {
    blocks: blocks.map(b => ({ top: b.top, advance: b.advance, page: b.page })),
    total: totalPages
  };
}

export function pageAtOffset(pag, y) {
  if (!pag || !pag.blocks.length) return 0;
  if (y <= pag.blocks[0].top) return 0;
  let page = 0;
  for (const b of pag.blocks) {
    if (y >= b.top) page = b.page;
    else break;
  }
  return page;
}