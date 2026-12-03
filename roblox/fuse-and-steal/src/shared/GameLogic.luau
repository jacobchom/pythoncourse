-- GameLogic: every game rule, as plain Luau with no Roblox objects.
-- The Roblox scripts call these functions and then update the world, so the rules
-- (and their edge cases) can be tested outside Studio.
--
-- Create with GameLogic.new({ config = Config, creatures = Creatures, newId = function() ... end })
-- Times (`now`) are numbers in seconds, passed in by the caller.

export type Creature = {
	id: string,
	name: string,
	head: string,
	tail: string,
	rarity: string,
	income: number,
	color: { number },
	gen: number,
}

local GameLogic = {}

function GameLogic.new(deps)
	local Config = deps.config
	local Creatures = deps.creatures
	local newId = deps.newId

	local Logic = {}

	------------------------------------------------------------ Validation helpers
	local function isFiniteNumber(x): boolean
		return type(x) == "number" and x == x and x ~= math.huge and x ~= -math.huge
	end

	local function isNonEmptyString(x, maxLen: number?): boolean
		return type(x) == "string" and #x > 0 and #x <= (maxLen or 200)
	end

	local knownTiers = {}
	for _, tier in Creatures.TIERS do
		knownTiers[tier.name] = true
	end

	-- Returns a clean copy of a saved creature, or nil if it's unusable.
	function Logic.sanitizeCreature(c): Creature?
		if type(c) ~= "table" then
			return nil
		end
		if not isNonEmptyString(c.id) or not isNonEmptyString(c.head, 40) or not isNonEmptyString(c.tail, 40) then
			return nil
		end
		if not isFiniteNumber(c.income) or c.income < 0 then
			return nil
		end
		local color = { 200, 200, 200 }
		if type(c.color) == "table" then
			for i = 1, 3 do
				local v = c.color[i]
				if isFiniteNumber(v) then
					color[i] = math.clamp(math.floor(v), 0, 255)
				end
			end
		end
		return {
			id = c.id,
			name = if isNonEmptyString(c.name, 80) then c.name else c.head .. c.tail,
			head = c.head,
			tail = c.tail,
			rarity = if knownTiers[c.rarity] then c.rarity else "Common",
			income = math.floor(c.income),
			color = color,
			gen = if isFiniteNumber(c.gen) and c.gen >= 0 then math.floor(c.gen) else 0,
		}
	end

	------------------------------------------------------------ Profiles
	function Logic.newProfile()
		return {
			coins = Config.START_COINS,
			creatures = {},
			lockUntil = 0,
			lockCooldownUntil = 0,
			carrying = nil, -- { creature, ownerProfile, deadline } while this player carries a stolen creature
			outgoing = {}, -- [id] = creature: ours, currently being carried by a thief (still saved as ours)
			canSave = true,
			lastAction = -math.huge,
		}
	end

	-- Build a profile from saved data. Bad or missing fields fall back to safe values.
	-- Returns profile, offlineEarned, isNewPlayer.
	function Logic.loadProfile(data, nowUnix: number)
		local profile = Logic.newProfile()
		if type(data) ~= "table" then
			table.insert(profile.creatures, Logic.withId(Creatures.makeBase("Blob")))
			return profile, 0, true
		end

		if isFiniteNumber(data.coins) and data.coins >= 0 then
			profile.coins = math.floor(data.coins)
		end

		local seen = {}
		local refund = 0
		if type(data.creatures) == "table" then
			for _, raw in data.creatures do
				local c = Logic.sanitizeCreature(raw)
				if c and not seen[c.id] then
					seen[c.id] = true
					if #profile.creatures < Config.SLOTS_PER_PLOT then
						table.insert(profile.creatures, c)
					else
						-- Too many creatures for the base (e.g. slot count lowered): pay them out.
						refund += Creatures.sellValue(c, Config.SELL_MULTIPLIER)
					end
				end
			end
		end
		profile.coins += refund

		local offline = 0
		if isFiniteNumber(data.lastSeen) then
			offline = Creatures.offlineEarnings(
				Creatures.totalIncome(profile.creatures),
				nowUnix - data.lastSeen,
				Config.OFFLINE_RATE,
				Config.OFFLINE_CAP_SECONDS
			)
		end
		profile.coins += offline
		return profile, offline, false
	end

	-- What goes into the DataStore. Creatures being carried by a thief are still saved as ours,
	-- so a crash mid-steal never deletes them.
	function Logic.saveData(profile, nowUnix: number)
		local list = table.clone(profile.creatures)
		for _, c in profile.outgoing do
			table.insert(list, c)
		end
		return {
			coins = math.floor(profile.coins),
			creatures = list,
			lastSeen = nowUnix,
		}
	end

	------------------------------------------------------------ Slots and lookups
	function Logic.withId(c)
		c.id = newId()
		return c
	end

	function Logic.find(profile, id)
		if type(id) ~= "string" then
			return nil, nil
		end
		for i, c in profile.creatures do
			if c.id == id then
				return c, i
			end
		end
		return nil, nil
	end

	function Logic.remove(profile, id)
		local c, i = Logic.find(profile, id)
		if c then
			table.remove(profile.creatures, i)
		end
		return c
	end

	-- A creature being carried home counts as taking a slot, so delivery can never overflow.
	function Logic.usedSlots(profile): number
		return #profile.creatures + (if profile.carrying then 1 else 0)
	end

	function Logic.hasFreeSlot(profile): boolean
		return Logic.usedSlots(profile) < Config.SLOTS_PER_PLOT
	end

	function Logic.isLocked(profile, now: number): boolean
		return now < profile.lockUntil
	end

	function Logic.allowAction(profile, now: number): boolean
		if now - profile.lastAction < Config.ACTION_COOLDOWN then
			return false
		end
		profile.lastAction = now
		return true
	end

	------------------------------------------------------------ Actions
	-- Each returns ok, message, extra.

	function Logic.tickIncome(profile, seconds: number)
		profile.coins += Creatures.totalIncome(profile.creatures) * seconds
	end

	function Logic.buyEgg(profile, rng)
		if profile.coins < Config.EGG_COST then
			return false, string.format("You need %d coins for an egg.", Config.EGG_COST)
		end
		if not Logic.hasFreeSlot(profile) then
			return false, "Your base is full. Fuse or sell creatures to make room."
		end
		profile.coins -= Config.EGG_COST
		local c = Logic.withId(Creatures.rollEgg(rng))
		table.insert(profile.creatures, c)
		return true, string.format("You hatched a %s %s!", c.rarity, c.name), c
	end

	function Logic.fuse(profile, idA, idB, rng)
		if type(idA) ~= "string" or type(idB) ~= "string" or idA == idB then
			return false, "Pick two different creatures to fuse."
		end
		local a = Logic.find(profile, idA)
		local b = Logic.find(profile, idB)
		if not a or not b then
			return false, "That creature isn't in your base any more."
		end
		if profile.coins < Config.FUSE_COST then
			return false, string.format("Fusing costs %d coins.", Config.FUSE_COST)
		end
		profile.coins -= Config.FUSE_COST
		Logic.remove(profile, idA)
		Logic.remove(profile, idB)
		local hybrid = Logic.withId(Creatures.fuse(a, b, rng))
		table.insert(profile.creatures, hybrid) -- 2 out, 1 in: always fits
		return true, string.format("FUSION! You made a %s %s (+%d/s)", hybrid.rarity, hybrid.name, hybrid.income), hybrid
	end

	function Logic.sell(profile, id)
		local c = Logic.remove(profile, id)
		if not c then
			return false, "That creature isn't in your base any more."
		end
		local value = Creatures.sellValue(c, Config.SELL_MULTIPLIER)
		profile.coins += value
		return true, string.format("Sold %s for %d coins.", c.name, value), value
	end

	function Logic.lock(profile, now: number)
		if now < profile.lockCooldownUntil then
			return false, string.format("Lock recharging: %ds", math.ceil(profile.lockCooldownUntil - now))
		end
		profile.lockUntil = now + Config.LOCK_DURATION
		profile.lockCooldownUntil = now + Config.LOCK_COOLDOWN
		return true, string.format("Base locked for %ds!", Config.LOCK_DURATION)
	end

	------------------------------------------------------------ Stealing
	-- Shortest believable time to carry something `distance` studs home (anti-teleport).
	-- Allows 50% faster than carry speed for lag and slopes.
	function Logic.minTravelTime(distance: number): number
		return math.max(0, distance) / (Config.CARRY_WALKSPEED * 1.5)
	end

	-- ownerProfile may be nil if the owner has left.
	-- minTravelTime: seconds before a delivery is believable (see Logic.minTravelTime).
	function Logic.startSteal(thiefProfile, ownerProfile, creatureId, now: number, minTravelTime: number?)
		if not thiefProfile or not ownerProfile then
			return false, nil
		end
		if thiefProfile == ownerProfile then
			return false, nil
		end
		if thiefProfile.carrying then
			return false, "You're already carrying something!"
		end
		if Logic.isLocked(ownerProfile, now) then
			return false, "That base is locked!"
		end
		if not Logic.hasFreeSlot(thiefProfile) then
			return false, "Your base is full. Sell or fuse something first."
		end
		local c = Logic.remove(ownerProfile, creatureId)
		if not c then
			return false, nil -- already gone: someone else got it, or it was sold/fused
		end
		ownerProfile.outgoing[c.id] = c
		thiefProfile.carrying = {
			creature = c,
			ownerProfile = ownerProfile,
			deadline = now + Config.CARRY_TIMEOUT,
			earliestDelivery = now + (minTravelTime or 0),
		}
		return true, string.format("Run home with %s! %ds left", c.name, Config.CARRY_TIMEOUT), c
	end

	-- Decide what happens to a carry this moment. Returns nil (keep going),
	-- or "deliver" / "fail" plus a reason.
	--   alive: thief character exists and is alive
	--   onOwnPlot: thief is standing on their own plot
	--   ownerDistance: studs from owner to thief, or nil if the owner can't catch (left/dead)
	function Logic.checkCarry(carry, now: number, alive: boolean, onOwnPlot: boolean, ownerDistance: number?)
		if not alive then
			return "fail", "the thief was knocked out"
		end
		if onOwnPlot then
			if now < (carry.earliestDelivery or 0) then
				return "fail", "moved impossibly fast" -- teleport exploit
			end
			return "deliver", nil -- reaching home wins, even on the last tick
		end
		if now > carry.deadline then
			return "fail", "took too long"
		end
		if ownerDistance and ownerDistance <= Config.CATCH_DISTANCE then
			return "fail", "caught"
		end
		return nil, nil
	end

	-- Finish a carry. The owner is always still in the server here: ownerLeft() settles
	-- their steals before they go.
	-- Returns { delivered, creature, toOwner, refund, ownerProfile }
	--   toOwner: the creature went back on the owner's base
	--   refund: coins the owner got instead, because their base filled up meanwhile
	function Logic.finishCarry(thiefProfile, delivered: boolean)
		local carry = thiefProfile.carrying
		if not carry then
			return nil
		end
		thiefProfile.carrying = nil
		local c = carry.creature
		local owner = carry.ownerProfile
		owner.outgoing[c.id] = nil

		local result = { delivered = delivered, creature = c, toOwner = false, refund = 0, ownerProfile = owner }
		if delivered then
			table.insert(thiefProfile.creatures, c) -- slot was reserved at steal time
		elseif #owner.creatures < Config.SLOTS_PER_PLOT then
			table.insert(owner.creatures, c)
			result.toOwner = true
		else
			result.refund = Creatures.sellValue(c, Config.SELL_MULTIPLIER)
			owner.coins += result.refund
		end
		return result
	end

	-- The owner is leaving: every creature being stolen from them goes to its thief now,
	-- BEFORE the owner is saved. (Otherwise it would be in both players' saves.)
	-- `profiles` is a table whose values are all profiles in the server.
	-- Returns a list of { thiefKey, result }, where thiefKey is the key in `profiles`.
	function Logic.ownerLeft(ownerProfile, profiles)
		local settled = {}
		for key, p in profiles do
			if p.carrying and p.carrying.ownerProfile == ownerProfile then
				table.insert(settled, { thiefKey = key, result = Logic.finishCarry(p, true) })
			end
		end
		return settled
	end

	-- The server is shutting down: every carry fails and goes home, so all saves are clean.
	function Logic.cancelAllCarries(profiles)
		for _, p in profiles do
			if p.carrying then
				Logic.finishCarry(p, false)
			end
		end
	end

	return Logic
end

return GameLogic
