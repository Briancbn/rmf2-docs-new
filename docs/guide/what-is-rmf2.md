# What is RMF Industrial (RMF2)?

RMF2.0 is inspired by the [Open-RMF](https://www.open-rmf.org/) project, where
**interoperability** across a mixed fleet is the central concern.

It provides **open-source tooling for distinct, composable modules** that together make up
a fleet management system for **manufacturing and logistics** — letting heterogeneous
robots and devices (AGVs, robotic arms, conveyors, racks) work as one fleet.

## What it offers

Each capability is an independent, swappable module, shipped as its own Docker image:

### Simulation & Digital Twin

Large-scale photorealistic simulation / digital twin in **Unreal Engine**, standing in for
the physical robots. → [Unreal Engine](/services/unreal_engine/overview)

### VDA5050 Support

Out-of-the-box support and tooling for VDA5050 compatibility. → [VDA5050 Core](/services/vda5050_core/overview)

### Multi-Agent Path Finding and Execution

Scalable route planning and deterministic execution. → [RES MAPF](/services/res_mapf/overview)

### Workflow Orchestration

Effortless workflow definition and customization. → [Task Orchestrator](/services/rmf2_task_orchestrator/overview)

### Task Scheduling

Highly efficient task scheduling for machines, humanoids and mobile robots. → [Scheduler](/services/rmf2_scheduler/overview)

### Web Dashboard & UI

React library and sample web dashboard for monitoring and control. → [Web UI](/services/rmf2_ui/overview)

## Why it's built this way

Splitting the system into distinct microservices keeps each concern — path finding, task
orchestration, AGV protocol, simulation — independent and replaceable. You can swap, test,
or deploy any module on its own, and continuously ship isolated features without disturbing
the rest of the fleet.

| Module                                                         | Repo                     | Image                                       |
| -------------------------------------------------------------- | ------------------------ | ------------------------------------------- |
| [Unreal Engine](/services/unreal_engine/overview)              | `simulation/`            | UE5 packaged binary                         |
| [VDA5050 Core](/services/vda5050_core/overview)                | `vda5050_fiware_repo`    | `vda5050_fiware_repo-vda5050_fiware:latest` |
| [RES MAPF](/services/res_mapf/overview)                        | `mapf_unified_repo`      | `mapf_unified:latest`                       |
| [Task Orchestrator](/services/rmf2_task_orchestrator/overview) | `task_orchestrator_repo` | `task_orchestrator:latest`                  |
| IOCS broker stack                                              | `rmf2_broker_repo`       | Scorpio / Redis / RabbitMQ / Postgres       |
| [Scheduler](/services/rmf2_scheduler/overview)                 | `rmf2_scheduler`         | _not in demo yet_                           |
| [Web UI](/services/rmf2_ui/overview)                           | `rmf2-ui`                | _not in demo yet_                           |

> All containers share the Docker network `rmf2_broker_rmf-network`.

See [Architecture](/guide/architecture) for how the modules fit together.
