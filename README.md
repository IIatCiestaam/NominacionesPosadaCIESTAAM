# Nominaciones y votos, posada CIESTAAM

Sitio estático para GitHub Pages. Guarda los datos en una hoja de Google Sheets a través de un script de Google, así que no necesitas servidor ni inicio de sesión.

| Archivo | Para qué sirve | Quién lo ve |
| --- | --- | --- |
| `index.html` | Nominar candidatos y votar | Todos los que reciban el enlace |
| `resultados.html` | Ranking, votos y quién votó | Tú, con clave |
| `apps-script/Code.gs` | La base de datos (va en Google, no en GitHub Pages) | Solo tú |
| `logos/` | Logos opcionales | Todos |

## 1. Crear la base en Google (5 minutos)

1. Crea una hoja nueva en Google Sheets. Ponle el nombre que quieras.
2. Abre **Extensiones > Apps Script**.
3. Borra lo que haya y pega el contenido de `apps-script/Code.gs`. Guarda.
4. Ve a **Configuración del proyecto** (engrane) > **Propiedades de la secuencia de comandos** > **Agregar propiedad**.
   - Propiedad: `RESULTS_KEY`
   - Valor: una clave que solo tú sepas (por ejemplo, una frase larga).
5. Pulsa **Implementar > Nueva implementación**.
   - Tipo: **Aplicación web**.
   - Ejecutar como: **Yo**.
   - Quién tiene acceso: **Cualquier persona**.
6. Autoriza los permisos que pida Google (es tu propia hoja) y copia la **URL de la aplicación web**. Termina en `/exec`.

Cada vez que cambies `Code.gs` hay que hacer **Implementar > Administrar implementaciones > Editar > Nueva versión**, o los cambios no se aplican.

## 2. Conectar las páginas

Pega la URL en dos archivos, en la línea que dice `var API_URL = "PEGA_AQUI_LA_URL_DEL_SCRIPT";`:

- `index.html`
- `resultados.html`

## 3. Subir a GitHub Pages

1. Crea un repositorio y sube esta carpeta (sin `apps-script/` si prefieres, no hace falta en Pages).
2. En **Settings > Pages**, elige la rama `main` y la carpeta raíz.
3. Comparte con la gente `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.
4. Tú entras a `.../resultados.html` y escribes tu `RESULTS_KEY`.

También puedes ver todo directo en la hoja de Google: pestañas `Candidatos` y `Votos`. Para quitar un candidato, borra su fila en `Candidatos`.

## Logos

Guarda los archivos como `logos/ciestaam.png` y, si quieres un segundo logo, `logos/chapingo.png`. Si no existen, el encabezado muestra el nombre en texto.

## Cómo se evitan los votos repetidos

Cada persona vota con su nombre. Un mismo nombre solo puede votar una vez por candidato, aunque cambie de navegador o de equipo. Como no hay inicio de sesión, es un sistema de confianza: alguien podría votar dos veces escribiendo otro nombre. Por eso `resultados.html` te muestra quién votó por cada candidato.

La clave de resultados nunca está en los archivos del sitio, solo en las propiedades del script de Google. Así, aunque el repositorio sea público, nadie puede leer los resultados sin ella.
