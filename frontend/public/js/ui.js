// ============================================================================
// Perilaku UI kecil yang dipakai bersama (pengganti onclick inline, sesuai CSP):
// - [data-dismiss="<id>"]      : menutup elemen dengan id tersebut (notifikasi)
// - [data-toast]              : notifikasi berhasil yang hilang sendiri
// - [data-toggle-password="<id>"] : menampilkan/menyembunyikan kata sandi
// ============================================================================
(function () {
  document.querySelectorAll('[data-dismiss]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const target = document.getElementById(btn.dataset.dismiss);
      if (target) target.remove();
    });
  });

  const TOAST_MS = 4000;
  document.querySelectorAll('[data-toast]').forEach(function (toast) {
    let timer;
    const hide = function () {
      toast.classList.add('opacity-0');
      timer = setTimeout(function () { toast.remove(); }, 300); // Setelah transisi memudar selesai
    };
    const start = function () { timer = setTimeout(hide, TOAST_MS); };
    // Tidak hilang selama kursor di atasnya, agar pesan sempat dibaca
    toast.addEventListener('mouseenter', function () {
      clearTimeout(timer);
      toast.classList.remove('opacity-0');
    });
    toast.addEventListener('mouseleave', start);
    start();

    // Hapus ?success= dari alamat agar pesan tidak muncul lagi saat halaman di-refresh
    const url = new URL(window.location.href);
    url.searchParams.delete('success');
    window.history.replaceState(null, '', url);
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
