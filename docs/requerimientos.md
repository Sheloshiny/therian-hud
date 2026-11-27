# Documento de Requerimientos - Sistema de Gestión de Requisitos (SGR)

> **Versión:** 1.0  
> **Fecha:** 2026-11-26  
> **Autor:** Analista de Sistemas / Arquitecto de Software  
> **Estado:** Borrador para revisión

---

## 1. Alcance y Roles de Usuario

### 1.1 Propósito del Sistema
El **Sistema de Gestión de Requisitos (SGR)** es una aplicación web diseñada para centralizar, estructurar y trazabilizar todos los requerimientos de un proyecto de ingeniería de software, desde la elicitation hasta la validación final, aplicando patrones de diseño probados y principios de UX/UI modernos.

### 1.2 Alcance Funcional
| Área | Incluido | Fuera de Alcance (v1) |
|------|----------|----------------------|
| Elicitation / Entrevistas | ✅ | Grabación de audio/video nativa |
| Historias de Usuario | ✅ | Estimación automática con IA |
| Requisitos Funcionales/No Funcionales | ✅ | Simulación de ejecución |
| Matriz de Trazabilidad | ✅ | Generación de código automática |
| Catálogo de Patrones de Diseño | ✅ | Motor de recomendación ML |
| Gestión de Cambios / Versionado | ✅ | Workflow de aprobaciones complejo |
| Exportación (PDF, Word, Excel, JSON) | ✅ | Integración Jira/Azure DevOps nativa |

### 1.3 Roles de Usuario

| Rol | Descripción | Permisos Principales |
|-----|-------------|---------------------|
| **Analista** | Responsable de elicitation, redacción y estructuración de requisitos | CRUD completo en todos los módulos; gestión de trazabilidad; asignación de patrones; exportación |
| **Cliente / Stakeholder** | Fuente de requisitos; valida y aprueba | Lectura de requisitos asignados; comentarios en entrevistas/historias; validación de criterios de aceptación; firma de línea base |
| **Revisor / QA** | Verifica calidad, consistencia y trazabilidad | Lectura completa; validación de trazabilidad; reporte de inconsistencias; aprobación técnica de línea base |
| **Administrador** (sistema) | Gestión de usuarios, proyectos y configuración | Gestión de roles/permisos; configuración de plantillas; auditoría; backup/restore |

### 1.4 Matriz de Permisos (RBAC)

| Acción | Analista | Cliente | Revisor | Admin |
|--------|----------|---------|---------|-------|
| Crear proyecto | ✅ | ❌ | ❌ | ✅ |
| Gestionar entrevistas | ✅ | Comentario | ✅ | ✅ |
| Crear/editar HU | ✅ | ❌ | ✅ | ✅ |
| Definir RF/RNF | ✅ | ❌ | ✅ | ✅ |
| Gestionar trazabilidad | ✅ | ❌ | ✅ | ✅ |
| Asignar patrones | ✅ | ❌ | ✅ | ✅ |
| Validar línea base | ✅ | ✅ | ✅ | ✅ |
| Exportar documentos | ✅ | Solo lectura | ✅ | ✅ |
| Gestionar usuarios | ❌ | ❌ | ❌ | ✅ |

---

## 2. Módulos Principales

### 2.1 Módulo 1: Elicitation / Entrevistas
**Objetivo:** Capturar, organizar y versionar la información bruta proveniente de stakeholders.

**Funcionalidades:**
- Gestión de sesiones de entrevista (programación, actas, grabaciones referenciadas)
- Catálogo de técnicas: Entrevistas estructuradas, talleres, observación, análisis de documentación, prototipado
- Plantillas de acta predefinidas (ISO/IEC/IEEE 29148)
- Vinculación automática: Entrevista → Requisitos candidatos → Historias de Usuario
- Versionado de actas con diff semántico
- Etiquetado temático (dominio, prioridad, riesgo)

**Entregables:** Actas versionadas, matriz de stakeholders, lista de requisitos candidatos.

---

### 2.2 Módulo 2: Historias de Usuario (User Stories)
**Objetivo:** Transformar requisitos candidatos en historias de usuario bien formadas (INVEST).

**Funcionalidades:**
- Editor guiado: *Como [rol], quiero [acción], para [beneficio]*
- Criterios de aceptación en formato Gherkin (Given/When/Then)
- Estimación: Story Points (Fibonacci), T-shirt sizing, Ideal Days
- Priorización: MoSCoW, WSJF, Kano, Valor vs Esfuerzo
- Dependencias entre historias (bloquea, duplica, relaciona)
- Mapeo a *User Story Map* visual (backbone + slices)
- Estados: *Borrador → Refinada → Lista para Sprint → En Progreso → Hecha → Aceptada*

**Entregables:** Backlog priorizado, Story Map, matriz de dependencias.

---

### 2.3 Módulo 3: Requisitos Funcionales (RF) y No Funcionales (RNF)
**Objetivo:** Especificación formal, medible y verificable.

#### 3.1 Requisitos Funcionales
- Redacción estructurada: ID único, descripción, precondiciones, postcondiciones, flujo principal, flujos alternativos, excepciones
- Clasificación: Caso de uso, Regla de negocio, Cálculo/Algoritmo, Interfaz, Integración
- Atributos: Prioridad, Riesgo, Esfuerzo, Completitud, Verificabilidad

#### 3.2 Requisitos No Funcionales (ISO 25010 / FURPS+)
| Categoría | Sub-atributos | Métricas Ejemplo |
|-----------|---------------|------------------|
| **Rendimiento** | Tiempo respuesta, Throughput, Latencia | < 200ms p95, 1000 req/s |
| **Escalabilidad** | Carga horizontal/vertical, Particionado | Auto-scaling k8s HPA |
| **Disponibilidad** | Uptime, MTBF, MTTR, RPO/RTO | 99.95% (4.38h/año) |
| **Seguridad** | Autenticación, Autorización, Cifrado, Auditoría | OWASP ASVS L2, TLS 1.3 |
| **Usabilidad** | Accesibilidad (WCAG 2.1 AA), UX heuristics | Score > 85 SUS |
| **Mantenibilidad** | Modularidad, Acoplamiento, Cohesión, Documentación | CA < 0.3, CC < 10 |
| **Portabilidad** | Multi-plataforma, Contenedores, Cloud-agnostic | Docker, Helm, Terraform |
| **Legal/Compliance** | GDPR, LGPD, ISO 27001, SOC2 | DPA, RoPA, DPIA |

**Entregables:** Especificación de Requisitos de Software (SRS), matriz de atributos de calidad.

---

### 2.4 Módulo 4: Matriz de Trazabilidad Bidireccional
**Objetivo:** Garantizar cobertura completa y análisis de impacto.

