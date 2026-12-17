# Backrooms run format

The definitions and validators live in [schema.ts](../src/save/schema.ts). This release uses file version 3 and IndexedDB version 1. The two numbers advance independently.

## Storage and recovery

The `archive` object store in `backrooms.runs` uses numeric keys 0 (automatic) and 1 through 3 (manual). A row contains `current` and an optional `backup`, each a complete file. A read/write transaction reads the old row, selects its latest valid file and writes that file as the backup with the new current file. Failure leaves the previous transaction intact. Recovery and migration operate on copies. Delete removes the pair. A separate `pack:<unsigned seed>` key retains the per-world inventory across restarts. Old localStorage supply and arrival keys are read for compatibility. Graphics, audio, bindings, guidance and comfort preferences are shared and excluded from exports.

## JSON file

The UTF-8 file contains `version`, `preview`, `run` and `checksum`. Compute the eight lowercase hexadecimal digits with 32-bit FNV-1a over the UTF-16 code units of JSON.stringify applied to the first three fields in that order, retaining nested property order. The checksum detects accidental changes. It provides no authentication. Imports are limited to 16 MB. Invalid data is rejected before the slot transaction.

Version 1 is the pre-journal format of this expansion. Migration 1 to 2 initializes an empty `book`. Migration 2 to 3 leaves the optional `water` field absent for a dry start with full breath and a fresh schedule. Older seven-number prop poses remain valid. Previously released builds only had partial per-world persistence. Unknown future versions fail closed. The worker checks the checksum before migration, validates the resulting fields and regenerates the preview metadata and checksum.

| Field | Meaning |
| --- | --- |
| preview | name, time in epoch milliseconds, seconds played, seed, progress string and picture (JPEG data URL or empty) |
| run.seed, level, storey, x, z | Unsigned world seed, base level 0 through 10, signed storey and position in metres. A named sublevel is determined by level and storey. |
| yaw, pitch, roll, lean, eye, height, lowered | Radians, lateral offset, camera and stance heights in metres, lowered flag |
| seconds, clock, mercy | Play time, world clock and remaining grace in seconds. Load grants at least 30 seconds. |
| battery, stamina, hasTorch, torch, exhausted | Two fractions and three equipment or exertion flags |
| deaths, catches, discoveries | Fatal falls (also the lens damage source), catches and exterior discoveries |
| pack | Existing serialized array of collected level/storey/chunk IDs, slip indices 0 through 5 and remaining battery and drink counts. Use decrements a stack while its pickup stays collected. The reserved ID `marker` unlocks ink. An optional fourth array holds up to 512 strokes when this ID is present. Earlier three-element packs load with no marks. |
| directory, seen, intro, rareUsed | Pairs of fast-travel labels and floor positions (optional swimRoute equal to swim), arrival IDs, opening completion and whether the rare shortcut was used |
| motion | Null or time, mounted, elapsed, travelled, reveal and return floor position (back) |
| water | Optional. Contains y (eye elevation in metres or null), vx, vy, vz in m/s, air fraction, passage flag, elapsed and due seconds for this floor, and floods. |
| water.floods | At most 64 records. Each contains level, storey, room centre x and z, time since warning in seconds, peak height in metres, rise duration in seconds and residual height rest. Reconstruct height using the 14 second warning, rise, 153 second hold and 76 second drawdown. Inactive floors retain their water state. |
| cover | Null or original entry pose x, y, z, yaw, pitch and roll. Reconstruct the hiding spot from actual geometry. |
| task | kind, step (number completed), difficulty from 0 to 2, hints in order. Regenerate the objective pocket and targets from these values. |
| book | distance in metres, places and actors as arrays of id, count, caught, facts and picture, plus events and goods string lists |
| changes | Sparse array of chunk, id, t and v. Chunk is level/storey/i/j with level 12 reserved for Motion. IDs are prop kind and source index or a door pivot. t orders writes. v contains either x, y, z, quaternion x, y, z, w and optionally soaking seconds, a locker hinge angle in radians, or one wooden door state. |

Wooden doors use `wood:<x>:<z>` with hinge coordinates rounded to millimetres. A passage uses the chunk on the positive side for both floors. For phase p from 0 (closed) to 1 (open), store 0 or 1 when stationary, 2 + p when opening, 4 + p when pushed open slowly by the Heavy, and -1 - p when closing. Missing entries use the generated starting position. This uses the existing one-number delta format.

A chunk holds at most 64 changes. The global limit is 2,048. The oldest entry of a distant chunk is removed first when the global budget fills. Pickup records and objective progress live outside this budget. Loose-body velocities, held inputs, active enemies and transient sound playback are deliberately excluded.

### Wall marks

Each stroke stores level, storey, x, y, z, yaw, radius and points. Position is a surface anchor in metres. Yaw is the outward normal angle in radians. A positive radius up to 0.108 m describes an X with empty points. Zero radius describes a freehand line of 2 to 192 integer pairs in local millimetres, starting at [0, 0]. The horizontal axis is (cos yaw, 0, -sin yaw) and vertical is world up. Each coordinate has magnitude below 30000 and changes by at most 450 per sample. The optional field uses the existing pack checksum coverage and the same per-seed archive as other supplies.
