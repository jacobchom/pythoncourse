-- Run with (from roblox/fuse-and-steal):
--   python3 tests/bundle_sources.py
--   luau tests/Server.sim.luau
-- Boots the REAL server scripts inside RobloxMock and plays through risky moments:
-- spam, stealing, chases, resets, leaving mid-steal, failed saves, full servers, shutdown.
local mock = require("./RobloxMock")
local Config = require("../src/shared/Config")
local V3 = mock.Vector3

local passed, failed = 0, 0
local function check(name, cond)
	if cond then
		passed += 1
	else
		failed += 1
		print("FAIL: " .. name)
	end
end
local function section(name)
	print("-- " .. name)
end
local function contains(list, needle)
	for _, s in list do
		if string.find(s, needle, 1, true) then
			return true
		end
	end
	return false
end
local function count(t)
	local n = 0
	for _ in t do
		n += 1
	end
	return n
end

-- Join, spawn and let the server put the player on their base.
local function joinAndSpawn(name)
	local p = mock.join(name)
	mock.spawn(p)
	mock.advance(0.5)
	return p
end

local function ownPlotPos(p)
	return mock.plotCenter(p) + V3.new(0, 3, 0)
end

-- Stand next to `owner`'s base, but more than CATCH_DISTANCE from wherever they are.
local function standAtBase(thief, owner)
	mock.moveTo(thief, mock.plotCenter(owner) + V3.new(0, 3, 0))
	mock.moveTo(owner, V3.new(0, 3, 0)) -- owner far away in the middle of the map
end

-- Walk up to the creature and hold its Steal prompt (the server checks distance).
local function steal(prompt, thief)
	mock.moveTo(thief, prompt.Parent.Position + V3.new(0, 0, 2))
	mock.triggerPrompt(prompt, thief)
end