**Dimensiones de Trazabilidad:**
```
Entrevista/Acta → Requisito Candidato → Historia de Usuario → RF/RNF
                                      ↓
                            Caso de Prueba ← Código ← Componente Arquitectónico
                                      ↓
                            Defecto / Incidencia
```

**Funcionalidades:**
- Vista matriz (origen × destino) con indicadores de cobertura (%)
- Análisis de impacto: *¿Qué se rompe si cambio X?*
- Análisis de cobertura: *¿Qué no está probado?*
- Detección de huérfanos (requisitos sin prueba, pruebas sin requisito)
- Navegación grafo interactivo (D3.js / Cytoscape)
- Línea base (baseline) con firma digital y control de cambios

**Entregables:** Matriz de trazabilidad vívida, reportes de cobertura, análisis de impacto.

---

### 2.5 Módulo 5: Catálogo de Patrones de Diseño Aplicados
**Objetivo:** Documentar decisiones arquitectónicas y de diseño con trazabilidad a requisitos.

**Estructura por Patrón:**
```yaml
patron:
  id: "PAT-001"
  nombre: "Repository Pattern"
  categoria: "Arquitectónico / Data Access"
  gof: false
  problema: "Desacoplar lógica de negocio de acceso a datos"
  solucion: "Interfaz Repository + Implementaciones concretas (EF Core, Dapper, Mock)"
  contexto: "RNF-MANT-003 (Mantenibilidad), RNF-TEST-001 (Testabilidad)"
  consecuencias:
    positivas: ["Testabilidad", "Intercambiabilidad BD", "Separación de concerns"]
    negativas: ["Overhead abstracción", "Curva aprendizaje"]
  implementacion:
    lenguaje: "TypeScript / C#"
    framework: "NestJS / .NET Core"
    archivos: ["src/domain/repositories/", "src/infrastructure/repositories/"]
  trazabilidad:
    requisitos: ["RNF-MANT-003", "RNF-TEST-001", "RF-DATA-012"]
    componentes: ["UserModule", "OrderModule", "ProductModule"]
  referencias: ["PoEAA - Fowler", "Clean Architecture - Martin"]
```

**Categorías del Catálogo:**
| Categoría | Patrones Ejemplo |
|-----------|------------------|
| **Creacionales (GoF)** | Factory, Abstract Factory, Builder, Prototype, Singleton |
| **Estructurales (GoF)** | Adapter, Decorator, Facade, Proxy, Composite, Bridge |
| **Comportamiento (GoF)** | Strategy, Observer, Command, State, Template Method, Chain of Responsibility |
| **Arquitectónicos** | Layered, Hexagonal (Ports & Adapters), Clean, CQRS, Event Sourcing, Microkernel |
| **Integración/Datos** | Repository, Unit of Work, Data Mapper, Identity Map, Lazy Load |
| **Concurrencia/Distribuidos** | Circuit Breaker, Retry, Bulkhead, Saga, Eventual Consistency, Leader Election |
| **UI/Frontend** | Container/Presenter, ViewModel, Flux/Redux, MVVM, Atomic Design |

**Entregables:** Catálogo versionado, ADR (Architecture Decision Records), diagrama de arquitectura con patrones anotados.

---

## 3. Modelo de Datos Conceptual

### 3.1 Entidades Principales

```mermaid
erDiagram
    PROJECT ||--o{ INTERVIEW : contains
    PROJECT ||--o{ USER_STORY : contains
    PROJECT ||--o{ REQUIREMENT : contains
    PROJECT ||--o{ TRACE_LINK : contains
    PROJECT ||--o{ PATTERN_CATALOG : contains
    PROJECT ||--o{ USER : has
    
    USER ||--o{ INTERVIEW : conducts
    USER ||--o{ USER_STORY : owns
    USER ||--o{ REQUIREMENT : authors
    USER ||--o{ BASELINE : approves
    
    INTERVIEW ||--o{ REQUIREMENT_CANDIDATE : produces
    REQUIREMENT_CANDIDATE ||--o{ USER_STORY : refines_to
    USER_STORY }|--o{ REQUIREMENT : decomposes_to
    REQUIREMENT ||--o{ TEST_CASE : verified_by
    REQUIREMENT }|--o{ TRACE_LINK : traces
    REQUIREMENT }|--o{ PATTERN_APPLICATION : uses
    
    PATTERN_CATALOG ||--o{ PATTERN_APPLICATION : instantiated_as
    BASELINE ||--o{ BASELINE_ITEM : snapshots
```

### 3.2 Detalle de Entidades

#### **Project**
| Atributo | Tipo | Restricciones |
|----------|------|---------------|
| id | UUID | PK |
| name | String(200) | Not Null, Unique |
| description | Text | |
| methodology | Enum | SCRUM, KANBAN, WATERFALL, HYBRID |
| status | Enum | ACTIVE, ARCHIVED, ON_HOLD |
| start_date | Date | |
| end_date | Date | Nullable |
| created_at | DateTime | Auto |
| updated_at | DateTime | Auto |

#### **User (extiende Auth)**
| Atributo | Tipo | Restricciones |
|----------|------|---------------|
| id | UUID | PK |
| email | String(255) | Unique, Not Null |
| full_name | String(150) | Not Null |
| role | Enum | ANALYST, CLIENT, REVIEWER, ADMIN |
| avatar_url | String(500) | Nullable |
| preferences | JSONB | Theme, notifications, locale |
| created_at | DateTime | Auto |

#### **Interview**
| Atributo | Tipo | Restricciones |
|----------|------|---------------|
| id | UUID | PK |
| project_id | UUID | FK → Project |
| title | String(300) | Not Null |
| technique | Enum | STRUCTURED, WORKSHOP, OBSERVATION, DOC_ANALYSIS, PROTOTYPING |
| date | DateTime | Not Null |
| duration_minutes | Integer | |
| conductor_id | UUID | FK → User (Analista) |
| participants | UUID[] | Array FK → User |
| status | Enum | PLANNED, IN_PROGRESS, COMPLETED, ARCHIVED |
| recording_url | String(500) | Nullable |
| minutes_version | Integer | Default 1 |
| created_at | DateTime | Auto |
| updated_at | DateTime | Auto |

#### **RequirementCandidate** (Salida de entrevista)
| Atributo | Tipo | Restricciones |
|----------|------|---------------|
| id | UUID | PK |
| interview_id | UUID | FK → Interview |
| description | Text | Not Null |
| source_text | Text | Fragmento original |
| domain_tag | String(100) | |
| priority | Enum | HIGH, MEDIUM, LOW |
| status | Enum | NEW, ANALYZED, CONVERTED, DISCARDED |
| converted_to_story_id | UUID | Nullable FK → UserStory |
| created_at | DateTime | Auto |

