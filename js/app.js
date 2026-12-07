const SUPABASE_URL = "https://iyzpiwhnzpcovbfzyplb.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml5enBpd2huenBjb3ZiZnp5cGxiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5OTExNTQsImV4cCI6MjExMTU2NzE1NH0.G8XSFwigDScB18zrp3U7iJR89owPsKzmU2IAAxGA61o";

const { createClient } = window.supabase;
const clienteDB = createClient(SUPABASE_URL, SUPABASE_KEY);

const TABLA_NOMBRE = "ana_lopez";
const BUCKET_NAME= "archivos_digitales";

const form = document.getElementById("formDocumento");
const contenedorFormulario = document.getElementById("contenedorFormulario");
const tituloFormulario = document.getElementById("tituloFormulario");
const btnAbrirFormulario = document.getElementById("btnAbrirFormulario");
const btnCerrarFormX = document.getElementById("btnCerrarFormX");
const btnCerrarSesion = document.getElementById("btnCerrarSesion");
const idDoc = document.getElementById("idDoc");
const nombreDoc = document.getElementById("nombreDoc");
const tipoDoc = document.getElementById("tipoDoc");
const carpetaDoc = document.getElementById("carpetaDoc");
const archivoInput = document.getElementById("archivoInput");
const buscador = document.getElementById("buscador");
const tablaDocumentos = document.getElementById("tablaDocumentos");
const btnCancelar = document.getElementById("btnCancelar");
const btnGuardar = document.getElementById("btnGuardar");
const botonesCarpeta = document.querySelectorAll("#listaCarpetas .nav-link");

let todosLosDocumentos =[];
let carpetaActiva = "Todas";
let usuarioActual = null;

//Inicio de sesión
document.addEventListener("DOMContentLoaded", async () => {
    try{
        const{data:{session}, error} = await clienteDB.auth.getSession();
        if (error || !session){
            window.location.href = "login.html";
            return;
        }

        usuarioActual = session.user;
        await cargarDocumentos();
    }catch(err){
        console.error("Error de sesión:", err);
        window.location.href = "login.html";
    }
});

buscador.addEventListener("input", aplicarFiltros);
form.addEventListener("submit", guardarDocumento);
btnCancelar.addEventListener("click", ocultarFormulario);
btnCerrarFormX.addEventListener("click", ocultarFormulario);

btnAbrirFormulario.addEventListener("click", () => {
    form.reset();
    idDoc.value="";
    if(carpetaActiva !== "Todas"){
        carpetaDoc.value = carpetaActiva;
    }
    tituloFormulario.textContent = "Agregar nuevo documento";
    btnGuardar.textContent = "Guardar";
    contenedorFormulario.hidden = false;
    nombreDoc.focus();
});

btnCerrarSesion.addEventListener("click", async () => {
    try{
        const{error} = await clienteDB.auth.signOut();
        if(error){
            alert("No se pudo cerrar sesión: " + error.message);
            return;
        }
        window.location.href = "login.html";
    }catch(err){
        alert("Error al cerrar sesión.");
    }
});

function ocultarFormulario(){
    form.reset();
    idDoc.value = "";
    contenedorFormulario.hidden = true;
}

botonesCarpeta.forEach(btn => {
    btn.addEventListener("click", () => {
        botonesCarpeta.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        carpetaActiva = btn.dataset.carpeta;
        aplicarFiltros();
    });
});

//SELECT
async function cargarDocumentos() {
    tablaDocumentos.innerHTML = `
    <tr><td colspan="5" class="text-center py-4">
    <div class="spinner-border spinner-border-sm text-primary me-2"></div>Cargando documentos...</td></tr>`;

    try{
        const {data, error} = await clienteDB
        .from(TABLA_NOMBRE)
        .select("*")
        .eq("usuario_id", usuarioActual.id)
        .order("id", {ascending:false});

        if(error){
            throw new Error(error.message);
        }
        todosLosDocumentos = data || [];
        aplicarFiltros();
    } catch(err){
        console.error("Error al cargar:", err);
        tablaDocumentos.innerHTML = `
        <tr><td colspan="5" class="text-center text-danger py-3">Error al cargar los documentos: ${err.message}</td></tr>`;
    }
}

