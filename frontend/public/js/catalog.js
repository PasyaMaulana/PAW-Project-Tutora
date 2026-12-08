// ============================================================================
// Katalog topik di beranda: tombol "Mulai Bimbingan" membuka AI Tutor
// dengan topik & level yang dipilih pada kartu.
// Dipindah dari inline <script> + onclick agar sesuai Content Security Policy.
// ============================================================================
(function () {
  document.querySelectorAll('[data-start-topic]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const id = btn.dataset.startTopic;
      const pilihan = document.querySelector('input[name="level_' + id + '"]:checked');
      const level = pilihan ? pilihan.value : 'Pemula';
      window.location.href = '/assistant?topic=' + encodeURIComponent(id) + '&level=' + encodeURIComponent(level);
    });
  });
})();