#### **UserStory**
| Atributo | Tipo | Restricciones |
|----------|------|---------------|
| id | UUID | PK |
| project_id | UUID | FK → Project |
| code | String(20) | Unique per project (ej: US-042) |
| role | String(100) | Not Null |
| action | String(300) | Not Null |
| benefit | String(300) | Not Null |
| acceptance_criteria | Text | Gherkin format |
| story_points | Integer | Fibonacci: 1,2,3,5,8,13,21 |
| priority | Enum | MUST, SHOULD, COULD, WONT (MoSCoW) |
| wsjf_score | Decimal(10,2) | Nullable |
| status | Enum | DRAFT, REFINED, READY, IN_PROGRESS, DONE, ACCEPTED |
| depends_on | UUID[] | Self-referencing array |
| epic_id | UUID | Nullable FK → Epic (agrupador) |
| sprint_id | UUID | Nullable FK → Sprint |
| author_id | UUID | FK → User |
| created_at | DateTime | Auto |
| updated_at | DateTime | Auto |

#### **Requirement** (RF/RNF unificados con discriminador)
| Atributo | Tipo | Restricciones |
|----------|------|---------------|
| id | UUID | PK |
| project_id | UUID | FK → Project |
| code | String(30) | Unique per project (ej: RF-001, RNF-SEC-005) |
| type | Enum | FUNCTIONAL, NON_FUNCTIONAL |
| category | String(100) | Ver catálogo ISO 25010 / FURPS+ |
| title | String(200) | Not Null |
| description | Text | Not Null |
| preconditions | Text | Nullable |
| postconditions | Text | Nullable |
| main_flow | Text | Nullable (pasos numerados) |
| alt_flows | JSONB | Array de flujos alternativos |
| exceptions | JSONB | Array de excepciones |
| priority | Enum | CRITICAL, HIGH, MEDIUM, LOW |
| risk_level | Enum | HIGH, MEDIUM, LOW |
| effort_hours | Integer | Estimación |
| verifiability | Enum | TESTABLE, INSPECTION, ANALYSIS, DEMONSTRATION |
| status | Enum | DRAFT, REVIEWED, APPROVED, BASELINED, CHANGED, RETIRED |
| source_story_id | UUID | Nullable FK → UserStory |
| author_id | UUID | FK → User |
| baseline_id | UUID | Nullable FK → Baseline |
| created_at | DateTime | Auto |
| updated_at | DateTime | Auto |

#### **TraceLink** (Matriz de trazabilidad)
| Atributo | Tipo | Restricciones |
|----------|------|---------------|
| id | UUID | PK |
| project_id | UUID | FK → Project |
| from_type | Enum | INTERVIEW, CANDIDATE, USER_STORY, REQUIREMENT, TEST_CASE, CODE, DEFECT, PATTERN |
| from_id | UUID | Not Null |
| to_type | Enum | (mismo conjunto) |
| to_id | UUID | Not Null |
| link_type | Enum | DERIVES, SATISFIES, VERIFIES, IMPLEMENTS, DEPENDS, DUPLICATES, BLOCKS |
| strength | Enum | STRONG, MEDIUM, WEAK |
| created_by | UUID | FK → User |
| created_at | DateTime | Auto |
| **Constraint** | | Unique(project_id, from_type, from_id, to_type, to_id, link_type) |

#### **PatternCatalog** (Catálogo maestro de patrones)
| Atributo | Tipo | Restricciones |
|----------|------|---------------|
| id | UUID | PK |
| code | String(20) | Unique (ej: GOF-STRATEGY, ARCH-HEXAGONAL) |
| name | String(150) | Not Null |
| category | Enum | CREATIONAL, STRUCTURAL, BEHAVIORAL, ARCHITECTURAL, INTEGRATION, CONCURRENCY, UI |
| gof | Boolean | True si es GoF clásico |
| problem | Text | Not Null |
| solution | Text | Not Null |
| consequences_pos | JSONB | Array strings |
| consequences_neg | JSONB | Array strings |
| references | JSONB | Array {title, url, authors} |
| created_at | DateTime | Auto |

#### **PatternApplication** (Instancia aplicada en el proyecto)
| Atributo | Tipo | Restricciones |
|----------|------|---------------|
| id | UUID | PK |
| project_id | UUID | FK → Project |
| pattern_catalog_id | UUID | FK → PatternCatalog |
| component_path | String(300) | Ruta en código (ej: src/modules/orders/application/) |
| rationale | Text | Justificación específica del proyecto |
| requirements_covered | UUID[] | Array FK → Requirement |
| status | Enum | PROPOSED, APPROVED, IMPLEMENTED, DEPRECATED |
| decided_by | UUID | FK → User |
| decided_at | DateTime | Auto |
| adr_url | String(500) | Link a ADR en repo/wiki |

#### **Baseline** (Línea base)
| Atributo | Tipo | Restricciones |
|----------|------|---------------|
| id | UUID | PK |
| project_id | UUID | FK → Project |
| version | String(50) | SemVer (ej: 1.0.0-baseline.1) |
| name | String(200) | ej: "Línea Base Sprint 3" |
| description | Text | |
| status | Enum | DRAFT, UNDER_REVIEW, APPROVED, SUPERSEDED |
| approved_by | UUID[] | Array FK → User (firmantes) |
| approved_at | DateTime | Nullable |
| created_at | DateTime | Auto |

#### **TestCase**
| Atributo | Tipo | Restricciones |
|----------|------|---------------|
| id | UUID | PK |
| project_id | UUID | FK → Project |
| code | String(30) | Unique per project (ej: TC-001) |
| title | String(200) | Not Null |
| type | Enum | UNIT, INTEGRATION, E2E, PERFORMANCE, SECURITY, UAT |
| gherkin | Text | Given/When/Then |
| automated | Boolean | Default false |
| requirement_ids | UUID[] | Array FK → Requirement |
| status | Enum | DRAFT, READY, PASSED, FAILED, BLOCKED |
| created_at | DateTime | Auto |

---

### 3.3 Relaciones Clave y Cardinalidades

| Relación | Origen | Destino | Cardinalidad | Notas |
|----------|--------|---------|--------------|-------|
| Project → User | Project | User | 1:N (miembros) | Tabla intermedia `project_members` con rol |
| Interview → RequirementCandidate | Interview | Candidate | 1:N | Una entrevista genera múltiples candidatos |
| Candidate → UserStory | Candidate | UserStory | 1:1 (opcional) | Conversión trazable |
| UserStory → Requirement | UserStory | Requirement | 1:N | Descomposición en RF/RNF |
| Requirement ↔ Requirement | Requirement | Requirement | N:M | Dependencias, duplicados, jerarquía |
| Requirement → TestCase | Requirement | TestCase | 1:N | Cobertura de pruebas |
| Requirement → PatternApplication | Requirement | PatternApplication | N:M | Un patrón resuelve múltiples requisitos |
| Baseline → Requirement | Baseline | Requirement | 1:N (snapshot) | Tabla `baseline_items` con hash de contenido |