function mostrarDocumentos(docs) {
    tablaDocumentos.innerHTML = "";

    if (docs.length === 0) {
        tablaDocumentos.innerHTML = `
            <tr><td colspan="5" class="text-center text-muted py-4">
                No hay documentos para mostrar.
            </td></tr>`;
        return;
    }

    docs.forEach(doc => {
        const esImagen = doc.archivo_url && /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(doc.archivo_url);

        const fila = document.createElement("tr");
        fila.innerHTML = `
            <td class="fw-semibold">${doc.nombre}</td>
            <td><span class="badge bg-light text-dark border">${doc.tipo}</span></td>
            <td class="small text-muted">${doc.carpeta}</td>
            <td>
                ${doc.archivo_url
                    ? `<a href="${doc.archivo_url}" target="_blank" class="btn btn-sm btn-outline-success">
                         <i class="bi ${esImagen ? "bi-image" : "bi-file-earmark-text"} me-1"></i>Ver archivo
                       </a>`
                    : `<span class="text-muted small">Sin archivo</span>`
                }
            </td>
            <td class="text-end">
                <button type="button" class="btn btn-sm btn-outline-primary me-1 btn-editar" title="Editar">
                    <i class="bi bi-pencil"></i>
                </button>
                <button type="button" class="btn btn-sm btn-outline-danger btn-eliminar" title="Eliminar">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        `;

        fila.querySelector(".btn-editar").addEventListener("click", () => editarDocumento(doc.id));
        fila.querySelector(".btn-eliminar").addEventListener("click", () => eliminarDocumento(doc.id));
        tablaDocumentos.appendChild(fila);
    });
}

function aplicarFiltros() {
    const texto = buscador.value.toLowerCase().trim();

    const filtrados = todosLosDocumentos.filter(doc => {
        const coincideCarpeta = carpetaActiva === "Todas" || doc.carpeta === carpetaActiva;
        const coincideTexto =
            (doc.nombre || "").toLowerCase().includes(texto) ||
            (doc.tipo || "").toLowerCase().includes(texto);

        return coincideCarpeta && coincideTexto;
    });

    mostrarDocumentos(filtrados);
}

// Petición de Almacenamiento (Storage)
async function subirArchivoSiExiste() {
    const file = archivoInput.files[0];
    if (!file) return null;

    const nombreLimpio = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const rutaArchivo = `${usuarioActual.id}/${Date.now()}_${nombreLimpio}`;

    const { error: errorSubida } = await clienteDB.storage
        .from(BUCKET_NAME)
        .upload(rutaArchivo, file);

    if (errorSubida) {
        throw new Error("Error al subir el archivo a Storage: " + errorSubida.message);
    }

    const { data } = clienteDB.storage
        .from(BUCKET_NAME)
        .getPublicUrl(rutaArchivo);

    return data.publicUrl;
}

// INSERT / UPDATE
async function guardarDocumento(e) {
    e.preventDefault();

    const nombre = nombreDoc.value.trim();
    const tipo = tipoDoc.value;
    const carpeta = carpetaDoc.value;

    if (!nombre || !tipo || !carpeta) {
        alert("Completa todos los campos obligatorios.");
        return;
    }

    btnGuardar.disabled = true;

    try {
        const urlSubida = await subirArchivoSiExiste();

        const payload = {
            nombre,
            tipo,
            carpeta,
            usuario_id: usuarioActual.id
        };

        if (urlSubida) {
            payload.archivo_url = urlSubida;
        }

        let respuesta;
        if (idDoc.value) {
            respuesta = await clienteDB
                .from(TABLA_NOMBRE)
                .update(payload)
                .eq("id", Number(idDoc.value))
                .eq("usuario_id", usuarioActual.id);
        } else {
            respuesta = await clienteDB
                .from(TABLA_NOMBRE)
                .insert([payload]);
        }

        if (respuesta.error) {
            throw new Error("Error al guardar en la base de datos: " + respuesta.error.message);
        }

        alert("Documento guardado correctamente.");
        ocultarFormulario();
        await cargarDocumentos();
    } catch (err) {
        alert(err.message);
    } finally {
        btnGuardar.disabled = false;
    }
}

function editarDocumento(id) {
    const doc = todosLosDocumentos.find(item => item.id === id);
    if (!doc) {
        alert("No se encontró el documento.");
        return;
    }

    idDoc.value = doc.id;
    nombreDoc.value = doc.nombre || "";
    tipoDoc.value = doc.tipo || "";
    carpetaDoc.value = doc.carpeta || "Documentos Privados";
    archivoInput.value = "";

    tituloFormulario.textContent = "Editar documento";
    btnGuardar.textContent = "Actualizar";
    contenedorFormulario.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
}



async function eliminarDocumento(id) {
    if (!confirm("¿Seguro que deseas eliminar este documento?")) return;

    try {
        const { error } = await clienteDB
            .from(TABLA_NOMBRE)
            .delete()
            .eq("id", id)
            .eq("usuario_id", usuarioActual.id);

        if (error) {
            throw new Error(error.message);
        }

        alert("Documento eliminado correctamente.");
        await cargarDocumentos();
    } catch (err) {
        alert("Error al eliminar: " + err.message);
    }
}