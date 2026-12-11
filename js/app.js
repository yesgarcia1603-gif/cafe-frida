// ============================================================
// Frida Cafe — app.js
// Filtros del menú, buscador y pedido (carrito).
// Sin librerías externas. El pedido se guarda en localStorage.
// Los nombres y precios son los de la maqueta, tal como están
// escritos en ella (Expresso, Moffin, Donnas…).
// ============================================================

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// ---------- Menú móvil ----------
const btnMenuMovil = $('#btnMenuMovil');
const navLinks = $('#navLinks');
btnMenuMovil.addEventListener('click', () => {
  const abierto = navLinks.classList.toggle('abierto');
  btnMenuMovil.setAttribute('aria-expanded', abierto);
});
navLinks.addEventListener('click', (e) => {
  if (e.target.tagName === 'A') navLinks.classList.remove('abierto');
});

// ---------- Filtros + buscador ----------
let filtroActual = 'todos';
const tarjetas = [...$$('.tarjeta')];
const resultado = $('#menuResultado');

function nombreDe(t) {
  const el = t.querySelector('.item-nombre');
  return el ? el.textContent.toLowerCase() : '';
}

function aplicarFiltros() {
  const texto = $('#buscador').value.trim().toLowerCase();
  let visibles = 0;

  tarjetas.forEach((t) => {
    const porCategoria = filtroActual === 'todos' || t.dataset.categoria === filtroActual;
    const porTexto = !texto || t.dataset.nombre.includes(texto) || nombreDe(t).includes(texto);
    const visible = porCategoria && porTexto;
    t.style.display = visible ? '' : 'none';
    if (visible) visibles++;
  });

  // Ocultar la columna o la caja de postres si no le queda nada visible
  $$('.columna').forEach((col) => {
    col.style.display = [...col.querySelectorAll('.tarjeta')].some((t) => t.style.display !== 'none') ? '' : 'none';
  });
  const postresBox = $('.postres-box');
  if (postresBox) {
    postresBox.style.display = [...postresBox.querySelectorAll('.tarjeta')].some((t) => t.style.display !== 'none') ? '' : 'none';
  }

  resultado.textContent = visibles === 0
    ? 'No encontramos eso en el menú. Prueba con “latte”, “mocha” o “moffin”.'
    : `${visibles} producto${visibles === 1 ? '' : 's'} en el menú.`;
}

$$('.filtro').forEach((btn) => {
  btn.addEventListener('click', () => {
    $$('.filtro').forEach((b) => b.classList.remove('activo'));
    btn.classList.add('activo');
    filtroActual = btn.dataset.filtro;
    aplicarFiltros();
  });
});
$('#buscador').addEventListener('input', aplicarFiltros);
aplicarFiltros();

// ---------- Pedido (carrito) ----------
const CLAVE = 'frida-cafe-pedido';
let pedido = [];
try { pedido = JSON.parse(localStorage.getItem(CLAVE)) || []; } catch { pedido = []; }

const carrito = $('#carrito');
const fondo = $('#carritoFondo');
const lista = $('#carritoLista');
const totalEl = $('#carritoTotal');
const countEl = $('#carritoCount');
const vacioEl = $('#carritoVacio');
const toast = $('#toast');
let toastTimer;

function dinero(n) { return `$${n.toFixed(0)}`; }

function mostrarToast(mensaje) {
  toast.textContent = mensaje;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2200);
}

function guardar() {
  localStorage.setItem(CLAVE, JSON.stringify(pedido));
}

function renderPedido() {
  const cantidadTotal = pedido.reduce((s, i) => s + i.cantidad, 0);
  const total = pedido.reduce((s, i) => s + i.cantidad * i.precio, 0);
  countEl.textContent = cantidadTotal;
  totalEl.textContent = dinero(total);
  vacioEl.style.display = pedido.length ? 'none' : '';

  lista.innerHTML = '';
  pedido.forEach((item, i) => {
    const li = document.createElement('li');
    li.className = 'carrito-item';
    li.innerHTML = `
      <strong>${item.nombre}</strong>
      <span class="item-precio">${dinero(item.precio)} c/u · ${dinero(item.precio * item.cantidad)}</span>
      <span class="cantidad">
        <button type="button" data-accion="menos" aria-label="Quitar uno">−</button>
        <span>${item.cantidad}</span>
        <button type="button" data-accion="mas" aria-label="Agregar uno">+</button>
      </span>`;
    li.querySelector('[data-accion="menos"]').addEventListener('click', () => {
      item.cantidad--;
      if (item.cantidad <= 0) pedido.splice(i, 1);
      guardar(); renderPedido();
    });
    li.querySelector('[data-accion="mas"]').addEventListener('click', () => {
      item.cantidad++;
      guardar(); renderPedido();
    });
    lista.appendChild(li);
  });
}

function abrirCarrito() { carrito.hidden = false; fondo.hidden = false; }
function cerrarCarrito() { carrito.hidden = true; fondo.hidden = true; }

$('#btnCarrito').addEventListener('click', abrirCarrito);
$('#btnCerrarCarrito').addEventListener('click', cerrarCarrito);
fondo.addEventListener('click', cerrarCarrito);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarCarrito(); });

// Agregar desde el menú
$$('.btn-agregar').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tarjeta = btn.closest('.tarjeta');
    const nombre = tarjeta.querySelector('.item-nombre').textContent;
    const precio = parseFloat(tarjeta.dataset.precio);
    const existente = pedido.find((i) => i.nombre === nombre);
    if (existente) existente.cantidad++;
    else pedido.push({ nombre, precio, cantidad: 1 });
    guardar(); renderPedido();
    mostrarToast(`${nombre} agregado a tu pedido ✓`);
  });
});

// Confirmar pedido
$('#formPedido').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!pedido.length) { mostrarToast('Tu pedido está vacío. Agrega algo del menú.'); return; }
  const nombre = $('#nombrePedido').value.trim();
  const hora = $('#horaPedido').value;
  const temperatura = document.querySelector('input[name="temperatura"]:checked').value;
  const total = pedido.reduce((s, i) => s + i.cantidad * i.precio, 0);
  const folio = 'FR-' + Math.floor(1000 + Math.random() * 9000);
  $('#confirmacionTexto').textContent =
    `Gracias, ${nombre}. Tu pedido ${folio} (${dinero(total)}, ${temperatura.toLowerCase()}) estará listo para recoger a las ${hora} en 1530 Homestead, Garland, TX.`;
  $('#formPedido').hidden = true;
  $('#carritoConfirmacion').hidden = false;
  pedido = [];
  guardar(); renderPedido();
});

$('#btnNuevoPedido').addEventListener('click', () => {
  $('#formPedido').hidden = false;
  $('#carritoConfirmacion').hidden = true;
  $('#formPedido').reset();
  cerrarCarrito();
});

renderPedido();