---

## 4. Patrones de Diseño Recomendados para la Arquitectura

### 4.1 Visión Arquitectónica General

```
┌─────────────────────────────────────────────────────────────────┐
│                        PRESENTATION LAYER                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  React App  │  │  Storybook  │  │   Cypress   │              │
│  │ (Tailwind/  │  │  (Design    │  │   (E2E      │              │
│  │  shadcn/ui) │  │   System)   │  │   Tests)    │              │
│  └──────┬──────┘  └─────────────┘  └─────────────┘              │
└─────────┼────────────────────────────────────────────────────────┘
          │ HTTP/REST + WebSockets (Socket.io)
┌─────────▼────────────────────────────────────────────────────────┐
│                       API GATEWAY / BFF                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  Auth/      │  │  Rate       │  │  Request    │              │
│  │  RBAC       │  │  Limiting   │  │  Validation │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└────────────────────────────┬─────────────────────────────────────┘
                             │
┌────────────────────────────▼─────────────────────────────────────┐
│                      APPLICATION LAYER (Use Cases)               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  Interview  │  │  Requirement│  │  Traceability│             │
│  │  Use Cases  │  │  Use Cases  │  │  Use Cases  │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└────────────────────────────┬─────────────────────────────────────┘
                             │
┌────────────────────────────▼─────────────────────────────────────┐
│                       DOMAIN LAYER (Core)                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  Entities   │  │  Value      │  │  Domain     │              │
│  │  (Aggregate │  │  Objects    │  │  Events     │              │
│  │   Roots)    │  │             │  │             │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  Repository │  │  Domain     │  │  Specifications│           │
│  │  Interfaces │  │  Services   │  │             │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└────────────────────────────┬─────────────────────────────────────┘
                             │
┌────────────────────────────▼─────────────────────────────────────┐
│                   INFRASTRUCTURE LAYER                           │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  PostgreSQL │  │  Redis      │  │  File       │              │
│  │  (Prisma/   │  │  (Cache/    │  │  Storage    │              │
│  │   TypeORM)  │  │   Sessions) │  │  (S3/MinIO) │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  Event Bus  │  │  Email/     │  │  Auth       │              │
│  │  (Kafka/    │  │  Notif.     │  │  (Keycloak/ │              │
│  │   RabbitMQ) │  │             │  │   NextAuth) │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└──────────────────────────────────────────────────────────────────┘
```

---

### 4.2 Patrones por Capa (Justificación Detallada)

#### **A. Capa de Dominio (Domain Layer)**

| Patrón | Categoría | Justificación en SGR |
|--------|-----------|---------------------|
| **Aggregate Root** | DDD / Arquitectónico | `Project`, `Interview`, `UserStory`, `Requirement`, `Baseline` son agregados que garantizan consistencia transaccional (ej: al crear Baseline, se valida que todos los requisitos estén APPROVED). |
| **Value Object** | DDD | `StoryPoints`, `Priority`, `WSJFScore`, `TraceLinkStrength`, `SemVer` — inmutables, comparables por valor, sin identidad propia. Evitan primitivas obsesivas. |
| **Domain Events** | DDD / Event-Driven | `RequirementCreated`, `StoryMovedToSprint`, `BaselineApproved`, `TraceLinkEstablished` — desacoplan side effects (notificaciones, indexación, auditoría) sin acoplar dominio a infraestructura. |
| **Repository Pattern** | GoF / Data Access | Interfaces `IRequirementRepository`, `IUserStoryRepository` en dominio; implementaciones en infraestructura (Prisma, TypeORM, Mock para tests). Permite testabilidad pura y cambio de ORM/BD. |
| **Specification Pattern** | Comportamiento | `RequirementCompletenessSpec`, `TraceabilityCoverageSpec`, `BaselineReadinessSpec` — encapsulan reglas de negocio complejas reutilizables y componibles (AND/OR/NOT). |
| **Factory Method** | GoF Creacional | `RequirementFactory.createFunctional()`, `createNonFunctional()` — encapsulan lógica de creación con validaciones de invariantes (códigos únicos, campos obligatorios por tipo). |
| **Entity / Identity** | DDD | Cada entidad tiene `id: UUID` + `code: String` (clave natural de negocio). `equals()` basado en ID, no en referencia. |

---

#### **B. Capa de Aplicación (Application Layer)**

| Patrón | Categoría | Justificación en SGR |
|--------|-----------|---------------------|
| **Use Case / Interactor** | Clean Architecture | Casos de uso únicos: `CreateInterviewUseCase`, `ConvertCandidateToStoryUseCase`, `GenerateTraceabilityMatrixUseCase`, `ApproveBaselineUseCase`. Un caso = una transacción = una responsabilidad. |
| **Command Query Responsibility Segregation (CQRS)** | Arquitectónico | Separar `RequirementCommandHandler` (escrituras: crear, actualizar, cambiar estado) de `RequirementQueryHandler` (lecturas: listar, filtrar, matriz, exportar). Optimiza modelos para cada lado; escalabilidad independiente. |
| **DTO / Data Transfer Object** | Integración | `RequirementDto`, `TraceMatrixDto`, `ExportRequirementsDto` — forma de contrato API estable, desacoplada de entidades de dominio. Versionable via `Accept` header. |
| **Application Service / Facade** | Estructural | `RequirementManagementService` orquesta múltiples repositorios y domain services para flujos complejos (ej: línea base completa). |
| **Event Handler / Subscriber** | Comportamiento | `OnRequirementCreated → IndexForSearch`, `OnBaselineApproved → NotifyStakeholders`, `OnTraceLinkCreated → UpdateCoverageMetrics`. Procesamiento asíncrono via Event Bus. |
| **Validation Pipeline** | Comportamiento | `FluentValidation` / `Zod` schemas por DTO; validación temprana en boundary antes de entrar a Use Case. |

---

#### **C. Capa de Infraestructura (Infrastructure Layer)**

