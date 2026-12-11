# VDA5050 Core

**Repo:** [`ros-industrial/vda5050_core`](https://github.com/ros-industrial/vda5050_core)

C++ and Python libraries for implementing the
[VDA5050 specification](https://github.com/VDA5050/VDA5050) across AGVs, AMRs and fleet
control systems.

## What it is

[VDA5050](https://www.vda.de/en/topics/automotive-industry/vda-5050) is an open,
vendor-neutral standard that defines a common interface between a **central master
control** and **AGVs / AMRs**, carried over MQTT as JSON messages (`order`, `state`,
`connection`, `instantActions`). `vda5050_core` implements **v2.0.0** of that
specification as an embeddable library — it can be used in standalone native C++ drivers,
ROS 2 packages, or Python-based systems.

## Features

| Area        | Capabilities                                                                                                                 |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **Core**    | MQTT transport abstraction, protocol message types, JSON (de)serialization, specification validation, asynchronous execution |
| **Client**  | Order processing, navigation / action / localization callbacks, robot state reporting, Open-RMF migration                    |
| **Master**  | Robot onboarding & offboarding, layout loading, order and instant-action assignment, event-based callbacks                   |
| **Layouts** | Layout Interchange Format (LIF) support                                                                                      |

## In the demo stack

The deployed service in the demo is the VDA5050 **bridge** — the seam where AGV
communication (orders and state over MQTT) meets the rest of the system. It plays the
**master**: it issues and stitches orders to AGVs and tracks their state.

**Image:** `vda5050_fiware:latest` · **Container:** `vda5050_fiware`

> 🚧 **Active development.** The current VDA5050 integration is an early, evolving
> implementation. It's good enough to drive robots over MQTT for the demos, but order
> stitching, state handling, and the broader data-model mapping are being actively
> reworked. Expect this to grow — see [Future development](#future-development).

## Master vs client

VDA5050 is a master/client protocol, and `vda5050_core` provides both sides:

| Side       | Who plays it                                                                   | Responsibility                                                     |
| ---------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| **Master** | the bridge in the demo, your fleet control system in production                | Issues and stitches **orders**, tracks AGV **state**               |
| **Client** | the AGV — real robot or the [UE5 simulation](/services/unreal_engine/overview) | Receives orders over MQTT, executes them, publishes **state** back |

## How it fits (MQTT layer)

Everything here happens over Mosquitto (`:1883`). The master publishes orders to the AGV
and listens for state; you can inject at two points:

```mermaid
flowchart LR
    CMD["command_updates<br/>(send_command.py)"] -->|trigger| M["Master<br/>vda5050_fiware"]
    M -->|"uagv/v2/&lt;mfr&gt;/&lt;serial&gt;/order"| AGV["AGV / UE5 sim<br/>(client)"]
    ORD["send_order.py"] -->|"order (direct)"| AGV
    AGV -.->|state| M
```

- **`send_command.py`** — fakes the master's command channel (`command_updates`); the
  master looks up each node in its map and emits the real stitched order.
- **`send_order.py`** — publishes a VDA5050 order **straight to the AGV/sim**, bypassing
  the master entirely. The simplest way to make a robot move.

## Prerequisites

On the same Docker network (`rmf2_broker_rmf-network`):

- **mosquitto** — MQTT broker (`:1883`)

## Run

Use **`start_environment_tmux.sh`** as the main launcher — it brings up the whole
environment, and VDA5050 comes up as part of it (step 6):

```bash
cd ~/ros_industrial_ws/ros_industrial_demo/launch
./start_environment_tmux.sh


# The standalone control script just starts the VDA5050 bridge on its own, kept here
# for reference, but prefer the launcher above
# ./rmf2_res_vda5050_control.sh start    # starts only the VDA5050 bridge
```

## Try it directly (send to test)

![Demo_Vda5050](/demo/vda5050-step-01.gif)

Helper scripts live in `~/ros_industrial_ws/ros_industrial_demo/test_scripts/vda5050`
(one-time: `pip install paho-mqtt`).

```bash
cd ~/ros_industrial_ws/ros_industrial_demo/test_scripts/vda5050

# creates a command_updates to the vda5050 master (MQTT)
./send_command.py 10 P619 P585 P551 P517 P483 P484 P518 P552 P586 P620

# drive the sim directly, vda5050 client (MQTT)
./send_order.py 10 P619 P585 P551 P517 P483 P484 P518 P552 P586 P620
```

> **Why these P-nodes?** `send_command.py` needs an **edge** between each consecutive pair —
> the map is a **34-wide grid**, so `P<n>` only links to `P<n±1>` (row) and `P<n±34>` (column).
> The route above is one connected chain. An arbitrary jump (e.g. `P123 P501 P619`) has no
> edge, so the master drops the rest and the robot stops at the first node. `send_order.py`
> sends directly to the simulation, bypassing the master, so any list of P-nodes works.

Watch what's happening on the wire:

```bash
mosquitto_sub -h localhost -p 1883 -t 'uagv/#' -v    # all VDA5050 traffic
```

> The master only emits an order from `send_command.py` once the AGV is **discovered**
> (online and publishing state) and every node exists in its loaded map. If nothing
> moves, fall back to `send_order.py`, which talks to the AGV directly.

## Future development

This bridge is the seam where heterogeneous AGVs become controllable through one
interface, and it's where most upcoming work lands:

- **Robust order stitching** — hardening sequence-id / orderId / updateId handling so
  long order streams never corrupt.
- **Fuller VDA5050 coverage** — more actions, instantActions, and richer state.
- **Cleaner data-model mapping** — a consistent AMR model so dashboards and MAPF read
  one shape regardless of robot vendor.

> 🧭 **Future implementation target.** The direction for this bridge is the
> [ros-industrial/vda5050_core](https://github.com/ros-industrial/vda5050_core)
> project — a VDA5050 implementation we intend to build on going forward.

## Troubleshooting

```bash
docker logs vda5050_fiware --tail 50          # expect periodic "state" lines
```

If robots never move, confirm the bridge and the AGV/sim can both reach
`mosquitto:1883` on the shared network, and that the sim is online.

## API reference

- [C++ API reference](/modules/vda5050_core/references/cpp/index.md)
- [Python API reference](/modules/vda5050_core/references/python/index.md)
