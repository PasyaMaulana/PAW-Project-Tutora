// ============================================================================
// Perilaku UI kecil yang dipakai bersama (pengganti onclick inline, sesuai CSP):
// - [data-dismiss="<id>"]      : menutup elemen dengan id tersebut (notifikasi)
// - [data-toggle-password="<id>"] : menampilkan/menyembunyikan kata sandi
// ============================================================================
(function () {
  document.querySelectorAll('[data-dismiss]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const target = document.getElementById(btn.dataset.dismiss);
      if (target) target.remove();
    });
  });

  document.querySelectorAll('[data-toggle-password]').forEach(function (btn) {
    const input = document.getElementById(btn.dataset.togglePassword);
    const icon = btn.querySelector('iconify-icon');
    if (!input) return;
    btn.addEventListener('click', function () {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      if (icon) icon.setAttribute('icon', show ? 'lucide:eye-off' : 'lucide:eye');
      btn.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
      input.focus();
    });
  });
})();