| Patrón | Categoría | Justificación en SGR |
|--------|-----------|---------------------|
| **Unit of Work** | Data Access | `PrismaTransaction` / `TypeORM QueryRunner` — agrupa operaciones en una transacción ACID (ej: crear Baseline + BaselineItems + actualizar estado Requirement = 1 transacción). |
| **Data Mapper** | Data Access | Prisma/TypeORM mapean tablas ↔ entidades de dominio sin que el dominio conozca esquema BD. |
| **Adapter / Port** | Arquitectónico (Hexagonal) | `PostgresRequirementRepository` implementa `IRequirementRepository` (puerto). `KeycloakAuthAdapter` implementa `IAuthProvider`. Cambio de proveedor sin tocar dominio. |
| **Circuit Breaker** | Resiliencia | `Resilience4j` / `Polly` en clientes HTTP (notificaciones, storage, auth externo). Evita cascada de fallos. |
| **Retry with Exponential Backoff** | Resiliencia | Operaciones idempotentes (envío email, webhook, sync externo). Configurable por operación. |
| **Outbox Pattern** | Event-Driven / Data | Tabla `outbox_events` en misma transacción que cambio de dominio → *Message Relay* publica a Kafka/Rabbit. Garantiza *at-least-once* sin 2PC. |
| **Feature Flags** | Operacional | `LaunchDarkly` / `Unleash` / custom — rollout gradual de funcionalidades (ej: nuevo editor Gherkin, exportación PDF v2). |
| **Structured Logging + Correlation ID** | Observabilidad | `pino` / `serilog` + `X-Correlation-ID` propagado en todo el flujo. Facilita debugging distribuido. |

---

#### **D. Capa de Presentación (Frontend - React + Tailwind + shadcn/ui)**

| Patrón | Categoría | Justificación en SGR |
|--------|-----------|---------------------|
| **Container / Presenter (Smart/Dumb)** | UI Arquitectónico | Contenedores (`RequirementListContainer`) gestionan datos (TanStack Query, Zustand); Presentadores (`RequirementTable`, `RequirementForm`) son puros, reciben props, emiten eventos. Testables, reutilizables. |
| **Compound Components** | UI Componente | `<DataTable><DataTable.Header><DataTable.Row>` — API declarativa, flexible, evita *prop drilling* excesivo. shadcn/ui usa este patrón nativamente. |
| **Render Props / Slots** | UI Componente | `Select`, `Combobox`, `Command` de shadcn/ui — personalización de rendering sin herencia. |
| **Custom Hooks (State/Logic Extraction)** | React Pattern | `useRequirements`, `useTraceability`, `useInterviewWizard`, `useKeyboardShortcuts` — lógica reutilizable, testeable independientemente. |
| **Server State Management (TanStack Query)** | Arquitectónico | Cache, invalidation, prefetching, optimistic updates, deduping. Reemplaza Redux para datos servidor. |
| **Client State (Zustand / Jotai)** | Arquitectónico | UI state global ligero: sidebar, theme, filtros activos, wizard steps. Atomicidad, sin providers anidados. |
| **Form State (React Hook Form + Zod)** | UI Pattern | Validación schema-driven, performance (uncontrolled), integración nativa shadcn/ui `Form` component. |
| **Virtualized Lists (TanStack Virtual)** | Performance | Listas grandes: matriz trazabilidad (10k+ celdas), backlog (1k+ historias), catálogo patrones. Render solo viewport. |
| **Optimistic UI** | UX Pattern | Cambios de estado (Kanban drag-drop, aprobar requisito, mover historia a sprint) → actualización inmediata + rollback si falla API. |
| **Command Palette (Cmd+K)** | UX Power-user | Navegación rápida: "Crear HU", "Ver matriz", "Exportar PDF", "Buscar requisito RF-042". shadcn/ui `Command` component. |
| **Keyboard-First Navigation** | Accesibilidad | Todos los flujos principales navegables por teclado: Tab, Enter, Escape, Flechas, Shortcuts (G+H=Home, G+T=Trazabilidad). |
| **Design Tokens + Theme Provider** | Design System | Colores, spacing, radius, shadows, typography como tokens CSS-in-JS (Tailwind config) + CSS variables para dark mode. shadcn/ui ya lo provee. |

---

### 4.3 Patrones Transversales (Cross-Cutting)

| Patrón | Área | Aplicación en SGR |
|--------|------|-------------------|
| **Observer / Event Emitter** | Domain/Infra | Domain Events → Event Bus → Handlers (notificaciones, search index, analytics, webhooks). |
| **Decorator** | Infra/Logging | `@Logged()`, `@Timed()`, `@Cached(ttl=60s)` en Use Cases / Repositories. AOP sin framework pesado. |
| **Proxy** | Infra/Security | `AuthorizationProxy` envuelve repositorios — verifica permisos antes de delegar. |
| **Strategy** | Domain/Export | `ExportStrategy` interface: `PdfExporter`, `ExcelExporter`, `JsonExporter`, `WordExporter`, `MarkdownExporter`. Seleccionable en runtime. |
| **Template Method** | Application/Export | `BaseExporter` define esqueleto: `header() → body(items) → footer()`, subclases implementan `body()`. |
| **Builder** | Domain/Report | `TraceabilityReportBuilder` → `withCoverage().withImpactAnalysis().withOrphans().build()`. |
| **Chain of Responsibility** | Validation/Infra | Pipeline: `AuthMiddleware → RateLimitMiddleware → ValidationMiddleware → Controller`. |
| **Mediator** | Frontend/Complex UI | `TraceabilityMediator` coordina `MatrixView`, `GraphView`, `FilterPanel`, `DetailPanel` — evita acoplamiento directo. |

---

### 4.4 Resumen de Decisiones Arquitectónicas (ADR Template)

```markdown
# ADR-001: Arquitectura Hexagonal (Ports & Adapters) para SGR

## Contexto
Necesidad de testabilidad alta, independencia de frameworks, y capacidad de evolucionar capa de presentación (web → mobile → CLI) y persistencia (PostgreSQL → MongoDB → Event Store) sin reescribir dominio.

## Decisión
Adoptar **Arquitectura Hexagonal (Ports & Adapters)** con **DDD táctico** (Aggregates, Value Objects, Domain Events, Repositories) en el núcleo.

## Consecuencias
- ✅ Dominio puro (TypeScript sin decoradores de framework)
- ✅ Tests unitarios rápidos sin BD ni HTTP
- ✅ Cambio de ORM/BD transparente
- ✅ Múltiples adaptadores de entrada (REST, GraphQL, gRPC, CLI)
- ⚠️ Curva de aprendizaje inicial
- ⚠️ Más archivos/boilerplate vs Layered tradicional

## Estado
Aceptado — 2026-11-26
```

---

## 5. Estructura de Vistas y Flujos Principales (React + Tailwind + shadcn/ui)

### 5.1 Mapa del Sitio (Information Architecture)

