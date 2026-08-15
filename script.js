/* ============================================================
   FARMACIA DEL DOCTOR AHORRO
   ------------------------------------------------------------
   Esta pagina web simula el circuito completo de una compra online:
   1. Traemos los productos desde un archivo JSON con fetch
   2. Los mostramos en pantalla armando el HTML con JavaScript
   3. El usuario arma su carrito agregando productos
   4. Al finalizar, confirmamos la compra y descontamos stock

   Usamos dos librerías externas para reemplazar los cuadros
   de dialogo nativos (alert, confirm):
   - SweetAlert2: para la confirmacion de compra
   - Toastify: para los avisos rapidos ("agregado al carrito")
   ============================================================ */

// Guardamos acá los productos que vienen del JSON,
// y el carrito que va armando el usuario.
let productos = [];
let carrito = [];
let categoriaActual = 'todas';

// Referencias a los elementos del HTML que vamos a usar seguido
const catalogoEl = document.getElementById('catalogo');
const listaCarritoEl = document.getElementById('listaCarrito');
const totalCarritoEl = document.getElementById('totalCarrito');
const contadorCarritoEl = document.getElementById('contadorCarrito');
const btnFinalizarCompra = document.getElementById('btnFinalizarCompra');
const panelCarrito = document.getElementById('panelCarrito');
const fondoOscuro = document.getElementById('fondoOscuro');

/* ============================================================
   1. TRAER LOS PRODUCTOS CON FETCH
   ============================================================ */
function cargarProductos() {
    fetch('productos.json')
        .then(respuesta => respuesta.json())
        .then(datos => {
            productos = datos;
            renderizarCatalogo();
        })
        .catch(() => {
            // Si falla el fetch, avisamos con Toastify en vez de un alert
            mostrarAviso('No pudimos cargar los productos, che. Recargá la pagina.', 'error');
        });
}

/* ============================================================
   2. DIBUJAR EL CATALOGO EN PANTALLA
   ============================================================ */
function renderizarCatalogo() {
    // Filtramos por categoria usando el array de productos
    const productosAMostrar = categoriaActual === 'todas'
        ? productos
        : productos.filter(producto => producto.categoria === categoriaActual);

    // Si no hay productos para esa categoria, avisamos
    if (productosAMostrar.length === 0) {
        catalogoEl.innerHTML = '<p class="catalogo__cargando">No hay productos en esta categoria.</p>';
        return;
    }

    // Armamos el HTML de cada tarjeta con template literals
    // y las unimos todas en un solo string
    const tarjetasHTML = productosAMostrar.map(producto => {
        const sinStock = producto.stock === 0;

        return `
            <article class="tarjeta">
                <span class="tarjeta__emoji">${producto.emoji}</span>
                <p class="tarjeta__categoria">${producto.categoria}</p>
                <h3 class="tarjeta__nombre">${producto.nombre}</h3>
                <p class="tarjeta__precio">$${producto.precio.toLocaleString('es-AR')}</p>
                <p class="tarjeta__stock ${sinStock ? 'tarjeta__stock--sin-stock' : ''}">
                    ${sinStock ? 'Sin stock' : producto.stock + ' unidades disponibles'}
                </p>
                <button
                    class="tarjeta__boton"
                    data-id="${producto.id}"
                    ${sinStock ? 'disabled' : ''}
                >
                    ${sinStock ? 'Sin stock' : 'Agregar al carrito'}
                </button>
            </article>
        `;
    }).join('');

    catalogoEl.innerHTML = tarjetasHTML;
}

/* ============================================================
   3. FILTRO POR CATEGORIA
   ============================================================ */
document.getElementById('selectCategoria').addEventListener('change', (evento) => {
    categoriaActual = evento.target.value;
    renderizarCatalogo();
});

/* ============================================================
   4. AGREGAR PRODUCTOS AL CARRITO
   ------------------------------------------------------------
   Usamos delegacion de eventos: en vez de poner un listener
   en cada boton, escuchamos los clicks en todo el catalogo
   y revisamos si lo que se clickeo fue un boton "Agregar"
   ============================================================ */
catalogoEl.addEventListener('click', (evento) => {
    if (!evento.target.classList.contains('tarjeta__boton')) return;

    const idProducto = Number(evento.target.dataset.id);
    agregarAlCarrito(idProducto);
});

function agregarAlCarrito(idProducto) {
    const producto = productos.find(p => p.id === idProducto);
    if (!producto || producto.stock === 0) return;

    // Fijamos si el producto ya estaba en el carrito
    const itemExistente = carrito.find(item => item.id === idProducto);

    if (itemExistente) {
        // No dejamos agregar mas de lo que hay en stock
        if (itemExistente.cantidad >= producto.stock) {
            mostrarAviso('No hay mas stock de ese producto, posta.', 'error');
            return;
        }
        itemExistente.cantidad++;
    } else {
        carrito.push({
            id: producto.id,
            nombre: producto.nombre,
            precio: producto.precio,
            cantidad: 1
        });
    }

    mostrarAviso(`${producto.nombre} sumado al carrito`, 'exito');
    renderizarCarrito();
}

