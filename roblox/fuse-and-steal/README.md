# Fuse & Steal — first prototype

You hatch creatures, they earn coins every second (even while you're offline),
you fuse two into a random hybrid that can roll a rare mutation,
and you steal other players' creatures and carry them home before the owner catches you.

## What's in the prototype

| Feature | How it works |
|---|---|
| Plots | 8 bases arranged in a ring and built from code. Each player gets one and spawns on it. |
| Hatching | **Buy Egg** (25 coins) gives one of 5 creatures: Blobby, Sparkfin, Mossback, Glimmerbat, Voltusk. |
| Income | Every creature pays its `+N/s` every second. Shown in the leaderboard and at the top of the screen. |
| Fusion | Pick 2 in **Creatures** → **Fuse** (10 coins). The head of the first + tail of the second make a new creature. Its income is (A + B) × a mutation multiplier (×1 to ×15). Legendary and Mythic fusions are announced to the whole server. |
| Stealing | Hold **E** on someone else's creature for 1.5s. You carry it (slowed) and have 45s to reach your own plot. If the owner touches you, you die, you reset or time runs out, it goes back to the owner. |
| Lock | **Lock Base** blocks steals for 20s and has a 60s cooldown. A blue shield shows while it's up. |
| Selling | Pick 1 → **Sell** for 10× its income. Frees a slot (10 slots per base). |
| Saving | Coins and creatures are saved with DataStores, and you get 50% of your income for time away (up to 2 hours). |

All the numbers are in `src/shared/Config.luau` (economy) and `src/shared/Creatures.luau`
(creatures, drop rates, mutation odds).

## Files

```
src/shared/Config.luau          -> ReplicatedStorage.Shared.Config       (ModuleScript)
src/shared/Creatures.luau       -> ReplicatedStorage.Shared.Creatures    (ModuleScript)
src/server/Main.server.luau     -> ServerScriptService.Server.Main       (Script)
src/server/State.luau           -> ServerScriptService.Server.State      (ModuleScript)
src/server/PlotService.luau     -> ServerScriptService.Server.PlotService (ModuleScript)
src/server/DataService.luau     -> ServerScriptService.Server.DataService (ModuleScript)
src/server/StealService.luau    -> ServerScriptService.Server.StealService (ModuleScript)
src/client/UI.client.luau       -> StarterPlayer.StarterPlayerScripts.Client.UI (LocalScript)
tests/Creatures.test.luau       -> not used in Roblox; tests the logic with the Luau CLI
```

## Setup, option A: copy and paste (no extra tools)

1. Open Roblox Studio and create a new **Baseplate** place.
2. In **ReplicatedStorage**, add a **Folder** named `Shared`. Inside it add two **ModuleScripts**
   named `Config` and `Creatures`, and paste in the matching files.
3. In **ServerScriptService**, add a **Folder** named `Server`. Inside it add:
   - a **Script** named `Main` (paste `Main.server.luau`)
   - **ModuleScripts** named `State`, `PlotService`, `DataService`, `StealService`
4. In **StarterPlayer > StarterPlayerScripts**, add a **Folder** named `Client`
   with a **LocalScript** named `UI` (paste `UI.client.luau`).
5. Names must match exactly, because scripts find each other by name.

## Setup, option B: Rojo (live sync from this folder)

```bash
rojo serve
```

Then click **Connect** in the Rojo Studio plugin. `default.project.json` maps the folders as above.

## Testing it

- **Solo:** press **Play**. Buy eggs, fuse, sell, lock. Saving only works after
  *Game Settings > Security > Enable Studio Access to API Services*. Without it you'll see
  "Saving is off this session", and everything else still works.
- **Stealing needs 2 players:** go to the **Test** tab, set **Clients and Servers** to 2 players and press **Start**.
  Steal from one window and chase from the other.
- **Logic tests** (outside Studio, with the [Luau CLI](https://github.com/luau-lang/luau/releases)):

  ```bash
  luau tests/Creatures.test.luau
  ```

## Known limits (fine for a prototype, fix before launch)

- **Not yet run in Studio.** Every script compiles with the Luau compiler, and the creature/fusion
  logic passes its tests. The Roblox-specific parts (plots, prompts, UI, saving) have not been play-tested.
  If something breaks on first run, the Output window will name the line.
- If the **owner leaves** while their creature is being carried and the steal then fails,
  that creature is lost.
- No session locking on DataStores: joining a second server within seconds could load old data.
  Switch to ProfileStore before a public launch.
- The lock shield is only a visual. Steals are blocked by the server check, not by a wall.
- Creatures are coloured balls. Swap in real models once the loop is fun.
- No monetization, no trading and no daily rewards yet. Add them after the core loop is proven fun.

## What to test with friends (the only question that matters right now)

1. Do people fuse again straight after their first fusion?
2. Does getting robbed make them chase, or quit?
3. Do they come back the next day without being asked?