```
SGR App
├── 🏠 Dashboard (Home)
│   ├── Resumen proyecto activo
│   ├── Métricas clave (cobertura, huérfanos, historias por sprint)
│   ├── Actividad reciente
│   └── Accesos rápidos (Cmd+K)
│
├── 📋 Entrevistas
│   ├── Lista (filtros: estado, técnica, fecha, conductor)
│   ├── Calendario (vista mensual/semanal)
│   ├── Detalle → Acta (editor tipado, versionado)
│   ├── Nuevo → Wizard (5 pasos: info, participantes, plantilla, grabación, confirmar)
│   └── Exportar acta (PDF/Word)
│
├── 🗂️ Backlog / Historias de Usuario
│   ├── Vista Tabla (ordenable, filtros, multi-selección, bulk actions)
│   ├── Vista Kanban (columnas por estado, drag-drop @dnd-kit)
│   ├── User Story Map (backbone + releases/sprints, zoom/pan)
│   ├── Detalle HU (sidebar derecho: criterios, dependencias, trazabilidad, comentarios)
│   ├── Wizard refinamiento (INVEST checklist, estimación poker, priorización WSJF)
│   └── Importar/Exportar (CSV, Jira JSON, Azure DevOps)
│
├── 📄 Requisitos (RF/RNF)
│   ├── Lista unificada con tabs: Funcionales | No Funcionales
│   ├── Editor estructurado (secciones colapsables, validación en vivo)
│   ├── Vista jerárquica (árbol: Épica → HU → RF/RNF)
│   ├── Matriz atributos calidad (ISO 25010 heatmap)
│   ├── Bulk: cambiar estado, asignar, etiquetar, exportar
│   └── Línea base (crear, comparar diff, firmar)
│
├── 🔗 Trazabilidad
│   ├── Matriz interactiva (origen × destino, filtros por tipo, % cobertura)
│   ├── Grafo navegable (Cytoscape.js: nodos=artefactos, edges=links, layout dagre)
│   ├── Análisis de impacto (árbol colapsable: "Si cambio X → afecta a...")
│   ├── Cobertura por requisito (test cases vinculados, % automatizados)
│   ├── Huérfanos y ciclos (alertas visuales)
│   └── Reporte exportable (PDF + Excel con fórmulas)
│
├── 🧩 Catálogo de Patrones
│   ├── Lista buscable (filtros: categoría, GoF, estado)
│   ├── Detalle patrón (problem/solution/consequences/refs)
│   ├── Aplicaciones en proyecto (dónde, por qué, ADR link)
│   ├── Nuevo → Wizard (seleccionar catálogo → contextualizar → vincular requisitos → ADR)
│   └── Diagrama arquitectura anotado (Mermaid/PlantUML renderizado)
│
├── ⚙️ Administración (solo Admin)
│   ├── Usuarios y Roles (CRUD, invitación SSO, provisión SCIM)
│   ├── Plantillas (actas, HU, RF, criterios aceptación)
│   ├── Configuración proyecto (metodología, códigos, workflows estados)
│   ├── Auditoría (log inmutable, búsqueda, export)
│   └── Backup/Restore (programado, on-demand)
│
└── 👤 Perfil / Configuración
    ├── Cuenta (avatar, nombre, email, 2FA)
    ├── Preferencias (tema, idioma, zona horaria, notificaciones)
    ├── Atajos teclado (personalizables)
    └── Acceso a proyectos
```

---

### 5.2 Flujos de Usuario Críticos (User Journeys)

#### **Flujo 1: Elicitation → Historia de Usuario (Analista)**

```mermaid
journey
    title Elicitation a Historia de Usuario
    section Entrevista
      Programar entrevista: 5: Analista
      Realizar entrevista: 4: Analista, Cliente
      Redactar acta (plantilla): 5: Analista
      Extraer candidatos: 4: Analista
    section Análisis
      Revisar candidatos: 5: Analista
      Convertir a HU (wizard): 5: Analista
      Refinar HU (INVEST): 4: Analista
      Estimar (Planning Poker): 3: Equipo
      Priorizar (WSJF/MoSCoW): 4: PO/Analista
    section Validación
      Presentar al Cliente: 4: Analista, Cliente
      Aceptar criterios: 5: Cliente
      Mover a "Ready": 5: Analista
```

**Pantallas involucradas:**
1. `/interviews/new` → Wizard 5 pasos (React Hook Form + Zod)
2. `/interviews/[id]` → Editor acta (TipTap/ProseMirror + versionado)
3. `/interviews/[id]/candidates` → Lista candidatos → Botón "Convertir a HU"
4. `/stories/new?from=candidate-[id]` → Wizard HU (pasos: rol/acción/beneficio → criterios Gherkin → estimación → dependencias → confirmar)
5. `/stories/[id]` → Detalle con sidebar trazabilidad
6. `/backlog` → Kanban drag-drop → Columnas personalizables

---

#### **Flujo 2: Definición y Trazabilidad de Requisitos (Analista + Revisor)**

```mermaid
journey
    title Definición y Trazabilidad de RF/RNF
    section Especificación
      Seleccionar HU base: 5: Analista
      Crear RF (editor guiado): 5: Analista
      Crear RNF (plantilla ISO 25010): 4: Analista
      Vincular patrones diseño: 3: Analista, Arquitecto
    section Revisión
      Revisar completitud: 5: Revisor
      Verificar trazabilidad: 5: Revisor
      Aprobar / Solicitar cambios: 5: Revisor
    section Línea Base
      Crear baseline: 4: Analista
      Firmar (Analista + Revisor + Cliente): 5: Todos
      Publicar versión: 4: Analista
```

**Pantallas:**
1. `/requirements/new?story=[id]` → Editor RF/RNF con tabs laterales (Detalles | Flujos | Trazabilidad | Patrones)
2. `/requirements/[id]/trace` → Vista grafo + matriz inline
3. `/traceability/matrix` → Matriz completa con filtros avanzados
4. `/traceability/graph` → Grafo full-screen (Cytoscape, layout jerárquico, zoom, search)
5. `/baselines/new` → Seleccionar items → Generar versión → Enviar para firma (email + notificación in-app)
6. `/baselines/[id]` → Vista diff vs anterior + firmantes + auditoría

---

#### **Flujo 3: Validación Cliente (Cliente / Stakeholder)**

```mermaid
journey
    title Validación de Requisitos por Cliente
    section Acceso
      Recibir invitación email: 5: Cliente
      Acceso mágico (magic link): 5: Cliente
      Ver dashboard proyecto: 4: Cliente
    section Revisión
      Leer historias asignadas: 5: Cliente
      Comentar criterios aceptación: 4: Cliente
      Aprobar / Rechazar HU: 5: Cliente
    section Línea Base
      Revisar baseline: 4: Cliente
      Firmar digitalmente: 5: Cliente
      Descargar especificación: 3: Cliente
```

