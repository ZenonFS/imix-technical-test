# Diseño Arquitectónico

## Esquema de capas y seguridad de la información privada

La solución se estructura en 4 capas principales dentro de una red privada (VPC):

- **Capa Perimetral (Edge/WAF):** Protege contra ataques DDoS y filtra tráfico malicioso.
- **Capa de Presentación y Enrutamiento (API Gateway / BFF):** Expone endpoints públicos, gestiona la terminación SSL y valida tokens de acceso.
- **Capa de Lógica de Negocio (Microservicios - NestJS):** Servicios aislados que ejecutan la lógica (procesamiento, integración IA). Solo reciben tráfico del API Gateway.
- **Capa de Datos (Bases de datos y Caché):** MongoDB (datos transaccionales) y Redis (datos de sesión/rápidos). Ubicada en subredes privadas sin acceso a internet.
  La información privada se encripta en tránsito (TLS 1.3) y en reposo (KMS para bases de datos).

## Recuperación de datos del usuario en múltiples etapas (Sin saturar la BD)

Para evitar consultar la base de datos repetitivamente, utilizaremos un Caché Distribuido (Redis).

Cuando el usuario inicia sesión (o en su primera petición), el servicio de identidad o un orquestador recupera su perfil y datos clave, almacenándolos en Redis con un TTL (Time-To-Live) atado a la sesión.

Cualquier etapa del flujo de IA que necesite contexto del usuario, lo leerá desde Redis con latencias de milisegundos.

## Microservicios "Agnósticos" de Seguridad

Para liberar a los servicios backend de la validación de seguridad:

1. Se implementa el patrón API Gateway / Token Offloading.
2. El API Gateway intercepta la petición entrante, valida el JWT contra el Authorization Server (ej. Curity).
3. Si es válido, el API Gateway inyecta un contexto confiable en los headers (ej. X-User-ID, X-User-Roles) y enruta la petición al backend.
4. El backend confía ciegamente en estos headers porque está en una red privada (VPC/Kubernetes) donde solo el API Gateway tiene permisos para enrutar tráfico hacia él.

## Interfaz Web y Móvil con "Look & Feel" diferente (Experiencia Nativa)

**Enfoque Arquitectónico:** Uso de un patrón BFF (Backend for Frontend) si las necesidades de datos difieren, o una única API si son iguales.

**Implementación Técnica:** Utilizaría un Monorepositorio (ej. Nx) con Angular.

**Lógica compartida:** Servicios de red, manejo de estado (NgRx), modelos e i18n se centralizan en librerías compartidas.

**App Web:** Proyecto Angular estándar optimizado para navegadores.

**App Móvil:** Proyecto Angular + Ionic Framework empaquetado con Capacitor. Ionic proveerá componentes de UI que se adaptan automáticamente al diseño nativo (Material Design en Android, Cupertino en iOS).

## Manejo de Sesión del Usuario

Se utilizará el estándar OAuth 2.0 / OpenID Connect (OIDC).
Se manejan Access Tokens (JWT) de corta duración (ej. 15 mins) y Refresh Tokens opacos de larga duración.
En Web, los tokens se almacenan en Cookies HttpOnly y Secure para mitigar ataques XSS.
En Móvil, se almacenan en el sistema de almacenamiento seguro nativo (Keychain/Keystore).

## Protección de información sensible (Que no llegue al Frontend ni genere consultas a BD)

Se aplica el Patrón BFF (Backend for Frontend).
El Frontend solo envía el ID de la solicitud y su cookie/token de sesión.
El BFF recibe la petición, consulta la información confidencial en la caché en memoria (Redis) o la inyecta de forma segura antes de llamar a los microservicios internos.
Cuando la respuesta vuelve, el BFF actúa como un "filtro de salida", eliminando cualquier dato sensible (PII) antes de devolver el payload final al Frontend.

## Integración con Single Sign-On (SSO)

Implementaría un Servidor de Autorización centralizado (ej. Curity Authorization Server o Keycloak).
Se utiliza el Flujo de Código de Autorización con PKCE (Authorization Code Flow with PKCE).
Flujo: Las aplicaciones Web/Móvil nunca renderizan formularios de login propios. Redirigen al usuario al entorno web seguro del IdP (Curity). El usuario se autentica allí y el IdP redirige de vuelta a la app con un código temporal, que luego la app intercambia por los tokens de sesión.

## Diagramas de Arquitectura y Flujo

### 1. Diagrama de Componentes del Sistema

El siguiente diagrama detalla la arquitectura de las capas planteadas.

```mermaid
graph TD
    classDef edge fill:#f9f9f9,stroke:#333,stroke-width:2px;
    classDef present fill:#e1f5fe,stroke:#03a9f4,stroke-width:2px;
    classDef logic fill:#e8f5e9,stroke:#4caf50,stroke-width:2px;
    classDef data fill:#fff3e0,stroke:#ff9800,stroke-width:2px;
    classDef external fill:#f3e5f5,stroke:#9c27b0,stroke-width:2px;

    Client((Client App<br/>Angular/Ionic)) --> WAF[WAF & Edge<br/>Capa Perimetral]:::edge

    subgraph VPC [Red Privada Virtual - VPC]
        WAF --> API[API Gateway / BFF<br/>Ingress Controller]:::present

        API --> Nest[Imix AI Service<br/>NestJS Microservicio]:::logic
        API --> IAM[Identity Service<br/>Auth / SSO]:::logic

        Nest --> Redis[(Redis Cache<br/>Sesiones)]:::data
        Nest --> Mongo[(MongoDB<br/>Transaccional)]:::data
    end

    Nest -.-> |API/SDK| AIProvider[[Vertex AI<br/>LLM Provider]]:::external
    IAM -.-> |OIDC PKCE| IdP[[Curity / Keycloak<br/>Identity Provider]]:::external
```

### 2. Flujo de Procesamiento de Solicitudes (Secuencia)

Este diagrama ilustra de forma paso a paso cómo se orquesta una solicitud desde el Frontend, interactuando con la Base de datos y el proveedor de IA.

```mermaid
sequenceDiagram
    actor U as Usuario
    participant F as Frontend<br/>(Angular)
    participant A as Backend API<br/>(NestJS)
    participant DB as MongoDB
    participant AI as IA Provider<br/>(Vertex AI)

    U->>F: Ingresa el prompt y "Enviar a IA"
    F->>A: POST /api/v1/requests/process

    activate A
    Note over A: Validación inicial (DTO/Controller)
    A->>DB: Crea registro (status: PENDING)
    activate DB
    DB-->>A: Retorna nuevo Object(ID)
    deactivate DB

    A->>AI: processTextWithAI(prompt)
    activate AI
    Note over AI: El modelo procesa y clasifica el texto
    AI-->>A: Retorna respuesta de la IA
    deactivate AI

    A->>DB: Actualiza registro (status: COMPLETED)<br/>+ asigna valor aiResult
    activate DB
    DB-->>A: Confirmación de guardado
    deactivate DB

    A-->>F: Respuesta HTTP 200 { success, data }
    deactivate A

    F-->>U: Tarjeta de resultados (Estado Success)
```
