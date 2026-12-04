const MM_TO_PX = 96 / 25.4;

/**
 * Wait for all images in an element to finish loading
 */
async function waitForImages(element) {
  const imgs = element.querySelectorAll('img');
  console.log(`Waiting for ${imgs.length} images to load...`);
  await Promise.all(Array.from(imgs).map((img) =>
    img.complete ? Promise.resolve()
      : new Promise((r) => { 
          img.onload = r; 
          img.onerror = r;
        })
  ));
  console.log('All images loaded');
}

/**
 * Measure content and split into pages
 */
export async function measureAndPaginate(html, margins) {
  const contentWidthPx = (210 - margins.left - margins.right) * MM_TO_PX;
  const contentHeightPx = (297 - margins.top - margins.bottom) * MM_TO_PX;
  
  console.log(`Content area: ${contentWidthPx.toFixed(1)}px × ${contentHeightPx.toFixed(1)}px`);

  // Create hidden measuring container
  const measure = document.createElement('div');
  measure.style.cssText = `position:fixed;left:-100000px;top:0;width:${contentWidthPx}px;visibility:hidden;pointer-events:none;`;
  
  const wrap = document.createElement('div');
  wrap.className = 'tiptap print-content';
  wrap.style.cssText = 'width:100%;min-height:0;';
  wrap.innerHTML = html || '';
  measure.appendChild(wrap);
  document.body.appendChild(measure);
  
  // Wait for images
  await waitForImages(wrap);
  
  // Force layout
  measure.getBoundingClientRect();

  const children = Array.from(wrap.children);
  console.log(`Found ${children.length} top-level blocks`);

  // Measure each block
  const blocks = children.map((el, i) => {
    const top = el.offsetTop;
    const height = el.offsetHeight;
    const bottom = i + 1 < children.length ? children[i + 1].offsetTop : top + height;
    return {
      el,
      top,
      height,
      advance: bottom - top,
      page: 0 // will be assigned below
    };
  });

  // Greedy page packing
  let currentPage = 0;
  let usedHeight = 0;
  
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    
    // If this block would overflow the current page, start a new page
    if (i > 0 && usedHeight + block.advance > contentHeightPx) {
      currentPage++;
      usedHeight = 0;
      console.log(`Block ${i} starts page ${currentPage} (height: ${block.advance.toFixed(1)}px)`);
    }
    
    block.page = currentPage;
    usedHeight += block.advance;
  }

  const totalPages = currentPage + 1;
  console.log(`Total pages: ${totalPages}`);

  // Clean up
  document.body.removeChild(measure);

  return { blocks, totalPages, contentHeightPx, contentWidthPx };
}

/**
 * Build print-ready pages from paginated blocks
 */
export function buildPrintPages(blocks, margins, pageNumbers) {
  let root = document.getElementById('print-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'print-root';
    document.body.appendChild(root);
  }
  root.innerHTML = '';

  let currentPageEl = null;
  let currentPageContent = null;
  let currentPageIdx = -1;

  blocks.forEach((block) => {
    // Create new page if needed
    if (block.page !== currentPageIdx) {
      currentPageIdx = block.page;
      
      currentPageEl = document.createElement('div');
      currentPageEl.className = 'print-page';
      currentPageEl.style.cssText = 'position:relative;width:210mm;min-height:297mm;background:#fff;page-break-after:always;';
      
      currentPageContent = document.createElement('div');
      currentPageContent.className = 'tiptap print-content';
      currentPageContent.style.cssText = `padding:${margins.top}mm ${margins.right}mm ${margins.bottom}mm ${margins.left}mm;width:100%;`;
      
      currentPageEl.appendChild(currentPageContent);
      root.appendChild(currentPageEl);
    }

    // Clone and append the block
    const clone = block.el.cloneNode(true);
    currentPageContent.appendChild(clone);
  });

  // Add page numbers if enabled
  if (pageNumbers && pageNumbers.enabled) {
    const pageElements = root.querySelectorAll('.print-page');
    pageElements.forEach((pageEl, idx) => {
      const numEl = document.createElement('div');
      numEl.className = 'print-page-number';
      numEl.textContent = String((pageNumbers.startAt || 1) + idx);
      
      const [vert, horiz] = String(pageNumbers.position || 'bottom-center').split('-');
      let styles = 'position:absolute;left:0;right:0;font-family:Calibri,Arial,sans-serif;font-size:10pt;color:#333;';
      styles += vert === 'top' ? 'top:8mm;' : 'bottom:8mm;';
      
      if (horiz === 'left') {
        styles += `text-align:left;padding-left:${margins.left}mm;`;
      } else if (horiz === 'right') {
        styles += `text-align:right;padding-right:${margins.right}mm;`;
      } else {
        styles += 'text-align:center;';
      }
      
      numEl.style.cssText = styles;
      pageEl.appendChild(numEl);
    });
  }

  console.log(`Built ${root.children.length} print pages`);
}

/**
 * Main function for PDF export
 */
export async function paginateAndPrint({ html, margins, pageNumbers }) {
  try {
    console.log('Starting PDF export...');
    
    // Measure and paginate
    const { blocks, totalPages } = await measureAndPaginate(html, margins);
    console.log(`Pagination complete: ${totalPages} pages`);

    // Build print pages
    buildPrintPages(blocks, margins, pageNumbers);

    // Wait for DOM to settle
    await new Promise(resolve => setTimeout(resolve, 200));

    // Trigger print
    console.log('Opening print dialog...');
    window.print();
    
    return true;
  } catch (error) {
    console.error('PDF export failed:', error);
    throw error;
  }
}

/**
 * Quick measurement for page counter (no print pages built)
 */
export async function measurePagination(html, margins) {
  const { blocks, totalPages } = await measureAndPaginate(html, margins);
  return {
    blocks: blocks.map(b => ({ top: b.top, advance: b.advance, page: b.page })),
    total: totalPages
  };
}

/**
 * Map Y offset to page index
 */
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