**Pantallas (Vista Cliente - Read-only + Comentarios):**
1. `/client/dashboard` → Cards: "Pendientes de revisión (3)", "Aprobadas (12)", "Líneas base (2)"
2. `/client/stories/[id]` → Vista simplificada: Historia + Criterios + Botones [Aprobar] [Solicitar cambios] + Comentarios (Thread estilo GitHub)
3. `/client/baselines/[id]` → Documento renderizado (PDF-like en web) + Botón "Firmar" (WebAuthn / Firma digital simple)
4. `/client/export` → Generar PDF/Word personalizado (solo items aprobados)

---

#### **Flujo 4: Análisis de Impacto y Cambio (Analista + Revisor)**

```mermaid
journey
    title Análisis de Impacto ante Cambio
    section Disparo
      Detectar necesidad cambio: 5: Analista
      Abrir grafo trazabilidad: 5: Analista
    section Análisis
      Seleccionar nodo origen: 5: Analista
      Ver árbol impacto (profundidad N): 5: Analista
      Filtrar por tipo (test, código, patrón): 4: Analista
      Exportar reporte impacto: 3: Analista
    section Decisión
      Evaluar costo/riesgo: 4: Analista, Revisor
      Crear Change Request: 4: Analista
      Aprobar / Rechazar cambio: 5: Revisor, Cliente
```

**Pantallas:**
1. `/traceability/graph` → Click nodo → Panel lateral "Análisis de Impacto" (árbol colapsable, badge count por tipo)
2. `/traceability/impact?from=[req-id]&depth=3` → Vista dedicada full-screen
3. `/changes/new?impact=[ids]` → Formulario Change Request con items afectados pre-rellenados
4. `/changes/[id]` → Workflow aprobación + diff automático vs baseline actual

---

### 5.3 Componentes UI Clave (shadcn/tailwind)

| Componente | shadcn/ui Base | Personalización SGR |
|------------|----------------|---------------------|
| **DataTable** | `DataTable` + `TanStack Table v8` | Columnas: selector, drag-handle, inline-edit, sparkline cobertura, badge estado, menú acciones |
| **Kanban Board** | `@dnd-kit/core` + `sortable` | Columnas configurables por proyecto, WIP limits, swimlanes por épica, optimista |
| **Story Map** | Custom + `d3-zoom` + `d3-drag` | Backbone horizontal, releases verticales, tarjetas HU colapsables, mini-mapa navegación |
| **Trace Matrix** | `TanStack Virtual` + `Tailwind Grid` | Virtualizado 2D, sticky headers, tooltips ricos, export CSV/Excel, heatmap cobertura |
| **Trace Graph** | `Cytoscape.js` + `cytoscape-dagre` | Layout jerárquico, edge bundling, search highlight, focus+context, export PNG/SVG |
| **Gherkin Editor** | `monaco-editor` + `monaco-gherkin` | Autocompletado Given/When/Then, snippets, validación sintaxis, preview renderizado |
| **Wizard Forms** | `React Hook Form` + `Zod` + `shadcn Stepper` | Persistencia borrador (localStorage → server), validación por paso, navegación teclado |
| **Command Palette** | `Command` (shadcn) | Acciones globales + contextuales, fuzzy search, shortcuts visibles, historial reciente |
| **Diff Viewer** | `diff2html` + custom | Side-by-side / unified, syntax highlight, navegación cambios, comentarios inline |
| **Signature Pad** | `signature_pad` + custom | Canvas firma, validación trazos, timestamp, certificado hash |
| **Notification Center** | `Sonner` (toast) + custom Inbox | Centro notificaciones persistente, filtros, acciones (marcar leído, ir a), realtime (Socket.io) |

---

### 5.4 Diseño de Interacción y Accesibilidad (WCAG 2.1 AA)

| Principio | Implementación |
|-----------|----------------|
| **Perceptible** | Contraste 4.5:1 (Tailwind `contrast-more`), focus-visible rings (`ring-2 ring-primary`), iconos + texto, alt text en gráficos, transcripts para grabaciones |
| **Operable** | Navegación 100% teclado, skip links, focus management en modals/wizards, timeouts configurables, motion reduction (`prefers-reduced-motion`) |
| **Comprensible** | Lenguaje claro, errores inline con sugerencia, ayuda contextual (tooltips, command palette), consistencia patrones UI |
| **Robusto** | HTML semántico, ARIA labels en componentes compuestos, testing con `axe-core` en CI, compatibilidad lectores pantalla (NVDA, JAWS, VoiceOver) |

**Estados de Interacción (Tokens):**
```css
/* tailwind.config.ts - extend */
{
  colors: {
    primary: { DEFAULT: 'hsl(221, 83%, 53%)', foreground: 'hsl(0, 0%, 100%)' },
    success: { DEFAULT: 'hsl(142, 76%, 36%)', foreground: 'hsl(0, 0%, 100%)' },
    warning: { DEFAULT: 'hsl(38, 92%, 50%)', foreground: 'hsl(0, 0%, 0%)' },
    destructive: { DEFAULT: 'hsl(0, 84%, 60%)', foreground: 'hsl(0, 0%, 100%)' },
    /* Estados interactivos */
    interactive: {
      hover: 'opacity-80',
      active: 'opacity-60 scale-[0.98]',
      focus: 'ring-2 ring-primary ring-offset-2',
      disabled: 'opacity-50 pointer-events-none',
    }
  },
  transitionDuration: { 'fast': '150ms', 'normal': '200ms', 'slow': '300ms' },
  transitionTimingFunction: { 'spring': 'cubic-bezier(0.34, 1.56, 0.64, 1)' }
}
```

---

### 5.5 Responsive Breakpoints (Tailwind Default + Extensiones)

| Breakpoint | Ancho | Uso Principal |
|------------|-------|---------------|
| `sm` | 640px | Sidebar colapsable a drawer, tablas → cards apiladas |
| `md` | 768px | Kanban 2 columnas, matriz scroll horizontal |
| `lg` | 1024px | Layout principal: Sidebar fija (280px) + Content fluido |
| `xl` | 1280px | Dashboard 3 columnas, grafo trazabilidad full-width |
| `2xl` | 1536px | Story Map ancho completo, matriz 2D sin scroll |

**Estrategia Mobile-First:** Sidebar → `lg:hidden` + `fixed inset-y-0 left-0 z-50 w-72` (drawer), Tablas → `block md:table` con `overflow-x-auto`, Gráficos → `aspect-video` contenedor responsive.

---

### 5.6 Performance y Core Web Vitals Targets

| Métrica | Target | Estrategia |
|---------|--------|------------|
| **LCP** | < 2.5s | SSR/SSG (Next.js App Router), preload fonts, hero images optimizadas (next/image), critical CSS inline |
| **INP** | < 200ms | Code splitting por ruta, `useTransition` para updates pesados, virtualización listas, web workers para export/import |
| **CLS** | < 0.1 | Aspect-ratio en imágenes/gráficos, skeleton loaders, font-display: swap, reservar espacio ads/notificaciones |
| **TTFB** | < 600ms | Edge caching (Vercel/Cloudflare), API Response caching (TanStack Query staleTime), DB connection pooling |

