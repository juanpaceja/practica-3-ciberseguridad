# Documento de Requisitos del Proyecto (PRD) - Cinema Pro

## 1. Visión General
**Cinema Pro** es una plataforma de gestión y visualización de contenido cinematográfico diseñada para administradores y cinéfilos. El sistema combina una experiencia de usuario inmersiva (Noir Cinematic) con herramientas potentes de gestión de datos (CRUD).

## 2. Objetivos del Proyecto
- Proporcionar una interfaz visualmente impactante para navegar por un catálogo de películas.
- Implementar un sistema administrativo seguro para gestionar la biblioteca de contenido.
- Garantizar la consistencia visual mediante un sistema de diseño oscuro de alta fidelidad.

## 3. Público Objetivo
- **Administradores de Contenido:** Responsables de actualizar la biblioteca, añadir estrenos y moderar la información.
- **Usuarios Finales (Espectadores):** Usuarios que buscan explorar el catálogo de forma fluida.

## 4. Requisitos Funcionales

### 4.1. Gestión de Acceso
- **Autenticación:** Pantalla de inicio de sesión segura para el portal de administración.
- **Control de Sesión:** Recordatorio de credenciales y recuperación de contraseña.

### 4.2. Exploración de Contenido (Catálogo)
- **Visualización:** Cuadrícula de posters de alta resolución con títulos y años.
- **Búsqueda Global:** Barra de búsqueda persistente para encontrar títulos, actores o directores.
- **Filtrado:** Categorización por géneros (Acción, Sci-Fi, Drama, etc.).

### 4.3. Administración (CRUD)
- **Dashboard de Gestión:** Tabla detallada con metadatos (SKU, Título, Género, Año).
- **Creación/Edición:** Formulario completo para nuevos títulos incluyendo:
  - Carga de poster (vía URL).
  - Metadatos: Título, Género, Año de Lanzamiento, Director.
  - Sinopsis detallada.
- **Eliminación:** Capacidad de retirar títulos del catálogo activo.

## 5. Especificaciones de Diseño
- **Estética:** "Cinematic Noir" (Oscuro, profundo, profesional).
- **Paleta de Colores:** Fondo azul medianoche (#0B1326) con acentos en rojo vibrante (#E11D48).
- **Tipografía:** Montserrat para una lectura clara y moderna.
- **Componentes:** Navegación lateral persistente y cabecera con desenfoque de fondo.

## 6. Arquitectura de Información (Pantallas)
1. **Login:** `{{DATA:SCREEN:SCREEN_4}}`
2. **Catálogo Principal:** `{{DATA:SCREEN:SCREEN_2}}`
3. **Panel CRUD:** `{{DATA:SCREEN:SCREEN_5}}`
4. **Formulario de Edición:** `{{DATA:SCREEN:SCREEN_6}}`

## 7. Roadmap Futuro
- Implementación de perfiles de usuario y listas de favoritos.
- Sistema de valoración y reseñas por parte de los usuarios.
- Integración con APIs externas para metadatos automáticos.
