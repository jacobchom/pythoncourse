-- Run with: luau tests/GameLogic.test.luau  (from roblox/fuse-and-steal)
-- Hammers the game rules at their weakest moments: exploits, races, leaving mid-steal, bad saves.
local Config = require("../src/shared/Config")
local Creatures = require("../src/shared/Creatures")
local GameLogic = require("../src/shared/GameLogic")

local nextId = 0
local Logic = GameLogic.new({
	config = Config,
	creatures = Creatures,
	newId = function()
		nextId += 1
		return "id" .. nextId
	end,
})

local function fakeRandom(seed)
	math.randomseed(seed)
	return {
		NextNumber = function(_self)
			return math.random()
		end,
		NextInteger = function(_self, lo, hi)
			return math.random(lo, hi)
		end,
	}
end
local rng = fakeRandom(7)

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

local function profileWith(n, coins)
	local p = Logic.newProfile()
	p.coins = coins or 0
	for _ = 1, n do
		table.insert(p.creatures, Logic.withId(Creatures.makeBase("Spark")))
	end
	return p
end

-- Count every creature id across all inventories, carried items included: nothing may vanish or clone.
local function census(profiles)
	local counts = {}
	local function add(id)
		counts[id] = (counts[id] or 0) + 1
	end
	for _, p in profiles do
		for _, c in p.creatures do
			add(c.id)
		end
		if p.carrying then
			add(p.carrying.creature.id)
		end
	end
	return counts
end
local function noDuplicates(profiles)
	for _, n in census(profiles) do
		if n > 1 then
			return false
		end
	end
	return true
end
local function totalCreatures(profiles)
	local n = 0
	for _ in census(profiles) do
		n += 1
	end
	return n
end