---------------------------------------------------------------- Boot
section("boot")
mock.start()
check("no errors on boot", #mock.errors == 0)
check("8 plots built", #mock.workspace:FindFirstChild("Plots"):GetChildren() == Config.PLOT_COUNT)
check("baseplate created", mock.workspace:FindFirstChild("Baseplate") ~= nil)
check("remotes created", mock.ReplicatedStorage:FindFirstChild("Remotes") ~= nil)

---------------------------------------------------------------- First join
section("first join")
local alice = joinAndSpawn("Alice")
check("alice has a plot", mock.plotOf(alice) ~= nil)
check("starter creature on the base", #mock.promptsOf(alice) == 1)
check("starting coins", mock.leaderstat(alice, "Coins") == Config.START_COINS)
check("per-second shown", mock.leaderstat(alice, "Per Second") == 1)
check("spawned onto own plot", (mock.rootOf(alice).Position - mock.plotCenter(alice)).Magnitude < Config.PLOT_SIZE)
local inv = mock.lastInventory(alice)
check("UI got the inventory", inv ~= nil and #inv.creatures == 1)

mock.advance(10)
check("10s of income", mock.leaderstat(alice, "Coins") == Config.START_COINS + 10)

---------------------------------------------------------------- Spam and junk from a hacked client
section("spam and junk input")
mock.messages(alice)
for _ = 1, 20 do
	mock.fire(alice, "BuyEgg")
end
mock.advance(0.05)
check("20 instant egg clicks buy only 1", #mock.promptsOf(alice) == 2)

local junk = { nil, 0, -1, 1e308, 0 / 0, true, {}, { id = "x" }, string.rep("A", 100000), "GUID-999999" }
for i = 1, #junk + 1 do
	mock.advance(Config.ACTION_COOLDOWN + 0.01)
	mock.fire(alice, "Fuse", junk[i], junk[(i % #junk) + 1])
	mock.advance(Config.ACTION_COOLDOWN + 0.01)
	mock.fire(alice, "Sell", junk[i])
end
mock.advance(Config.ACTION_COOLDOWN + 0.01)
mock.fire(alice, "Lock", "extra", "args", {})
check("junk input causes no script errors", #mock.errors == 0)
check("junk input changed nothing", #mock.promptsOf(alice) == 2)
mock.advance(Config.LOCK_DURATION + 1)

---------------------------------------------------------------- Buy, fuse, sell through the real remotes
section("buy, fuse, sell")
mock.advance(60) -- earn some coins
local before = mock.leaderstat(alice, "Coins")
local ids = {}
for _, c in mock.lastInventory(alice).creatures do
	table.insert(ids, c.id)
end
mock.advance(0.3)
mock.fire(alice, "Fuse", ids[1], ids[2])
mock.advance(0.05)
check("fuse turned 2 into 1", #mock.promptsOf(alice) == 1)
check("fuse took the fee", mock.leaderstat(alice, "Coins") <= before - Config.FUSE_COST + 1)
check("fuse message", contains(mock.messages(alice), "FUSION"))
check("no errors after fuse", #mock.errors == 0)

---------------------------------------------------------------- A clean steal
section("clean steal")
local bob = joinAndSpawn("Bob")
check("bob has a different plot", mock.plotOf(bob) ~= mock.plotOf(alice))
check("bob doesn't spawn on alice's plot", (mock.rootOf(bob).Position - mock.plotCenter(alice)).Magnitude > Config.PLOT_SIZE)
mock.messages(alice)
mock.messages(bob)

-- Start the steal 1 second before the next autosave (autosaves run every 60s from boot).
local nextAutosave = math.ceil(mock.clock / Config.AUTOSAVE_SECONDS) * Config.AUTOSAVE_SECONDS
mock.advance(nextAutosave - mock.clock - 1)
standAtBase(bob, alice)
local target = mock.promptsOf(alice)[1]
steal(target, bob)
mock.advance(0.05)
check("alice's base lost it", #mock.promptsOf(alice) == 0)
check("bob carries a creature", bob.Character:FindFirstChild("CarriedCreature") ~= nil)
check("bob is slowed", mock.walkSpeed(bob) == Config.CARRY_WALKSPEED)
check("alice was warned", contains(mock.messages(alice), "is stealing your"))

-- An autosave in the middle of the steal must still record it as Alice's.
mock.advance(2)
check("bob still carrying during the autosave", bob.Character:FindFirstChild("CarriedCreature") ~= nil)
local aliceSave = mock.saved(alice)
check("mid-steal autosave keeps it as alice's", aliceSave ~= nil and #aliceSave.creatures == 1)
check("bob's mid-steal save doesn't have it", mock.saved(bob) ~= nil and #mock.saved(bob).creatures == 1)

-- Standing still: the carry runs out of time.
mock.advance(Config.CARRY_TIMEOUT)
check("carry timed out", bob.Character:FindFirstChild("CarriedCreature") == nil)
check("timed-out steal returned to alice", #mock.promptsOf(alice) == 1)
check("bob's speed restored", mock.walkSpeed(bob) == Config.NORMAL_WALKSPEED)
check("bob told it took too long", contains(mock.messages(bob), "took too long"))

-- Now a real delivery.
standAtBase(bob, alice)
steal(mock.promptsOf(alice)[1], bob)
mock.advance(12) -- the walk home
mock.moveTo(bob, ownPlotPos(bob))
mock.advance(0.3)
check("delivered to bob's base", #mock.promptsOf(bob) == 2)
check("not on alice's base", #mock.promptsOf(alice) == 0)
check("bob told he got it", contains(mock.messages(bob), "You stole"))
check("alice told it's gone", contains(mock.messages(alice), "got away"))
check("no errors after steal", #mock.errors == 0)

---------------------------------------------------------------- Defences
section("defences")
-- Can't steal your own creature.
local bobPrompts = mock.promptsOf(bob)
steal(bobPrompts[1], bob)
mock.advance(0.05)
check("can't steal own creature", #mock.promptsOf(bob) == 2 and bob.Character:FindFirstChild("CarriedCreature") == nil)

-- Locked base.
mock.advance(0.3)
mock.fire(bob, "Lock")
mock.advance(0.05)
mock.messages(alice)
standAtBase(alice, bob)
steal(mock.promptsOf(bob)[1], alice)
mock.advance(0.05)
check("locked base can't be robbed", #mock.promptsOf(bob) == 2)
check("thief told it's locked", contains(mock.messages(alice), "locked"))
mock.advance(Config.LOCK_DURATION + 1)
check("bob told lock ended", contains(mock.messages(bob), "unlocked"))

-- Caught by the owner.
standAtBase(alice, bob)
steal(mock.promptsOf(bob)[1], alice)
mock.advance(0.05)
check("alice is carrying", alice.Character:FindFirstChild("CarriedCreature") ~= nil)
mock.moveTo(bob, mock.rootOf(alice).Position + V3.new(2, 0, 0))
mock.advance(0.3)
check("caught: back to bob", #mock.promptsOf(bob) == 2)
check("caught: alice empty-handed", alice.Character:FindFirstChild("CarriedCreature") == nil)
check("caught message", contains(mock.messages(alice), "caught by Bob"))

-- Thief dies mid-carry.
standAtBase(alice, bob)
steal(mock.promptsOf(bob)[1], alice)
mock.advance(0.05)
mock.kill(alice)
mock.advance(0.3)
check("thief died: back to bob", #mock.promptsOf(bob) == 2)
mock.removeCharacter(alice)
mock.spawn(alice)
mock.advance(0.5)
check("respawn lands on own base", (mock.rootOf(alice).Position - mock.plotCenter(alice)).Magnitude < Config.PLOT_SIZE)
check("respawn walk speed normal", mock.walkSpeed(alice) == Config.NORMAL_WALKSPEED)

-- Thief resets mid-carry (character removed straight away).
standAtBase(alice, bob)
steal(mock.promptsOf(bob)[1], alice)
mock.advance(0.05)
mock.removeCharacter(alice)
mock.advance(0.01)
check("thief reset: back to bob immediately", #mock.promptsOf(bob) == 2)
mock.spawn(alice)
mock.advance(0.5)
check("no errors in defences", #mock.errors == 0)

---------------------------------------------------------------- Exploits
section("exploits")
-- Hacked client fires a Steal prompt from across the map.
mock.moveTo(alice, ownPlotPos(alice))
mock.triggerPrompt(mock.promptsOf(bob)[1], alice)
mock.advance(0.05)
check("remote steal from far away refused", #mock.promptsOf(bob) == 2 and alice.Character:FindFirstChild("CarriedCreature") == nil)

-- Hacked client teleports home the instant it grabs a creature.
steal(mock.promptsOf(bob)[1], alice)
mock.advance(0.05)
check("teleporter grabbed it", alice.Character:FindFirstChild("CarriedCreature") ~= nil)
mock.moveTo(alice, ownPlotPos(alice))
mock.advance(0.3)
check("teleport delivery refused", #mock.promptsOf(bob) == 2)
check("teleporter got nothing", alice.Character:FindFirstChild("CarriedCreature") == nil)
check("teleporter told why", contains(mock.messages(alice), "impossibly fast"))
check("no errors from exploits", #mock.errors == 0)

---------------------------------------------------------------- Race: two thieves, one creature
section("two thieves, one creature")
local cara = joinAndSpawn("Cara")
standAtBase(alice, bob)
local contested = mock.promptsOf(bob)[1]
-- Both are standing at the creature and finish holding E in the same frame.
mock.moveTo(alice, contested.Parent.Position + V3.new(0, 0, 2))
mock.moveTo(cara, contested.Parent.Position + V3.new(0, 0, -2))
mock.triggerPrompt(contested, alice)
mock.triggerPrompt(contested, cara)
mock.advance(0.05)
local carriers = 0
for _, p in { alice, cara } do
	if p.Character:FindFirstChild("CarriedCreature") then
		carriers += 1
	end
end
check("only one thief got it", carriers == 1)
check("bob lost exactly one", #mock.promptsOf(bob) == 1)

---------------------------------------------------------------- Thief leaves mid-carry
section("thief leaves mid-carry")
-- Alice is carrying Bob's creature from the race. She quits.
local aliceId = alice.UserId
mock.leave(alice)
mock.advance(0.1)
check("bob got it back when the thief left", #mock.promptsOf(bob) == 2)
check("alice's plot released", mock.plotOf(alice) == nil)
local aliceFinal = mock.dsData["FuseAndSteal_v1"]["u_" .. aliceId]
check("alice saved on leave", aliceFinal ~= nil)
check("no errors when thief leaves", #mock.errors == 0)

---------------------------------------------------------------- Owner leaves mid-carry (duplication check)
section("owner leaves mid-carry")
standAtBase(cara, bob)
local stolenPrompt = mock.promptsOf(bob)[1]
local stolenId = stolenPrompt:GetAttribute("CreatureId")
steal(stolenPrompt, cara)
mock.advance(0.05)
check("cara carrying", cara.Character:FindFirstChild("CarriedCreature") ~= nil)
mock.leave(bob)
mock.advance(0.1)
check("cara got it when bob left", cara.Character:FindFirstChild("CarriedCreature") == nil)
check("cara's speed restored", mock.walkSpeed(cara) == Config.NORMAL_WALKSPEED)
local caraHasIt = false
for _, c in mock.lastInventory(cara).creatures do
	if c.id == stolenId then
		caraHasIt = true
	end
end
check("on cara's base", caraHasIt)
local bobSaveHasIt = false
for _, c in mock.saved(bob).creatures do
	if c.id == stolenId then
		bobSaveHasIt = true
	end
end
check("NOT in bob's save (no duplicate)", not bobSaveHasIt)
check("no errors when owner leaves", #mock.errors == 0)

---------------------------------------------------------------- Rejoin: data comes back, offline earnings paid
section("rejoin and offline earnings")
local bobSaved = mock.saved(bob)
mock.unixOffset += 600 -- 10 minutes pass in the real world
local bobBack = mock.join("Bob", bob.UserId) -- same account comes back
mock.spawn(bobBack)
mock.advance(0.5)
local income = 0
for _, c in bobSaved.creatures do
	income += c.income
end
local expectedOffline = math.floor(income * math.min(600, Config.OFFLINE_CAP_SECONDS) * Config.OFFLINE_RATE)
check("creatures restored", #mock.promptsOf(bobBack) == #bobSaved.creatures)
check("offline earnings message", contains(mock.messages(bobBack), "Welcome back"))
check("offline earnings paid", mock.leaderstat(bobBack, "Coins") >= bobSaved.coins + expectedOffline)

---------------------------------------------------------------- DataStore down
section("datastore failures")
mock.ds.failGet = true
mock.ds.errText = "StudioAccessToApisNotAllowed"
mock.dsData["FuseAndSteal_v1"]["u_777"] = { coins = 99999, creatures = {} } -- real progress exists
local daveReal = mock.join("Dave", 777)
mock.spawn(daveReal)
mock.advance(0.5)
check("failed load: told saving is off", contains(mock.messages(daveReal), "Saving is off"))
check("failed load: still playable", #mock.promptsOf(daveReal) == 1)
local setsBefore = mock.ds.sets
mock.ds.failGet = false
mock.leave(daveReal)
mock.advance(0.1)
check("failed load: real data NOT overwritten", mock.dsData["FuseAndSteal_v1"]["u_" .. daveReal.UserId].coins == 99999)
check("failed load: no save attempted", mock.ds.sets == setsBefore)

-- Saves failing (e.g. Roblox outage) must not crash anything.
mock.ds.failSet = true
mock.advance(Config.AUTOSAVE_SECONDS + 1)
check("failed autosave logs a warning", contains(mock.warnings, "Save failed"))
check("failed autosave causes no script errors", #mock.errors == 0)
mock.ds.failSet = false

---------------------------------------------------------------- Leaving during a slow load
section("leave while loading")
mock.ds.getDelay = 5
local eve = mock.join("Eve")
mock.advance(1)
mock.leave(eve)
mock.advance(10)
mock.ds.getDelay = 0
check("left during load: no errors", #mock.errors == 0)
check("left during load: plot released", mock.plotOf(eve) == nil)
check("left during load: nothing saved", mock.saved(eve) == nil)

---------------------------------------------------------------- Corrupt save
section("corrupt save")
mock.dsData["FuseAndSteal_v1"]["u_888"] = {
	coins = "lots",
	creatures = { { id = "x", head = "Blob", tail = "by", income = 0 / 0 }, "junk", { id = "ok", head = "Volt", tail = "usk", income = 15 } },
}
local frank = mock.join("Frank", 888)
mock.spawn(frank)
mock.advance(0.5)
check("corrupt save: no errors", #mock.errors == 0)
check("corrupt save: only the valid creature", #mock.promptsOf(frank) == 1)
local frankCoins = mock.leaderstat(frank, "Coins")
check("corrupt save: coins reset to start (plus at most one payout)", frankCoins == Config.START_COINS or frankCoins == Config.START_COINS + 15)

---------------------------------------------------------------- Server full
section("server full")
local crowd = {}
while true do
	local p = mock.join("Crowd" .. #crowd)
	mock.advance(0.1)
	table.insert(crowd, p)
	if rawget(p, "_kicked") then
		break
	end
	if #crowd > 20 then
		break
	end
end
check("extra player kicked when all plots are taken", rawget(crowd[#crowd], "_kicked") == true)
local taken = 0
for _, plot in mock.workspace:FindFirstChild("Plots"):GetChildren() do
	if plot:GetAttribute("OwnerUserId") then
		taken += 1
	end
end
check("every plot owned exactly once", taken == Config.PLOT_COUNT)
for _, p in crowd do
	mock.leave(p)
end
mock.advance(0.1)

---------------------------------------------------------------- Plot reuse after leaving
section("plot reuse")
local gina = joinAndSpawn("Gina")
check("fresh player sees only their own starter", #mock.promptsOf(gina) == 1)

---------------------------------------------------------------- Shutdown mid-steal
section("shutdown mid-steal")
standAtBase(gina, frank)
local shutdownPrompt = mock.promptsOf(frank)[1]
local shutdownId = shutdownPrompt:GetAttribute("CreatureId")
steal(shutdownPrompt, gina)
mock.advance(0.05)
check("gina carrying at shutdown", gina.Character:FindFirstChild("CarriedCreature") ~= nil)
mock.shutdown()
local inFrank, inGina = 0, 0
for _, c in mock.saved(frank).creatures do
	if c.id == shutdownId then
		inFrank += 1
	end
end
for _, c in mock.saved(gina).creatures do
	if c.id == shutdownId then
		inGina += 1
	end
end
check("after shutdown it's saved once, with its owner", inFrank == 1 and inGina == 0)
check("no errors at shutdown", #mock.errors == 0)

---------------------------------------------------------------- Summary
for _, e in mock.errors do
	print("SCRIPT ERROR: " .. e)
end
print(string.format("%d passed, %d failed (%d warnings)", passed, failed, #mock.warnings))
if failed > 0 or #mock.errors > 0 then
	error("simulation failed")
end
local _ = count
