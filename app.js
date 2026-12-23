(() => {
  const main = document.getElementById('contenido');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const medidas = window.DATOS.medidas || {};
  let datos = window.DATOS;
  let filtro = 'Todos';

  /* ---------- Utilidades ---------- */
  // h('p.clase', {attr: valor}, hijos): siempre escribe texto, nunca HTML de la planilla
  function h(sel, attrs, ...hijos) {
    const [tag, ...clases] = sel.split('.');
    const el = document.createElement(tag);
    if (clases.length) el.className = clases.join(' ');
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...hijos.flat().filter(x => x != null && x !== false));
    return el;
  }
  const color = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#3A2417';
  const partes = t => String(t || '').split('|').map(s => s.trim()).filter(Boolean);
  const visibles = () => datos.proyectos
    .filter(p => p.id && p.titulo && !/^no$/i.test(p.visible || ''))
    .sort((a, b) => a.orden - b.orden);

  // Una imagen puede ser un archivo de la carpeta img, una dirección web o un enlace de Drive
  function ruta(v) {
    v = String(v || '').trim();
    const drive = v.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?.*id=)([\w-]+)/);
    if (drive) return 'https://lh3.googleusercontent.com/d/' + drive[1] + '=w2000';
    return /^https:\/\//.test(v) ? v : 'img/' + encodeURIComponent(v);
  }
  function foto(v, alt, sizes, pronto) {
    const src = ruta(v), m = medidas[v];
    const img = h('img', { alt: alt || '', width: m && m[0], height: m && m[1], loading: pronto ? 'eager' : 'lazy', decoding: 'async' });
    if (m) {
      img.sizes = sizes || '100vw';
      img.srcset = `img/chicas/${encodeURIComponent(v)} 800w, ${src} 2000w`;
    }
    img.src = src;
    return img;
  }

  /* ---------- Páginas ---------- */
  function inicio() {
    const p = datos.perfil, lista = visibles();
    const lamas = h('div.lamas', { 'aria-hidden': 'true' });
    const N = 30;
    for (let i = 0; i < N; i++) lamas.append(h('i', { style: { '--n': i } }));
    const deInicio = lista.find(x => x.id === p.proyecto_inicio);
    const hero = h('section.inicio', {},
      foto(p.imagen_inicio, deInicio ? deInicio.titulo : '', '(max-width:46rem) 300vw, 100vw', true),
      lamas,
      h('div.inicio-texto', {},
        h('h1', {}, p.nombre),
        h('p', {}, p.titulo, h('br'), p.ciudad, deInicio && h('br'),
          deInicio && h('a', { href: '#' + deInicio.id }, 'Ver ' + deInicio.titulo))));
    abrirLamas(hero, lamas);

    const grilla = h('ul.grilla');
    const pintar = () => grilla.replaceChildren(...lista
      .filter(x => filtro === 'Todos' || x.categoria === filtro)
      .map(tarjeta));
    const cats = ['Todos', ...new Set(lista.map(x => x.categoria).filter(Boolean))];
    if (!cats.includes(filtro)) filtro = 'Todos';
    const filtros = h('div.filtros', { role: 'group', 'aria-label': 'Filtrar proyectos' }, cats.map(c =>
      h('button', { type: 'button', 'aria-pressed': String(c === filtro), onclick: e => {
        filtro = c;
        filtros.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
        cambiar(pintar);
      } }, c)));
    pintar();

    return [hero,
      h('section.proyectos', { id: 'proyectos' },
        h('div.proyectos-cabeza', {}, h('h2', {}, p.intro_proyectos), filtros), grilla),
      perfil(), contacto()];
  }

  function tarjeta(x) {
    const img = foto(x.portada, '', x.tamano === 'completo' ? '100vw' : '(max-width:46rem) 100vw, 60vw');
    return h('li.' + (['completo', 'grande', 'chico'].includes(x.tamano) ? x.tamano : 'medio'), {},
      h('a.obra', { href: '#' + x.id, style: { '--color': color(x.color) }, onclick: () => { img.style.viewTransitionName = 'foto'; } },
        h('div.marco', {}, img),
        h('div.obra-pie', {},
          h('div', {}, h('h3', {}, x.titulo), h('p', {}, x.resumen)),
          h('p.anio', {}, String(x.anio || '')))));
  }

  function proyecto(x) {
    const lista = visibles(), i = lista.indexOf(x);
    const ant = lista[(i - 1 + lista.length) % lista.length], sig = lista[(i + 1) % lista.length];
    const ficha = [['Lugar', x.lugar], ['Año', x.anio], ['Materia', x.materia], [x.equipo === 'Individual' ? 'Autoría' : 'Equipo', x.equipo]];
    const tapa = foto(x.portada, x.titulo, '100vw', true);
    tapa.style.viewTransitionName = 'foto';
    const laminas = datos.galeria.filter(g => g.proyecto === x.id && g.imagen).sort((a, b) => a.orden - b.orden);
    return [
      h('article', { style: { '--color': color(x.color) } },
        h('header.ficha', {},
          h('h1', {}, x.titulo),
          h('div.ficha-datos', {},
            h('p', {}, x.texto),
            h('dl', {}, ficha.filter(f => f[1]).map(([a, b]) => [h('dt', {}, a), h('dd', {}, String(b))]).flat())),
          h('div.portada', {}, h('button', { type: 'button', 'aria-label': 'Ampliar imagen', onclick: () => ampliar(x.portada, x.titulo) }, tapa))),
        h('div.laminas', {}, laminas.map(g => {
          const an = ['completo', 'grande', 'chico'].includes(g.ancho) ? g.ancho : 'medio';
          return h('figure.lamina.' + an, {},
            h('button', { type: 'button', 'aria-label': 'Ampliar: ' + (g.epigrafe || x.titulo), onclick: () => ampliar(g.imagen, g.epigrafe) },
              foto(g.imagen, g.epigrafe, an === 'completo' ? '100vw' : '(max-width:46rem) 100vw, 60vw')),
            g.epigrafe && h('figcaption', {}, g.epigrafe));
        }))),
      lista.length > 1 && h('nav.sigue', { 'aria-label': 'Otros proyectos' },
        h('a', { href: '#' + ant.id, style: { '--color': color(ant.color) } }, h('span', {}, 'Anterior'), h('strong', {}, ant.titulo)),
        h('a', { href: '#' + sig.id, style: { '--color': color(sig.color) } }, h('span', {}, 'Siguiente'), h('strong', {}, sig.titulo))),
      contacto()];
  }

  function perfil() {
    const p = datos.perfil;
    const lista = (t, v) => partes(v).length ? [h('h3', {}, t), h('ul', {}, partes(v).map(s => h('li', {}, s)))] : [];
    return h('section.perfil', { id: 'perfil' },
      h('h2', {}, p.presentacion),
      h('div', {}, lista('Formación', p.formacion), lista('Herramientas', p.herramientas),
        p.cv && h('a', { href: p.cv, target: '_blank', rel: 'noopener' }, 'Ver currículum en PDF')));
  }

  function contacto() {
    const p = datos.perfil, tel = String(p.whatsapp || '').replace(/\D/g, '');
    return h('section.contacto', { id: 'contacto' },
      h('h2', {}, 'Conversemos'),
      h('div.vias', {},
        p.email && h('a', { href: 'mailto:' + p.email }, p.email),
        tel && h('a', { href: 'https://wa.me/' + tel, target: '_blank', rel: 'noopener' }, 'Escribir por WhatsApp')),
      h('p.pie', {}, p.nombre + ', ' + p.ciudad));
  }

  /* ---------- Lamas ---------- */
  function abrirLamas(hero, caja) {
    const lamas = [...caja.children], N = lamas.length;
    // De arriba hacia abajo: abiertas sobre el edificio, cerradas detrás del nombre
    const cierre = (i, y) => {
      const t = (i + .5) / N, base = t < .5 ? .05 : Math.min(1, .05 + Math.pow((t - .5) / .2, 1.6));
      if (y == null || base === 1) return base;
      return Math.min(1, base + .3 * Math.max(0, Math.abs(t - y) - .12));
    };
    const poner = y => lamas.forEach((l, i) => l.style.setProperty('--c', cierre(i, y).toFixed(3)));
    if (quieto.matches) { poner(); return; }
    const img = hero.querySelector('img');
    const abrir = () => { requestAnimationFrame(() => requestAnimationFrame(() => poner())); setTimeout(() => caja.classList.add('listas'), 2600); };
    if (img.complete) abrir(); else { img.addEventListener('load', abrir, { once: true }); img.addEventListener('error', abrir, { once: true }); }
    // Con el mouse, las lamas se inclinan como si alguien las regulara
    let pedido = 0;
    hero.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || !caja.classList.contains('listas') || pedido) return;
      pedido = requestAnimationFrame(() => { pedido = 0; const r = hero.getBoundingClientRect(); poner((e.clientY - r.top) / r.height); });
    });
    hero.addEventListener('pointerleave', () => caja.classList.contains('listas') && poner());
  }

  /* ---------- Visor ---------- */
  const visor = document.querySelector('.visor'), lienzo = visor.querySelector('.visor-lienzo'), botonZoom = visor.querySelector('[data-visor=zoom]');
  function acercar(si) { lienzo.classList.toggle('cerca', si); botonZoom.textContent = si ? 'Alejar' : 'Acercar'; if (si) { lienzo.scrollLeft = (lienzo.scrollWidth - lienzo.clientWidth) / 2; lienzo.scrollTop = (lienzo.scrollHeight - lienzo.clientHeight) / 2; } }
  function ampliar(v, texto) {
    const img = lienzo.querySelector('img');
    img.src = ruta(v); img.alt = texto || '';
    visor.querySelector('.visor-texto').textContent = texto || '';
    acercar(false); visor.showModal();
  }
  botonZoom.addEventListener('click', () => acercar(!lienzo.classList.contains('cerca')));
  lienzo.addEventListener('dblclick', () => acercar(!lienzo.classList.contains('cerca')));
  visor.querySelector('[data-visor=cerrar]').addEventListener('click', () => visor.close());

  /* ---------- Navegación ---------- */
  const cambiar = f => document.startViewTransition && !quieto.matches ? document.startViewTransition(f) : f();
  let actual = null;
  const lugares = {};
  function mostrar(primera) {
    const r = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    const seccion = ['proyectos', 'perfil', 'contacto'].includes(r) ? r : null;
    const pagina = seccion || !r ? 'inicio' : r;
    if (visor.open) visor.close();
    if (pagina === actual) { irA(seccion); return; }
    if (actual) lugares[actual] = scrollY;
    const volver = pagina === 'inicio' && !seccion && actual ? lugares.inicio || 0 : 0;
    const pintar = () => {
      if (pagina === 'inicio') { document.title = datos.perfil.nombre + ', arquitectura'; main.replaceChildren(...inicio()); }
      else {
        const x = visibles().find(p => p.id === pagina);
        document.title = (x ? x.titulo : 'Proyecto no encontrado') + ', ' + datos.perfil.nombre;
        main.replaceChildren(...(x ? proyecto(x) : [h('section.aviso', {}, h('h1', {}, 'Este proyecto no está publicado'), h('a', { href: '#proyectos' }, 'Ver todos los proyectos'))]).filter(Boolean));
      }
      actual = pagina;
      if (seccion) irA(seccion); else scrollTo(0, volver);
      if (!primera) main.focus({ preventScroll: true });
    };
    primera ? pintar() : cambiar(pintar);
  }
  function irA(id) {
    if (!id) return scrollTo({ top: 0, behavior: quieto.matches ? 'auto' : 'smooth' });
    document.getElementById(id).scrollIntoView({ behavior: 'auto' });
  }
  addEventListener('hashchange', () => mostrar());
  document.querySelector('.saltar').addEventListener('click', e => { e.preventDefault(); main.focus(); });

  /* ---------- Planilla de Google ---------- */
  function csv(t) {
    const filas = [[]]; let c = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const a = t[i];
      if (q) { if (a === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += a; }
      else if (a === '"') q = true;
      else if (a === ',') { filas.at(-1).push(c); c = ''; }
      else if (a === '\n') { filas.at(-1).push(c); c = ''; filas.push([]); }
      else if (a !== '\r') c += a;
    }
    filas.at(-1).push(c);
    const [cab, ...resto] = filas.filter(f => f.some(x => x.trim()));
    return resto.map(f => Object.fromEntries(cab.map((k, i) => [k.trim(), (f[i] || '').trim()])));
  }
  async function leerPlanilla() {
    if (!window.PLANILLA) return;
    const hoja = async n => {
      const r = await fetch(`https://docs.google.com/spreadsheets/d/${window.PLANILLA}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(n)}`);
      if (!r.ok) throw new Error(n + ' ' + r.status);
      return csv(await r.text());
    };
    const [proyectos, galeria, filas] = await Promise.all(['Proyectos', 'Galeria', 'Perfil'].map(hoja));
    if (!proyectos.length || !('titulo' in proyectos[0]) || !filas.length) throw new Error('Planilla sin datos');
    const num = x => ({ ...x, orden: Number(x.orden) || 999 });
    const nuevos = {
      proyectos: proyectos.map(num), galeria: galeria.map(num),
      perfil: { ...window.DATOS.perfil, ...Object.fromEntries(filas.map(f => [f.campo, f.valor])) }
    };
    const antes = JSON.stringify([datos.proyectos.map(String2), datos.galeria.map(String2), datos.perfil]);
    const ahora = JSON.stringify([nuevos.proyectos.map(String2), nuevos.galeria.map(String2), nuevos.perfil]);
    datos = nuevos;
    try { localStorage.setItem('contenido', JSON.stringify({ id: window.PLANILLA, datos: nuevos })); } catch {}
    if (antes !== ahora) { const y = scrollY; actual = null; mostrar(true); scrollTo(0, y); }
  }
  const String2 = o => Object.keys(o).sort().map(k => k + '=' + o[k]).join('|');

  try {
    const g = JSON.parse(localStorage.getItem('contenido'));
    if (g && window.PLANILLA && g.id === window.PLANILLA) datos = g.datos;
  } catch {}
  mostrar(true);
  leerPlanilla().catch(e => console.warn('No se pudo leer la planilla; se muestra la copia guardada.', e));
})();