/* ============================================================
   5. DIBUJAR EL CARRITO
   ============================================================ */
function renderizarCarrito() {
    // Si el carrito esta vacio, mostramos el mensaje y listo
    if (carrito.length === 0) {
        listaCarritoEl.innerHTML = '<p class="panel-carrito__vacio">Todavia no agregaste nada, che.</p>';
        totalCarritoEl.textContent = '$0';
        contadorCarritoEl.textContent = '0';
        btnFinalizarCompra.disabled = true;
        return;
    }

    // Armamos el HTML de cada item del carrito
    const itemsHTML = carrito.map(item => `
        <div class="item-carrito">
            <div>
                <p class="item-carrito__nombre">${item.nombre}</p>
                <p class="item-carrito__detalle">
                    ${item.cantidad} x $${item.precio.toLocaleString('es-AR')}
                </p>
            </div>
            <button class="item-carrito__quitar" data-id="${item.id}">Quitar</button>
        </div>
    `).join('');

    listaCarritoEl.innerHTML = itemsHTML;

    // Calculamos el total sumando precio x cantidad de cada item
    const total = carrito.reduce((acumulado, item) => acumulado + (item.precio * item.cantidad), 0);
    totalCarritoEl.textContent = `$${total.toLocaleString('es-AR')}`;

    // Contamos cuantas unidades hay en total (no cuantos productos distintos)
    const cantidadTotal = carrito.reduce((acumulado, item) => acumulado + item.cantidad, 0);
    contadorCarritoEl.textContent = cantidadTotal;

    btnFinalizarCompra.disabled = false;
}

// Delegacion de eventos para el boton "Quitar" de cada item
listaCarritoEl.addEventListener('click', (evento) => {
    if (!evento.target.classList.contains('item-carrito__quitar')) return;

    const idProducto = Number(evento.target.dataset.id);
    carrito = carrito.filter(item => item.id !== idProducto);
    renderizarCarrito();
});

/* ============================================================
   6. ABRIR Y CERRAR EL PANEL DEL CARRITO
   ============================================================ */
document.getElementById('btnAbrirCarrito').addEventListener('click', () => {
    panelCarrito.classList.add('panel-carrito--abierto');
    fondoOscuro.classList.add('fondo-oscuro--visible');
});

function cerrarCarrito() {
    panelCarrito.classList.remove('panel-carrito--abierto');
    fondoOscuro.classList.remove('fondo-oscuro--visible');
}

document.getElementById('btnCerrarCarrito').addEventListener('click', cerrarCarrito);
fondoOscuro.addEventListener('click', cerrarCarrito);

/* ============================================================
   7. FINALIZAR COMPRA
   ------------------------------------------------------------
   Acá reemplazamos el "confirm()" nativo por SweetAlert2,
   que es mucho mas prolijo y no bloquea la pagina de forma fea
   ============================================================ */
btnFinalizarCompra.addEventListener('click', () => {
    const total = carrito.reduce((acumulado, item) => acumulado + (item.precio * item.cantidad), 0);

    Swal.fire({
        title: '¿Confirmás la compra?',
        text: `El total es $${total.toLocaleString('es-AR')}. Una vez confirmado no hay vuelta atrás.`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Dale, confirmar',
        cancelButtonText: 'Todavia no',
        confirmButtonColor: '#1F7A5C',
        cancelButtonColor: '#D64550'
    }).then((resultado) => {
        if (resultado.isConfirmed) {
            procesarCompra();
        }
    });
});

function procesarCompra() {
    // Descontamos el stock de cada producto comprado
    carrito.forEach(item => {
        const producto = productos.find(p => p.id === item.id);
        producto.stock -= item.cantidad;
    });

    // Generamos un numero de pedido simple para que se sienta real
    const numeroPedido = Math.floor(Math.random() * 9000) + 1000;

    // Vaciamos el carrito y actualizamos todo en pantalla
    carrito = [];
    renderizarCarrito();
    renderizarCatalogo();
    cerrarCarrito();

    Swal.fire({
        title: '¡Compra confirmada!',
        text: `Tu pedido N° ${numeroPedido} ya está en preparación. Gracias por elegirnos.`,
        icon: 'success',
        confirmButtonColor: '#1F7A5C'
    });
}

/* ============================================================
   8. FUNCION PARA MOSTRAR AVISOS CON TOASTIFY
   ------------------------------------------------------------
   La usamos en vez de console.log o alert para avisar cosas
   cortas, como "agregado al carrito" o "sin stock"
   ============================================================ */
function mostrarAviso(mensaje, tipo) {
    const colorFondo = tipo === 'error' ? '#D64550' : '#1F7A5C';

    Toastify({
        text: mensaje,
        duration: 2500,
        gravity: 'top',
        position: 'right',
        backgroundColor: colorFondo,
        stopOnFocus: true
    }).showToast();
}

/* ============================================================
   ARRANCAMOS LA APP
   ============================================================ */
cargarProductos();
