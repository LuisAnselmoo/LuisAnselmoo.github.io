export function colores() {
    const colorFondoPrincipal = document.getElementById("colorFondoPrincipal");
    const colorFondoSecundario = document.getElementById("colorFondoSecundario");
    const colorTextoPrincipal = document.getElementById("colorTextoPrincipal");
    const colorTextoSecundario = document.getElementById("colorTextoSecundario");
    const tamañoTexto = document.getElementById("ajustarTexto");

    // si esta presente el elemento, agregar el event listener
    if(colorFondoPrincipal) colorFondoPrincipal.addEventListener("input", (event) => {
        document.documentElement.style.setProperty('--background-principal', event.target.value);
    });

    if(colorFondoSecundario) colorFondoSecundario.addEventListener("input", (event) => {
        document.documentElement.style.setProperty('--background-secundario', event.target.value);
    });

    if(colorTextoPrincipal) colorTextoPrincipal.addEventListener("input", (event) => {
        document.documentElement.style.setProperty('--color-texto-primario', event.target.value);
    });

    if(colorTextoSecundario) colorTextoSecundario.addEventListener("input", (event) => {
        document.documentElement.style.setProperty('--color-texto-secundario', event.target.value);
    });

    if (tamañoTexto) tamañoTexto.addEventListener("input", (event) => {
        document.documentElement.style.setProperty('--tamaño-texto', event.target.value + "px");
    });
}