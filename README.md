# 🚀 Imix AI Service - Prueba Técnica

Este repositorio contiene la solución a la prueba técnica para el rol de **Desarrollador/a Full Stack (IA & Arquitectura)**. El proyecto expone un servicio de backend para procesar y enriquecer solicitudes mediante Inteligencia Artificial, consumido por un cliente web.

---

## 🛠️ Diseño Arquitectónico (Decisiones Técnicas)

### 1. Componentes de la Arquitectura
* **Frontend (Angular):** Cliente ligero y responsivo (App Web).
* **API Gateway / BFF (NestJS o Kong/Apigee):** Punto único de entrada. Valida tokens de sesión, filtra peticiones y enruta al backend correcto.
* **Imix AI Service (Backend NestJS):** Microservicio principal que contiene la lógica de negocio, reglas de validación y orquestación.
* **Caché Distribuido (Redis):** Almacenamiento temporal para sesiones y datos de perfil de usuario (evita saturar la base de datos).
* **AI Provider (Simulado / Vertex AI Gemini + LangChain):** Motor de procesamiento LLM.
* **Base de Datos (MongoDB):** Persistencia de las solicitudes y sus respectivos estados y resultados.

### 2. Flujo de la Aplicación
1. El usuario envía una solicitud de texto desde el Frontend en Angular.
2. El API de NestJS recibe el payload, valida la estructura y crea un registro en MongoDB con estado `PENDING`.
3. El servicio orquesta una llamada al proveedor de IA (mock actual, Vertex AI en prod) de forma asíncrona.
4. Tras recibir la respuesta, procesa el texto, actualiza el registro en MongoDB a estado `COMPLETED` (o `FAILED` si hay error), y retorna el resultado al Frontend.

### 3. Manejo de Errores
* **Backend:** Filtros de excepción globales (`ExceptionFilters` en NestJS) para garantizar respuestas estandarizadas (status, message, correlationId).
* **Integración IA:** Implementación de patrones de resiliencia como *Retry* y *Circuit Breaker* para manejar caídas o cuotas (Rate Limits) del LLM.
* **Frontend:** *HttpInterceptors* para capturar errores de red o del servidor y mostrar notificaciones amigables (Toasts/Snackbars) al usuario.

### 4. Escalabilidad
* **Stateless Microservices:** Los servicios backend en Node.js/NestJS no guardan estado de sesión en memoria local, permitiendo escalado horizontal inmediato.
* **Base de datos:** MongoDB permite fácil escalabilidad horizontal mediante *Replica Sets* y, a futuro, *Sharding* si el volumen de datos de solicitudes crece exponencialmente.

---

## 🧠 Criterio Técnico y Producción

### ¿Cuál sería el mejor modelo de despliegue para esta solución?
El modelo ideal es una arquitectura contenerizada. Empaquetar tanto el backend como el frontend (si usa SSR) en contenedores **Docker** y desplegarlos sobre un clúster de **Kubernetes (K8s)**. 
* El frontend estático (SPA) debería desplegarse idealmente en un **CDN** (ej. CloudFront o Cloud Storage) para menor latencia.
* Los microservicios estarán en subredes privadas, expuestos solo a través del **Ingress Controller** y el API Gateway.

### ¿Cómo esta solución es escalable en volúmenes transaccionales, concurrencia y datos?
* **Volumen y Concurrencia:** Utilizando el **HPA (Horizontal Pod Autoscaler)** en Kubernetes. Los pods del backend escalarán automáticamente en función del uso de CPU o métricas custom (como el número de peticiones concurrentes).
* **Datos:** Integrando caché con **Redis** para lecturas frecuentes de datos de usuario. MongoDB absorberá las escrituras transaccionales, las cuales se pueden distribuir con balanceadores de carga internos.

### ¿Qué mejorarías en producción?
1. **Asincronía Real (Event-Driven):** Cambiaría el flujo HTTP síncrono por uno basado en eventos. La solicitud se encolaría en un Message Broker (como RabbitMQ o Kafka). El frontend recibiría la respuesta final mediante **Server-Sent Events (SSE)** o WebSockets, evitando que la conexión HTTP quede en espera (*timeout*) mientras el modelo de IA procesa la respuesta.
2. **Implementación real de IA:** Usar **LangChain** u **Ortools** para la orquestación del Prompt Engineering, memoria de conversación y conexión real con **Vertex AI Gemini**.
3. **Observabilidad:** Integrar **Prometheus** para recolección de métricas y **Grafana** para dashboards de monitoreo, además de logs centralizados (ELK Stack o Datadog).
4. **Seguridad SSO:** Integración robusta de OAuth 2.0 y OpenID Connect (OIDC) delegando la autenticación a un Identity Provider como **Curity Authorization Server** o Keycloak.

### ¿Dónde pondrías límites de responsabilidad entre servicios?
Aplicando *Domain-Driven Design (DDD)*, dividiría las responsabilidades así:
1. **Servicio de Identidad y Acceso (IAM):** Maneja tokens, roles y comunicación con el SSO.
2. **Servicio de Gestión de Solicitudes:** Expone el CRUD para el frontend, guarda en MongoDB y encola tareas.
3. **AI Worker Service (Procesamiento):** Un microservicio aislado, sin conexión pública, dedicado exclusivamente a escuchar las colas de solicitudes, armar prompts usando LangChain, llamar a Vertex AI y guardar el resultado. Así, si la IA se vuelve lenta, no bloquea los demás procesos transaccionales del sistema.