---------------------------------------------------------------- Buying
section("buying")
do
	local p = profileWith(0, Config.EGG_COST - 1)
	check("can't buy when 1 coin short", not Logic.buyEgg(p, rng))
	check("coins untouched when refused", p.coins == Config.EGG_COST - 1)

	p.coins = Config.EGG_COST
	check("can buy with exactly enough", Logic.buyEgg(p, rng))
	check("coins go to exactly 0", p.coins == 0)

	local full = profileWith(Config.SLOTS_PER_PLOT, 1000)
	check("can't buy into a full base", not Logic.buyEgg(full, rng))
	check("full base keeps its coins", full.coins == 1000)
	check("full base still has exactly max slots", #full.creatures == Config.SLOTS_PER_PLOT)
end

---------------------------------------------------------------- Fusing: bad and hostile input
section("fusing")
do
	local p = profileWith(2, 100)
	local a, b = p.creatures[1].id, p.creatures[2].id
	check("fuse same id twice refused", not Logic.fuse(p, a, a, rng))
	check("fuse nil refused", not Logic.fuse(p, nil, b, rng))
	check("fuse number ids refused", not Logic.fuse(p, 1, 2, rng))
	check("fuse table ids refused", not Logic.fuse(p, {}, {}, rng))
	check("fuse unknown id refused", not Logic.fuse(p, a, "not-mine", rng))
	check("nothing lost after bad fuses", #p.creatures == 2 and p.coins == 100)

	p.coins = Config.FUSE_COST - 1
	check("fuse refused when broke", not Logic.fuse(p, a, b, rng))
	check("broke fuse keeps both", #p.creatures == 2)

	p.coins = Config.FUSE_COST
	local ok, _, hybrid = Logic.fuse(p, a, b, rng)
	check("fuse works", ok and #p.creatures == 1 and p.coins == 0)
	check("hybrid has fresh id", hybrid.id ~= a and hybrid.id ~= b)
	check("parents gone after fuse", Logic.find(p, a) == nil and Logic.find(p, b) == nil)

	local full = profileWith(Config.SLOTS_PER_PLOT, 100)
	check("fuse works on a full base", Logic.fuse(full, full.creatures[1].id, full.creatures[2].id, rng))
	check("full base drops by one after fuse", #full.creatures == Config.SLOTS_PER_PLOT - 1)

	-- Someone else's creature can't be fused.
	local other = profileWith(1, 0)
	check("can't fuse another player's creature", not Logic.fuse(p, p.creatures[1].id, other.creatures[1].id, rng))
end

---------------------------------------------------------------- Selling
section("selling")
do
	local p = profileWith(1, 0)
	local id = p.creatures[1].id
	check("sell works", Logic.sell(p, id))
	check("sell pays income x multiplier", p.coins == 2 * Config.SELL_MULTIPLIER)
	check("double sell (spam) refused", not Logic.sell(p, id))
	check("double sell paid once", p.coins == 2 * Config.SELL_MULTIPLIER)
	check("sell nil refused", not Logic.sell(p, nil))
	check("sell table refused", not Logic.sell(p, {}))
end

---------------------------------------------------------------- Spam guard
section("spam guard")
do
	local p = Logic.newProfile()
	check("first action allowed", Logic.allowAction(p, 100))
	check("instant repeat blocked", not Logic.allowAction(p, 100.1))
	check("allowed after cooldown", Logic.allowAction(p, 100 + Config.ACTION_COOLDOWN + 0.01))
	local fresh = Logic.newProfile()
	check("first action at time 0 allowed", Logic.allowAction(fresh, 0))
end

---------------------------------------------------------------- Lock
section("lock")
do
	local p = Logic.newProfile()
	check("lock works", Logic.lock(p, 10))
	check("locked during", Logic.isLocked(p, 10 + Config.LOCK_DURATION - 0.1))
	check("unlocked after", not Logic.isLocked(p, 10 + Config.LOCK_DURATION))
	check("relock refused in cooldown", not Logic.lock(p, 10 + Config.LOCK_COOLDOWN - 1))
	check("relock allowed after cooldown", Logic.lock(p, 10 + Config.LOCK_COOLDOWN))
end

---------------------------------------------------------------- Stealing: the basic loop
section("steal basics")
do
	local owner = profileWith(3, 0)
	local thief = profileWith(0, 0)
	local all = { owner = owner, thief = thief }
	local id = owner.creatures[1].id

	check("can't steal from yourself", not Logic.startSteal(owner, owner, id, 0))
	check("can't steal with no owner", not Logic.startSteal(thief, nil, id, 0))
	check("can't steal a made-up id", not Logic.startSteal(thief, owner, "nope", 0))
	check("can't steal with a table id", not Logic.startSteal(thief, owner, {}, 0))

	check("steal starts", Logic.startSteal(thief, owner, id, 0))
	check("owner lost it", Logic.find(owner, id) == nil)
	check("still saved as the owner's while carried", owner.outgoing[id] ~= nil)
	check("no duplicates mid-carry", noDuplicates(all))
	check("can't carry two at once", not Logic.startSteal(thief, owner, owner.creatures[1].id, 0))

	local r = Logic.finishCarry(thief, true)
	check("delivered", r.delivered and Logic.find(thief, id) ~= nil)
	check("outgoing cleared on delivery", owner.outgoing[id] == nil)
	check("total creatures unchanged", totalCreatures(all) == 3 and noDuplicates(all))
	check("second finish is a no-op", Logic.finishCarry(thief, true) == nil)
end

---------------------------------------------------------------- Stealing: race between two thieves
section("steal race")
do
	local owner = profileWith(1, 0)
	local t1, t2 = profileWith(0, 0), profileWith(0, 0)
	local id = owner.creatures[1].id
	local ok1 = Logic.startSteal(t1, owner, id, 0)
	local ok2 = Logic.startSteal(t2, owner, id, 0)
	check("first thief wins the race", ok1)
	check("second thief gets nothing", not ok2 and t2.carrying == nil)
	check("no clone from race", noDuplicates({ owner, t1, t2 }) and totalCreatures({ owner, t1, t2 }) == 1)
end

---------------------------------------------------------------- Stealing: owner acts during the hold
section("owner sells/fuses mid-steal")
do
	local owner = profileWith(2, 100)
	local thief = profileWith(0, 0)
	local id = owner.creatures[1].id
	Logic.sell(owner, id) -- owner panic-sells just before the thief's hold finishes
	check("steal of a sold creature fails", not Logic.startSteal(thief, owner, id, 0))

	local a, b = owner.creatures[1].id, nil
	table.insert(owner.creatures, Logic.withId(Creatures.makeBase("Blob")))
	b = owner.creatures[2].id
	Logic.startSteal(thief, owner, a, 0)
	check("owner can't fuse a creature being stolen", not Logic.fuse(owner, a, b, rng))
	check("owner can't sell a creature being stolen", not Logic.sell(owner, a))
end

---------------------------------------------------------------- Stealing: locks and full bases
section("steal limits")
do
	local owner = profileWith(1, 0)
	local thief = profileWith(0, 0)
	Logic.lock(owner, 0)
	check("locked base can't be robbed", not Logic.startSteal(thief, owner, owner.creatures[1].id, 1))
	check("unlocked later can be robbed", Logic.startSteal(thief, owner, owner.creatures[1].id, Config.LOCK_DURATION + 1))

	local fullThief = profileWith(Config.SLOTS_PER_PLOT, 0)
	local owner2 = profileWith(1, 0)
	check("full thief can't steal", not Logic.startSteal(fullThief, owner2, owner2.creatures[1].id, 0))

	-- The carried creature reserves a slot: thief can't fill the base mid-carry, so delivery never overflows.
	local thief3 = profileWith(Config.SLOTS_PER_PLOT - 1, 1000)
	local owner3 = profileWith(1, 0)
	check("thief with 1 free slot can steal", Logic.startSteal(thief3, owner3, owner3.creatures[1].id, 0))
	check("thief can't buy into the reserved slot", not Logic.buyEgg(thief3, rng))
	Logic.finishCarry(thief3, true)
	check("delivery fits exactly", #thief3.creatures == Config.SLOTS_PER_PLOT)
end

---------------------------------------------------------------- Stealing: failed carry, owner's base filled up meanwhile
section("failed steal, owner full")
do
	local owner = profileWith(1, 1000)
	local thief = profileWith(0, 0)
	local id = owner.creatures[1].id
	Logic.startSteal(thief, owner, id, 0)
	for _ = 1, Config.SLOTS_PER_PLOT do
		Logic.buyEgg(owner, rng)
	end
	check("owner filled their base mid-steal", #owner.creatures == Config.SLOTS_PER_PLOT)
	local coinsBefore = owner.coins
	local r = Logic.finishCarry(thief, false)
	check("no overflow: refunded instead", not r.toOwner and r.refund > 0)
	check("owner got the refund", owner.coins == coinsBefore + r.refund)
	check("owner never exceeds max slots", #owner.creatures == Config.SLOTS_PER_PLOT)
	check("thief got nothing", #thief.creatures == 0)
end

---------------------------------------------------------------- Carry decisions (timeouts, catches, ties)
section("carry checks")
do
	local carry = { deadline = 45 }
	check("dead thief fails", Logic.checkCarry(carry, 1, false, true, nil) == "fail")
	check("reaching home delivers", Logic.checkCarry(carry, 1, true, true, nil) == "deliver")
	check("home on the last tick still delivers", Logic.checkCarry(carry, 46, true, true, 1) == "deliver")
	check("timeout fails", Logic.checkCarry(carry, 45.01, true, false, nil) == "fail")
	check("caught fails", Logic.checkCarry(carry, 1, true, false, Config.CATCH_DISTANCE) == "fail")
	check("owner just out of reach", Logic.checkCarry(carry, 1, true, false, Config.CATCH_DISTANCE + 0.1) == nil)
	check("owner absent: keep running", Logic.checkCarry(carry, 1, true, false, nil) == nil)

	-- Anti-teleport: home too soon after the grab is refused.
	local fast = { deadline = 45, earliestDelivery = 5 }
	local outcome, why = Logic.checkCarry(fast, 1, true, true, nil)
	check("teleport home refused", outcome == "fail" and why == "moved impossibly fast")
	check("home after a real walk delivers", Logic.checkCarry(fast, 5, true, true, nil) == "deliver")
	check("min travel time scales with distance", Logic.minTravelTime(180) == 180 / (Config.CARRY_WALKSPEED * 1.5))
	check("min travel time never negative", Logic.minTravelTime(-50) == 0)
	local owner = profileWith(1, 0)
	local thief = profileWith(0, 0)
	Logic.startSteal(thief, owner, owner.creatures[1].id, 100, 7)
	check("startSteal records earliest delivery", thief.carrying.earliestDelivery == 107)
end

---------------------------------------------------------------- Leaving mid-steal
section("leaving mid-steal")
do
	-- Thief leaves: creature goes home to the owner.
	local owner = profileWith(1, 0)
	local thief = profileWith(0, 0)
	local id = owner.creatures[1].id
	Logic.startSteal(thief, owner, id, 0)
	local r = Logic.finishCarry(thief, false)
	check("thief left: back to owner", r.toOwner and Logic.find(owner, id) ~= nil)

	-- Owner leaves: thief gets it BEFORE the owner is saved, so it isn't in both saves.
	local owner2 = profileWith(2, 0)
	local thief2 = profileWith(0, 0)
	local bystander = profileWith(1, 0)
	local id2 = owner2.creatures[1].id
	Logic.startSteal(thief2, owner2, id2, 0)
	local all = { o = owner2, t = thief2, b = bystander }
	local settled = Logic.ownerLeft(owner2, all)
	check("one steal settled", #settled == 1 and settled[1].thiefKey == "t")
	check("thief got it when owner left", Logic.find(thief2, id2) ~= nil and thief2.carrying == nil)
	local ownerSave = Logic.saveData(owner2, 0)
	local inOwnerSave = false
	for _, c in ownerSave.creatures do
		if c.id == id2 then
			inOwnerSave = true
		end
	end
	check("not in the leaving owner's save (no dupe)", not inOwnerSave)
	check("bystander untouched", #bystander.creatures == 1)
end

---------------------------------------------------------------- Crash / shutdown mid-steal
section("crash and shutdown mid-steal")
do
	local owner = profileWith(2, 0)
	local thief = profileWith(0, 0)
	local id = owner.creatures[1].id
	Logic.startSteal(thief, owner, id, 0)

	-- An autosave mid-carry keeps it in the owner's save, and not the thief's: a crash loses nothing.
	local ownerSave = Logic.saveData(owner, 0)
	local thiefSave = Logic.saveData(thief, 0)
	check("autosave mid-carry: owner still has 2", #ownerSave.creatures == 2)
	check("autosave mid-carry: thief has 0", #thiefSave.creatures == 0)
	check("saveData doesn't change the live inventory", #owner.creatures == 1)

	-- Clean shutdown: every carry is cancelled before saving.
	Logic.cancelAllCarries({ owner, thief })
	check("shutdown returns it to the owner", Logic.find(owner, id) ~= nil and thief.carrying == nil)
	check("owner save after shutdown has no duplicate", #Logic.saveData(owner, 0).creatures == 2)
end

---------------------------------------------------------------- Loading saves: new, old and corrupt data
section("loading saves")
do
	local p, offline, isNew = Logic.loadProfile(nil, 1000)
	check("new player gets starter", isNew and #p.creatures == 1 and p.coins == Config.START_COINS and offline == 0)

	for _, junk in { "garbage", 42, true } do
		local q, _, n = Logic.loadProfile(junk, 1000)
		check("non-table save treated as new: " .. tostring(junk), n and #q.creatures == 1)
	end

	local q = Logic.loadProfile({ coins = 0 / 0, creatures = "x" }, 1000)
	check("NaN coins replaced", q.coins == Config.START_COINS)
	check("non-list creatures ignored", #q.creatures == 0)

	q = Logic.loadProfile({ coins = math.huge }, 1000)
	check("infinite coins replaced", q.coins == Config.START_COINS)
	q = Logic.loadProfile({ coins = -500 }, 1000)
	check("negative coins replaced", q.coins == Config.START_COINS)
	q = Logic.loadProfile({ coins = 12.9 }, 1000)
	check("fractional coins floored", q.coins == 12)

	local good = { id = "a", name = "Blobby", head = "Blob", tail = "by", rarity = "Common", income = 1, color = { 1, 2, 3 }, gen = 0 }
	q = Logic.loadProfile({
		coins = 0,
		creatures = {
			good,
			good, -- duplicate id
			{ id = "b", head = "Blob", tail = "by", income = -5 }, -- negative income
			{ id = "c", head = "Blob", tail = "by", income = 0 / 0 }, -- NaN income
			{ head = "Blob", tail = "by", income = 1 }, -- no id
			{ id = "d", head = "Blob", tail = "by", income = 3, rarity = "Godly", color = { 999, -5, "x" } },
			"not a creature",
		},
	}, 1000)
	check("only valid unique creatures kept", #q.creatures == 2)
	local d = Logic.find(q, "d")
	check("unknown rarity becomes Common", d and d.rarity == "Common")
	check("colours clamped", d and d.color[1] == 255 and d.color[2] == 0 and d.color[3] == 200)
	check("missing name rebuilt", d and d.name == "Blobby")

	-- More creatures than slots: extras refunded, never lost.
	local many = {}
	for i = 1, Config.SLOTS_PER_PLOT + 3 do
		table.insert(many, { id = "m" .. i, head = "Blob", tail = "by", income = 2 })
	end
	q = Logic.loadProfile({ coins = 0, creatures = many }, 1000)
	check("capped at max slots", #q.creatures == Config.SLOTS_PER_PLOT)
	check("extras refunded", q.coins == 3 * 2 * Config.SELL_MULTIPLIER)

	-- Offline earnings and clock problems.
	q = Logic.loadProfile({ coins = 0, creatures = { good }, lastSeen = 1000 + 100 }, 1000)
	check("lastSeen in the future pays nothing", q.coins == 0)
	q = Logic.loadProfile({ coins = 0, creatures = { good }, lastSeen = 0 }, 10 ^ 9)
	check("offline earnings capped", q.coins == math.floor(1 * Config.OFFLINE_CAP_SECONDS * Config.OFFLINE_RATE))
	q = Logic.loadProfile({ coins = 0, creatures = { good }, lastSeen = "yesterday" }, 1000)
	check("bad lastSeen pays nothing", q.coins == 0)
end

---------------------------------------------------------------- Save -> load round trip
section("round trip")
do
	local p = profileWith(4, 321)
	local saved = Logic.saveData(p, 5000)
	local loaded = Logic.loadProfile(saved, 5000)
	check("round trip keeps coins", loaded.coins == 321)
	check("round trip keeps creatures", #loaded.creatures == 4)
	check("round trip keeps ids", loaded.creatures[1].id == p.creatures[1].id)
end

---------------------------------------------------------------- Long random play: nothing ever duplicates or vanishes
section("random soak test")
do
	local players = {}
	for i = 1, 6 do
		players[i] = profileWith(3, 200)
	end
	local now = 0
	local violations = 0
	for _ = 1, 20000 do
		now += 0.1
		local p = players[math.random(1, #players)]
		local action = math.random(1, 8)
		if action == 1 then
			Logic.buyEgg(p, rng)
		elseif action == 2 and #p.creatures >= 2 then
			Logic.fuse(p, p.creatures[1].id, p.creatures[math.random(2, #p.creatures)].id, rng)
		elseif action == 3 and #p.creatures > 0 then
			Logic.sell(p, p.creatures[math.random(1, #p.creatures)].id)
		elseif action == 4 then
			Logic.lock(p, now)
		elseif action == 5 then
			local victim = players[math.random(1, #players)]
			if #victim.creatures > 0 then
				Logic.startSteal(p, victim, victim.creatures[math.random(1, #victim.creatures)].id, now)
			end
		elseif action == 6 and p.carrying then
			Logic.finishCarry(p, math.random() < 0.5)
		elseif action == 7 then
			Logic.tickIncome(p, 1)
		elseif action == 8 then
			Logic.allowAction(p, now)
		end

		if not noDuplicates(players) then
			violations += 1
		end
		for _, q in players do
			if #q.creatures > Config.SLOTS_PER_PLOT or Logic.usedSlots(q) > Config.SLOTS_PER_PLOT then
				violations += 1
			end
			if q.coins < 0 then
				violations += 1
			end
		end
	end
	check("20,000 random actions: no dupes, overflow or negative coins", violations == 0)
	if violations > 0 then
		print("  violations: " .. violations)
	end
end

print(string.format("%d passed, %d failed", passed, failed))
if failed > 0 then
	error("tests failed")
end
