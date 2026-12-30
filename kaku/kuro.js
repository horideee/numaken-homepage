// 黒い画面。えらんだほうを、この端末におぼえておく。白くちらつかないよう、画面が出る前に読む
const kuro = {
  get on() { try { return localStorage.getItem('kuro') === '1'; } catch { return document.documentElement.classList.contains('kuro'); } },
  show(on) {
    document.documentElement.classList.toggle('kuro', on);
    document.querySelector('meta[name=theme-color]').content = on ? '#0b0b0b' : '#ffffff';
    const b = document.getElementById('b-kuro'); if (b) { b.textContent = on ? '白' : '黒'; b.setAttribute('aria-label', on ? '画面を白くする' : '画面を黒くする'); }
  },
  turn() { const on = !document.documentElement.classList.contains('kuro'); try { localStorage.setItem('kuro', on ? '1' : '0'); } catch {} kuro.show(on); },
};
kuro.show(kuro.on);