---

## 6. Stack Tecnológico Resumido

| Capa | Tecnología | Versión | Justificación |
|------|------------|---------|---------------|
| **Frontend Framework** | Next.js 15 (App Router) | 15.x | SSR/RSC, Server Actions, Streaming, Turbopack |
| **UI Library** | shadcn/ui + Radix UI | Latest | Accesible, composable, themable, Tailwind-native |
| **Styling** | Tailwind CSS | 3.4+ | Utility-first, design tokens, dark mode, JIT |
| **State (Server)** | TanStack Query | 5.x | Cache, invalidation, optimistic, prefetch, devtools |
| **State (Client)** | Zustand | 4.x | Simple, atomic, no providers, TypeScript-first |
| **Forms** | React Hook Form + Zod | 7.x / 3.x | Performance, validation schema-driven, DX |
| **Tables/Virtualization** | TanStack Table v8 + TanStack Virtual | 8.x / 3.x | Headless, extensible, virtualizado 2D |
| **Graph/Visualization** | Cytoscape.js + dagre | 3.x / 1.x | Graph theory layouts, WebGL renderer, extensible |
| **Rich Text** | TipTap (ProseMirror) | 2.x | Extensible, collaborative-ready, JSON output |
| **Charts** | Recharts | 2.x | React-native, composable, accessible, tree-shakable |
| **Date/Time** | date-fns + @internationalized/date | 3.x / 3.x | Immutable, i18n, tree-shakable, no moment.js |
| **Backend/API** | NestJS / Next.js Server Actions | 10.x / 15.x | Modular, DI, guards, pipes, OpenAPI auto-gen |
| **Database** | PostgreSQL 16 + Prisma ORM | 16 / 5.x | ACID, JSONB, full-text search, type-safe ORM |
| **Cache/Session** | Redis 7 (Valkey) | 7.x | Session store, rate limit, query cache, pub/sub |
| **Auth** | NextAuth.js v5 / Keycloak | 5.x / 24.x | SSO, OIDC, SAML, MFA, fine-grained RBAC |
| **Event Bus** | Kafka (Redpanda) / RabbitMQ | 3.x / 3.x | Outbox pattern, event sourcing ready, replay |
| **File Storage** | MinIO (S3-compatible) | Latest | On-prem / cloud agnostic, versioning, lifecycle |
| **Testing** | Vitest + Playwright + Testing Library | Latest | Unit/Integration/E2E, fast, TypeScript-native |
| **CI/CD** | GitHub Actions + ArgoCD | - | GitOps, preview deployments, progressive delivery |
| **Observability** | OpenTelemetry + Grafana + Loki + Tempo | - | Traces, metrics, logs unificados, sampling |

---

## 7. Próximos Pasos (Roadmap Sugerido)

| Sprint | Entregable | Criterio de Aceptación |
|--------|------------|------------------------|
| **Sprint 0** | Setup repo, CI, infra base (PostgreSQL, Redis, Keycloak), Next.js + NestJS scaffold | `pnpm dev` levanta todo; `pnpm test` pasa; deploy preview funciona |
| **Sprint 1** | Autenticación, RBAC, Proyectos, Miembros | Login SSO, 4 roles funcionales, CRUD proyectos, invitación email |
| **Sprint 2** | Módulo Entrevistas (CRUD, Wizard, Acta editor, Versionado) | Crear entrevista → acta versionada → exportar PDF |
| **Sprint 3** | Historias de Usuario (Lista, Kanban, Wizard INVEST, Story Map) | Backlog completo con drag-drop, estimación, priorización |
| **Sprint 4** | Requisitos RF/RNF (Editor estructurado, Plantillas ISO 25010, Jerarquía) | Crear RF/RNF desde HU, validación completitud, vincular patrones |
| **Sprint 5** | Trazabilidad (Matriz virtualizada, Grafo Cytoscape, Impacto, Cobertura) | Matriz 10k celdas fluida, grafo navegable, reporte impacto exportable |
| **Sprint 6** | Catálogo Patrones + Aplicaciones + ADR + Diagrama arquitectura | Catálogo poblado GoF+Arquitectónicos, ADR generado, diagrama Mermaid |
| **Sprint 7** | Línea Base (Crear, Diff, Firma digital, Export PDF/Word/Excel) | Baseline firmada 3 roles, diff visual, documento profesional |
| **Sprint 8** | Vista Cliente (Dashboard, Revisión HU, Comentarios, Firma baseline) | Cliente accede sin login (magic link), aprueba/rechaza, firma |
| **Sprint 9** | Administración, Auditoría, Plantillas, Configuración, Performance | Admin gestiona todo, auditoría inmutable, LCP<2.5s, INP<200ms |
| **Sprint 10** | Hardening, Tests E2E críticos, Documentación, Onboarding, Go-Live | Cobertura >80%, 0 critical bugs, runbook ops, training completado |

---

## 8. Referencias y Estándares Aplicados

| Estándar / Referencia | Uso en SGR |
|----------------------|------------|
| **ISO/IEC/IEEE 29148** | Plantillas actas, atributos calidad requisitos, proceso elicitation |
| **ISO/IEC 25010 (SQuaRE)** | Modelo calidad RNF, métricas, checklist verificación |
| **IEEE 830 / 12207** | Estructura SRS, gestión configuración, trazabilidad |
| **INVEST (Bill Wake)** | Checklist refinamiento Historias de Usuario |
| **MoSCoW / WSJF / Kano** | Priorización backlog |
| **Gherkin / BDD** | Criterios de aceptación ejecutables |
| **DDD (Evans, Vernon)** | Arquitectura dominio: Aggregates, VO, Domain Events, Repositories |
| **Clean Architecture (Martin)** | Separación capas, Dependency Rule, Use Cases |
| **Hexagonal / Ports & Adapters (Cockburn)** | Adaptadores BD, Auth, Notificaciones, UI |
| **GoF Design Patterns** | Catálogo patrones aplicados con trazabilidad |
| **PoEAA (Fowler)** | Patrones empresariales: Repository, Unit of Work, Data Mapper |
| **WCAG 2.1 AA** | Accesibilidad frontend obligatoria |
| **OWASP ASVS L2** | Seguridad aplicación (auth, input validation, crypto, logging) |
| **Semantic Versioning 2.0** | Versionado baselines, API, catálogo patrones |
| **Conventional Commits** | Historial git semántico, changelog automático |

---

---

*Fin del documento `docs/requerimientos.md`*  
*Generado como especificación base para el Sistema de Gestión de Requisitos (SGR)*  
*Próxima revisión: Sprint 0 Planning*