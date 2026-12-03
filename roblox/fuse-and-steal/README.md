# Fuse & Steal: prototype

You hatch creatures, they earn coins every second (even while you're offline),
you fuse two into a random hybrid that can roll a rare mutation,
and you steal other players' creatures and carry them home before the owner catches you.

## Open it in Roblox Studio (easiest)

1. Download **`FuseAndSteal.rbxlx`** from this folder.
2. In Roblox Studio: **File → Open from File…** and pick it.
3. Press **Play**.

To test stealing you need 2 players. Go to the **Test** tab, set **Clients and Servers** to **2 Players** and press **Start**.

Saving only works in Studio after **Game Settings → Security → Enable Studio Access to API Services**
(the place must be published first). Without it you'll see "Saving is off this session" and everything else still works.

## What's in it

| Feature | How it works |
|---|---|
| Plots | 8 bases arranged in a ring, built by the code. Each player gets one and spawns on it. A 9th player is told the server is full. |
| Hatching | **Buy Egg** (25 coins) gives one of 5 creatures: Blobby, Sparkfin, Mossback, Glimmerbat, Voltusk. |
| Income | Every creature pays its `+N/s` every second. Shown on the leaderboard and at the top of the screen. |
| Fusion | Open **Creatures**, pick 2, press **Fuse** (10 coins). The head of the first + tail of the second make a new creature. Its income is (A + B) × a mutation bonus (×1 to ×15). Legendary and Cosmic fusions are announced to the whole server. |
| Stealing | Hold **E** on someone else's creature. You carry it (slowed down) and have 45s to reach your own base. If the owner touches you, or you die, reset or run out of time, it goes back to the owner. |
| Lock | **Lock Base** blocks steals for 20s and has a 60s recharge. A blue shield shows while it's up. |
| Selling | Pick 1, then **Sell** for 10× its income. Frees a slot (10 slots per base). |
| Saving | Coins and creatures are saved with DataStores, and you get 50% of your income for time away (up to 2 hours). |

All the numbers are in `src/shared/Config.luau` (economy) and `src/shared/Creatures.luau`
(creatures, hatch chances, mutation odds).

## Built to survive the risky moments

These are all covered by automated tests (see below):

- **Spamming buttons or sending junk from a hacked client** (wrong types, huge strings, other players' IDs) does nothing.
- **Exploiters can't steal from across the map** (the server checks you're next to the creature)
  **or teleport home** (delivery faster than walking speed is refused).
- **Two thieves grabbing the same creature in the same frame:** only one gets it.
- **Owner sells or fuses a creature while it's being stolen:** the steal fails cleanly.
- **Thief leaves, dies or resets mid-steal:** the creature goes straight back to the owner.
  If the owner's base filled up meanwhile, they get its sell value in coins instead.
- **Owner leaves mid-steal:** the thief gets it *before* the owner is saved, so it can't end up in both saves.
- **Autosave or server crash mid-steal:** the creature is still saved as the owner's, so it's never lost.
- **Server shutdown mid-steal:** every carry is cancelled first, then everyone is saved.
- **DataStore down when you join:** you can still play, but your real save is never overwritten with fresh data.
- **Saving fails:** a warning is logged and nothing crashes.
- **Leaving while your data is still loading:** no crash, and nothing is saved.
- **Corrupt or old save data** (missing fields, wrong types, too many creatures, clock in the future)
  is cleaned up on load. Extra creatures are paid out as coins.

## Files

```
src/shared/Config.luau          -> ReplicatedStorage.Shared.Config          (ModuleScript)
src/shared/Creatures.luau       -> ReplicatedStorage.Shared.Creatures       (ModuleScript)
src/shared/GameLogic.luau       -> ReplicatedStorage.Shared.GameLogic       (ModuleScript)  every game rule
src/server/Main.server.luau     -> ServerScriptService.Server.Main          (Script)
src/server/State.luau           -> ServerScriptService.Server.State         (ModuleScript)
src/server/PlotService.luau     -> ServerScriptService.Server.PlotService   (ModuleScript)
src/server/DataService.luau     -> ServerScriptService.Server.DataService   (ModuleScript)
src/server/StealService.luau    -> ServerScriptService.Server.StealService  (ModuleScript)
src/client/UI.client.luau       -> StarterPlayer.StarterPlayerScripts.Client.UI (LocalScript)
FuseAndSteal.rbxlx              -> all of the above in one place file, built with Rojo
tests/                          -> automated tests (not part of the game)
```

### Other ways to load it

- **Rojo (live sync while editing):** run `rojo serve` here and click **Connect** in the Rojo Studio plugin.
  To rebuild the place file, run `rojo build default.project.json -o FuseAndSteal.rbxlx`.
- **Copy and paste:** recreate the tree above in Studio by hand. Script names must match exactly,
  because scripts find each other by name.

## Tests

Run every test with one command (needs Python 3 and the [Luau CLI](https://github.com/luau-lang/luau/releases)):

```bash
./run_tests.sh
```

| Suite | What it checks |
|---|---|
| Roblox API check | Every class, property, method, service and Enum value the game uses exists in Roblox's API (`tests/check_roblox_api.py`) |
| `Creatures.test` | Hatch and mutation odds match the settings (20,000 rolls each), fused names and income |
| `GameLogic.test` | Every rule and edge case above, plus a 20,000-action random soak test that checks nothing is ever duplicated or lost, no base overflows and no coins go negative |
| `Server.sim` | Runs the **real server scripts, unmodified**, inside a small fake Roblox engine (`tests/RobloxMock.luau`) with virtual time, and plays through joins, steals, chases, resets, exploits, players leaving mid-steal, DataStore failures, a full server and shutdown |
| `Client.sim` | Runs the **real UI script** for one player and clicks through it: buttons, selecting, fusing, selling, lock countdown, messages, and being robbed while something is selected |

Each suite was also checked by planting bugs in the game on purpose and confirming the tests caught them.

## What the tests can't prove

The fake engine has no physics, rendering or networking. The API check catches misspelled names,
but not every rule Roblox enforces (read-only properties, for example). What that leaves for you to check in Studio:

- How it looks and feels: plot layout, labels, the UI on different screen sizes, whether chasing is fun.
- Real movement and physics: walking, jumping, the carried creature welded above your head.
- Anything Roblox does differently from the fake engine. If something breaks, the **Output** window names the script and line.

## Known limits (fix before a public launch)

- **No DataStore session locking.** Hopping to a new server within seconds could load slightly old data.
  Switch to a library such as ProfileStore before launch.
- The lock shield is only a visual. Steals are blocked by the server check, not by a wall.
- Creatures are coloured balls. Swap in real models once the loop is fun.
- No monetization, trading or daily rewards yet. Add them after the core loop is proven.

## What to test with friends (the only question that matters right now)

1. Do people fuse again straight after their first fusion?
2. Does getting robbed make them chase, or quit?
3. Do they come back the next day without being asked?
