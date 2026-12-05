# Cap Negret Laundry Routes

Crea una app web móvil (PWA, pensada para usar en el móvil con una mano) llamada "Reparto Lavandería", para que un chófer/repartidor de una lavandería gestione su ruta diaria. Idioma de toda la interfaz: español. Diseño limpio, botones grandes, alto contraste.



IMPORTANTE: NO añadas clientes de ejemplo ni datos precargados. La app debe arrancar vacía y yo añadiré los clientes desde la propia app.



BASE DE DATOS (Supabase)



Tabla "clientes":

- id

- nombre (cliente)

- zona (texto, ej. "Villajoyosa - Iglesia")

- hora_apertura (H. Ap.)

- hora_recogida (H. Re.)

- codigo_acceso (Cód. Ac.)

- tiene_llaves (boolean, Ll)

- papel (boolean, Pa: solo se deja/recoge papel)

- notas (texto libre, ej. "Albarán pendiente de entregar")

- orden (número, para ordenar la ruta)

- activo (boolean)



Tabla "repartos" (un registro por cliente y por día):

- id, fecha, cliente_id

- recogida (boolean, R)

- salen_carros (SC)

- salen_sacas (SS)

- entran_carros (CE)

- entran_sacas (SE)

- observaciones (texto)

- hora_salida y hora_llegada del chófer (a nivel de día)



Tabla "fotos":

- id, reparto_id, tipo ("entregado" o "recogido"), url (Supabase Storage), fecha_hora



PANTALLAS



1. Ruta del día: lista de clientes agrupada por zona, ordenada por "orden". Cada tarjeta muestra nombre, horario (apertura–recogida), iconos de papel/llaves/recogida y el código de acceso. Marca de completado en cada cliente. Arriba: fecha de hoy, botón "Iniciar ruta" (guarda hora de salida) y "Finalizar ruta" (guarda hora de llegada). Abajo: totales del día (total salen carros, total salen sacas, total entran carros, total entran sacas).



2. Detalle del cliente/reparto: campos para SC, SS, CE y SE con botones + y −, casilla de recogida (R), casilla de papel, campo de observaciones y botón "Hacer foto de lo entregado" y "Hacer foto de lo recogido" (abren la cámara del móvil, permiten varias fotos y muestran miniaturas). Botón "Marcar como hecho".



3. Gestión de clientes: listado con buscador y filtro por zona; botón para añadir, editar, desactivar y borrar clientes; poder reordenar la ruta arrastrando. Formulario con todos los campos de la tabla "clientes". Opción de importar clientes desde un CSV.



4. Historial: ver repartos de días anteriores por fecha y por cliente, con sus fotos, y exportar el informe del día a PDF en blanco y negro con el mismo formato que un "Informe de reparto (chófer)": fecha, hora de salida/llegada, matrícula, chófer y tabla con Zona, H.Ap., H.Re., Cliente, Pa, Ll, Cód.Ac., R, SC, SS, CE, SE y totales.



EXTRAS

- Login con email y contraseña (Supabase Auth).

- Que funcione bien con poca cobertura: guardar localmente y sincronizar al recuperar conexión.

- Campo de matrícula del vehículo en la ruta del día.



Empieza creando la estructura de base de datos y las pantallas 1 y 3, y luego sigue con el resto.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://cap-negret-laundry-routes.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/fd987e31-5403-4c9e-933e-e0f6850b79a8).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
