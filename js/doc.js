const SUPABASE_URL = "https://iyzpiwhnzpcovbfzyplb.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml5enBpd2huenBjb3ZiZnp5cGxiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5OTExNTQsImV4cCI6MjExMTU2NzE1NH0.G8XSFwigDScB18zrp3U7iJR89owPsKzmU2IAAxGA61o";

const { createClient } = window.supabase;
const clienteDB = createClient(SUPABASE_URL, SUPABASE_KEY);

const formLogin = document.getElementById("formLogin");
const correoInput = document.getElementById("correo");
const passwordInput = document.getElementById("password");
const btnEntrar = document.getElementById("btnEntrar");
const btnRegistro = document.getElementById("btnRegistro");
const alertaAuth = document.getElementById("alertaAuth");

// Verifica la sesión iniciada
document.addEventListener("DOMContentLoaded", async () => {
    try {
        const { data: { session }, error } = await clienteDB.auth.getSession();
        if (error) {
            mostrarAlerta("Error al verificar sesión: " + error.message, "danger");
            return;
        }
        if (session) {
            window.location.href = "index.html";
        }
    } catch (err) {
        mostrarAlerta("Error inesperado al comprobar la sesión.", "danger");
    }
});

function mostrarAlerta(mensaje, tipo = "danger") {
    alertaAuth.className = `alert alert-${tipo} small`;
    alertaAuth.textContent = mensaje;
    alertaAuth.classList.remove("d-none");
}

formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    btnEntrar.disabled = true;
    alertaAuth.classList.add("d-none");

    try {
        const { error } = await clienteDB.auth.signInWithPassword({
            email: correoInput.value.trim(),
            password: passwordInput.value
        });

        if (error) {
            mostrarAlerta("No se pudo iniciar sesión: " + error.message, "danger");
            return;
        }

        window.location.href = "index.html";
    } catch (err) {
        mostrarAlerta("Ocurrió un error al intentar iniciar sesión.", "danger");
    } finally {
        btnEntrar.disabled = false;
    }
});

btnRegistro.addEventListener("click", async () => {
    const email = correoInput.value.trim();
    const password = passwordInput.value;

    if (!email || password.length < 6) {
        mostrarAlerta("Ingresa un correo válido y una contraseña de mínimo 6 caracteres.", "warning");
        return;
    }

    btnRegistro.disabled = true;
    alertaAuth.classList.add("d-none");

    try {
        const { error } = await clienteDB.auth.signUp({
            email,
            password
        });

        if (error) {
            mostrarAlerta("Error al registrar cuenta: " + error.message, "danger");
            return;
        }

        mostrarAlerta("Cuenta registrada correctamente. Ahora puedes iniciar sesión.", "success");
    } catch (err) {
        mostrarAlerta("Ocurrió un error al crear la cuenta.", "danger");
    } finally {
        btnRegistro.disabled = false;
    }
});