// ============================================================================
// Form tambah/edit topik (admin): pratinjau ikon & pilihan cepat ikon.
// Dipindah dari inline <script> + onclick agar sesuai Content Security Policy.
// ============================================================================
(function () {
  const input = document.getElementById('icon');
  const preview = document.getElementById('icon-preview');
  if (!input || !preview) return;

  function updateIconPreview(value) {
    const nama = value && value.trim() ? value.trim() : 'lucide:help-circle';
    preview.setAttribute('icon', nama);
  }

  input.addEventListener('input', function () { updateIconPreview(input.value); });

  document.querySelectorAll('[data-icon-pick]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      input.value = btn.dataset.iconPick;
      updateIconPreview(input.value);
    });
  });
})();
