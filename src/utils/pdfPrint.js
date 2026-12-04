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

export function buildPrintHtml(blocks, margins, pageNumbers) {
  let pagesHtml = '';
  let currentPageIdx = -1;

  blocks.forEach((block) => {
    if (block.page !== currentPageIdx) {
      if (currentPageIdx !== -1) {
        pagesHtml += `</div>`; // close content
        pagesHtml += buildPageNumberHtml(currentPageIdx, margins, pageNumbers);
        pagesHtml += `</div>`; // close page
      }
      currentPageIdx = block.page;
      pagesHtml += `<div class="print-page">`;
      pagesHtml += `<div class="print-content" style="padding:${margins.top}mm ${margins.right}mm ${margins.bottom}mm ${margins.left}mm;">`;
    }
    pagesHtml += block.el.outerHTML;
  });

  if (currentPageIdx !== -1) {
    pagesHtml += `</div>`;
    pagesHtml += buildPageNumberHtml(currentPageIdx, margins, pageNumbers);
    pagesHtml += `</div>`;
  }

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Document</title>
  <style>
    @page { size: A4; margin: 0; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      background: #fff;
      margin: 0;
      padding: 0;
      font-family: Calibri, Arial, sans-serif;
    }
    .print-page {
      position: relative;
      width: 210mm;
      min-height: 297mm;
      background: #fff;
      page-break-after: always;
      page-break-inside: avoid;
      overflow: hidden;
    }
    .print-page:last-child { page-break-after: auto; }
    .print-content { width: 100%; }
    .print-content p { margin-bottom: 1em; }
    .print-content h1 { font-size: 1.5em; font-weight: bold; margin-bottom: 0.5em; }
    .print-content h2 { font-size: 1.25em; font-weight: bold; margin-bottom: 0.5em; }
    .print-content h3 { font-size: 1.1em; font-weight: bold; margin-bottom: 0.5em; }
    .print-content ul { list-style: disc; padding-left: 1.5em; margin-bottom: 1em; }
    .print-content ol { list-style: decimal; padding-left: 1.5em; margin-bottom: 1em; }
    .print-content blockquote { border-left: 3px solid #ccc; padding-left: 1em; font-style: italic; margin-bottom: 1em; }
    .print-content table { border-collapse: collapse; width: 100%; margin-bottom: 1em; }
    .print-content th, .print-content td { border: 1px solid #ccc; padding: 0.5em; }
    .print-content th { background: #f0f0f0; font-weight: bold; }
    .print-content img { max-width: 100%; height: auto; display: block; margin-bottom: 1em; }
    .print-content mark { background: #ff0; }
    .print-content pre { background: #f5f5f5; padding: 1em; overflow-x: auto; margin-bottom: 1em; }
    .print-content code { font-family: monospace; background: #f5f5f5; padding: 0.2em 0.4em; }
    .print-page-number {
      position: absolute;
      font-family: Calibri, Arial, sans-serif;
      font-size: 11pt;
      font-weight: bold;
      color: #000;
    }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
${pagesHtml}
</body>
</html>`;
}

function buildPageNumberHtml(pageIdx, margins, pageNumbers) {
  if (!pageNumbers || !pageNumbers.enabled) return '';

  const num = (pageNumbers.startAt || 1) + pageIdx;
  const [vert, horiz] = String(pageNumbers.position || 'bottom-center').split('-');

  let styles = '';
  if (vert === 'top') {
    styles += 'top: 5mm;';
  } else {
    styles += 'bottom: 5mm;';
  }

  if (horiz === 'left') {
    styles += 'left: 10mm; text-align: left;';
  } else if (horiz === 'right') {
    styles += 'right: 10mm; text-align: right;';
  } else {
    styles += 'left: 0; right: 0; text-align: center;';
  }

  return `<div class="print-page-number" style="${styles}">${num}</div>`;
}

/**
 * Main function: opens a new window with paginated content, triggers print,
 * and AUTO-CLOSES the window as soon as the print dialog is dismissed.
 */
export async function paginateAndPrint({ html, margins, pageNumbers }) {
  try {
    console.log('Starting PDF export...');

    const { blocks, totalPages } = await measureAndPaginate(html, margins);
    console.log(`Paginated into ${totalPages} pages`);

    if (totalPages === 0) {
      throw new Error('No content to print');
    }

    const printHtml = buildPrintHtml(blocks, margins, pageNumbers);
    console.log('Built print HTML');

    const printWindow = window.open('', '_blank', 'width=800,height=600');
    if (!printWindow) {
      throw new Error('Popup blocked. Please allow popups for this site.');
    }

    printWindow.document.write(printHtml);
    printWindow.document.close();

    await new Promise(resolve => {
      printWindow.onload = resolve;
      setTimeout(resolve, 500); // fallback
    });

    const imgs = printWindow.document.querySelectorAll('img');
    await Promise.all(Array.from(imgs).map((img) =>
      img.complete ? Promise.resolve()
        : new Promise((r) => { img.onload = r; img.onerror = r; })
    ));

    await new Promise(resolve => setTimeout(resolve, 300));

    // ---- AUTO-CLOSE the print window when the dialog is dismissed ----
    let closed = false;
    const closeWindow = () => {
      if (closed) return;
      closed = true;
      if (!printWindow.closed) {
        try { printWindow.close(); } catch (e) { /* ignore */ }
      }
    };

    // Method 1: afterprint — fires in Chrome, Edge, Firefox, Safari
    printWindow.addEventListener('afterprint', closeWindow, { once: true });

    // Method 2: matchMedia('print') change — modern & very reliable
    try {
      const mq = printWindow.matchMedia('print');
      const mqHandler = (e) => {
        if (!e.matches) {           // print state ended -> dialog closed
          closeWindow();
          mq.removeEventListener('change', mqHandler);
        }
      };
      mq.addEventListener('change', mqHandler);
    } catch (e) { /* ignore */ }

    // Method 3: focus fallback — if the window regains focus after the
    // dialog blurred it, and the above didn't fire, close it.
    let hadBlur = false;
    printWindow.addEventListener('blur', () => { hadBlur = true; });
    printWindow.addEventListener('focus', () => {
      if (hadBlur && !closed) {
        setTimeout(closeWindow, 250); // give afterprint priority
      }
    });

    console.log('Opening print dialog...');
    printWindow.print();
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