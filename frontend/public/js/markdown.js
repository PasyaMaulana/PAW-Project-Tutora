// ============================================================================
// Tutora Markdown - renderer Markdown sederhana dan aman (escape HTML dulu, cegah XSS)
// Dipakai halaman AI Tutor dan Riwayat Belajar.
// ============================================================================
(function () {
  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
  const HORIZONTAL_RULE = /^\s*([-*_])(\s*\1){2,}\s*$/;
  const HEADING = /^\s*#{1,6}\s+(.+)$/;

  // Format dalam satu baris: kode inline, tebal, miring.
  // Dipanggil SETELAH penanda daftar dibuang, supaya "*   *Analogi:*" tidak salah dibaca sebagai teks miring.
  function inline(text) {
    const codes = [];
    return text
      .replace(/`([^`\n]+)`/g, function (_, code) {
        codes.push('<code class="px-1 py-0.5 rounded bg-slate-200/70 text-[0.85em] font-mono">' + code + '</code>');
        return '\u0001' + (codes.length - 1) + '\u0001';
      })
      .replace(/\*\*(?!\s)([^*\n]+?)\*\*/g, '<strong>$1</strong>')
      .replace(/__(?!\s)([^_\n]+?)__/g, '<strong>$1</strong>')
      .replace(/(^|[^*\w])\*(?![\s*])([^*\n]*?[^\s*])\*(?!\*)/g, '$1<em>$2</em>')
      .replace(/\u0001(\d+)\u0001/g, function (_, i) { return codes[Number(i)]; });
  }

  function renderList(list) {
    const tag = list.ordered ? 'ol' : 'ul';
    const cls = list.ordered ? 'list-decimal' : 'list-disc';
    const nested = list.nested ? ' mt-1' : '';
    const items = list.items.map(function (item) {
      return '<li>' + item.html + (item.child ? renderList(item.child) : '') + '</li>';
    });
    const start = list.ordered && list.start !== 1 ? ' start="' + list.start + '"' : '';
    return '<' + tag + start + ' class="' + cls + ' pl-5 space-y-1' + nested + '">' + items.join('') + '</' + tag + '>';
  }

  // Memproses teks per baris: paragraf, judul, garis, blok kode, dan daftar bertingkat.
  // Baris kosong di antara item daftar TIDAK memutus daftar, sehingga penomoran tetap 1, 2, 3.
  function renderLines(text) {
    const out = [];
    let paragraph = [];
    let stack = []; // daftar yang sedang terbuka, dari luar ke dalam: { indent, ordered, items, nested }

    function flushParagraph() {
      if (paragraph.length) out.push('<p>' + paragraph.join('<br>') + '</p>');
      paragraph = [];
    }
    function flushList() {
      if (stack.length) out.push(renderList(stack[0]));
      stack = [];
    }
    function lastItem() {
      const top = stack[stack.length - 1];
      return top.items[top.items.length - 1];
    }

    text.split('\n').forEach(function (line) {
      const listMatch = line.match(LIST_ITEM);

      if (!line.trim()) {
        flushParagraph(); // daftar dibiarkan terbuka; ditutup jika baris berikutnya bukan bagian daftar
      } else if (/^\s*\u0000\d+\u0000\s*$/.test(line)) {
        flushParagraph();
        flushList();
        out.push(line.trim());
      } else if (HORIZONTAL_RULE.test(line)) {
        flushParagraph();
        flushList();
        out.push('<hr class="my-3 border-slate-200">');
      } else if (listMatch) {
        flushParagraph();
        const indent = listMatch[1].replace(/\t/g, '    ').length;
        const ordered = /\d/.test(listMatch[2]);
        const start = ordered ? parseInt(listMatch[2], 10) : 1;

        // Tutup daftar yang lebih menjorok dari item ini
        while (stack.length > 1 && stack[stack.length - 1].indent > indent) stack.pop();

        const top = stack[stack.length - 1];
        if (!top) {
          stack.push({ indent: indent, ordered: ordered, start: start, items: [] });
        } else if (indent > top.indent && top.items.length) {
          // Item lebih menjorok -> sub-daftar di dalam item sebelumnya
          const child = { indent: indent, ordered: ordered, start: start, items: [], nested: true };
          lastItem().child = child;
          stack.push(child);
        } else if (top.ordered !== ordered && stack.length === 1) {
          flushList();
          stack.push({ indent: indent, ordered: ordered, start: start, items: [] });
        }
        stack[stack.length - 1].items.push({ html: inline(listMatch[3]), child: null });
      } else if (stack.length && /^\s{2,}\S/.test(line)) {
        // Baris lanjutan (menjorok) milik item daftar terakhir
        lastItem().html += '<br>' + inline(line.trim());
      } else {
        flushList();
        const heading = line.match(HEADING);
        if (heading) {
          flushParagraph();
          out.push('<p><strong class="block text-slate-900">' + inline(heading[1]) + '</strong></p>');
        } else {
          paragraph.push(inline(line));
        }
      }
    });

    flushParagraph();
    flushList();
    return out.join('');
  }

  // Mendukung: blok kode, kode inline, tebal, miring, judul, garis pemisah, daftar (bertingkat), paragraf
  function render(text) {
    const codeBlocks = [];
    const html = escapeHtml(String(text).replace(/\r\n?/g, '\n')).replace(/```[\w-]*\n?([\s\S]*?)```/g, function (_, code) {
      codeBlocks.push('<pre class="my-2 p-3 rounded-lg bg-tutoraDark text-slate-100 text-xs font-mono overflow-x-auto"><code>' + code.trim() + '</code></pre>');
      return '\n\n\u0000' + (codeBlocks.length - 1) + '\u0000\n\n';
    });

    return renderLines(html).replace(/\u0000(\d+)\u0000/g, function (_, i) { return codeBlocks[Number(i)]; });
  }

  window.TutoraMarkdown = { render: render, escapeHtml: escapeHtml };
})();
