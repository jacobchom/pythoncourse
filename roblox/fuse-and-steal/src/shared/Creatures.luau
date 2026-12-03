-- Creatures: pure game logic (no Roblox objects), so it can be unit-tested outside Studio.
-- A creature is a plain table that can be saved straight to a DataStore:
--   { id, name, head, tail, rarity, income, color = {r, g, b}, gen }

local Creatures = {}

-- Rarity tiers, lowest to highest. `mult` is the fusion income multiplier,
-- `weight` is the chance of rolling that tier when fusing, `adjective` prefixes fused names.
Creatures.TIERS = {
	{ name = "Common", mult = 1.0, weight = 55, color = { 200, 200, 200 }, size = 2.0 },
	{ name = "Uncommon", mult = 1.3, weight = 25, color = { 90, 220, 90 }, size = 2.3 },
	{ name = "Rare", mult = 1.8, weight = 12, color = { 70, 150, 255 }, size = 2.6, adjective = "Shiny" },
	{ name = "Epic", mult = 3.0, weight = 6, color = { 180, 80, 255 }, size = 3.0, adjective = "Golden" },
	{ name = "Legendary", mult = 6.0, weight = 1.7, color = { 255, 170, 0 }, size = 3.5, adjective = "Rainbow" },
	{ name = "Mythic", mult = 15.0, weight = 0.3, color = { 255, 60, 120 }, size = 4.2, adjective = "Cosmic" },
}

local tierIndex = {}
for i, tier in Creatures.TIERS do
	tierIndex[tier.name] = i
end

-- The five starter creatures you can hatch from an egg. `weight` = hatch chance.
Creatures.BASE = {
	{ head = "Blob", tail = "by", rarity = "Common", income = 1, weight = 45, color = { 120, 200, 255 } },
	{ head = "Spark", tail = "fin", rarity = "Common", income = 2, weight = 30, color = { 255, 230, 80 } },
	{ head = "Moss", tail = "back", rarity = "Uncommon", income = 4, weight = 15, color = { 90, 170, 70 } },
	{ head = "Glim", tail = "bat", rarity = "Rare", income = 8, weight = 8, color = { 170, 110, 255 } },
	{ head = "Volt", tail = "usk", rarity = "Epic", income = 15, weight = 2, color = { 255, 90, 50 } },
}

function Creatures.tierIndex(rarityName: string): number
	return tierIndex[rarityName] or 1
end

function Creatures.getTier(rarityName: string)
	return Creatures.TIERS[Creatures.tierIndex(rarityName)]
end

-- Pick one entry from a list using each entry's `weight`. `rng` is a Random object.
local function weightedPick(list, rng)
	local total = 0
	for _, entry in list do
		total += entry.weight
	end
	local roll = rng:NextNumber() * total
	for _, entry in list do
		roll -= entry.weight
		if roll <= 0 then
			return entry
		end
	end
	return list[#list]
end

local function copyColor(c)
	return { c[1], c[2], c[3] }
end

-- Hatch a random starter creature. The server fills in `id`.
function Creatures.rollEgg(rng)
	local base = weightedPick(Creatures.BASE, rng)
	return {
		name = base.head .. base.tail,
		head = base.head,
		tail = base.tail,
		rarity = base.rarity,
		income = base.income,
		color = copyColor(base.color),
		gen = 0,
	}
end

-- Build a specific starter creature by head name (used for the free starter).
function Creatures.makeBase(head: string)
	for _, base in Creatures.BASE do
		if base.head == head then
			return {
				name = base.head .. base.tail,
				head = base.head,
				tail = base.tail,
				rarity = base.rarity,
				income = base.income,
				color = copyColor(base.color),
				gen = 0,
			}
		end
	end
	error("Unknown creature head: " .. tostring(head))
end

-- Fuse two creatures into a new hybrid. Head comes from `a`, tail from `b`.
-- Income = (a.income + b.income) * the rolled tier's multiplier, so fusing never loses income
-- and a lucky roll can multiply it. The server fills in `id`.
function Creatures.fuse(a, b, rng)
	local tier = weightedPick(Creatures.TIERS, rng)
	local baseName = a.head .. b.tail
	local name = if tier.adjective then tier.adjective .. " " .. baseName else baseName

	local color = {
		math.floor((a.color[1] + b.color[1]) / 2),
		math.floor((a.color[2] + b.color[2]) / 2),
		math.floor((a.color[3] + b.color[3]) / 2),
	}
	if tier.name == "Mythic" then
		color = { rng:NextInteger(0, 255), rng:NextInteger(0, 255), rng:NextInteger(0, 255) }
	end

	return {
		name = name,
		head = a.head,
		tail = b.tail,
		rarity = tier.name,
		income = math.floor((a.income + b.income) * tier.mult),
		color = color,
		gen = math.max(a.gen or 0, b.gen or 0) + 1,
	}
end

function Creatures.sellValue(c, sellMultiplier: number): number
	return math.floor(c.income * sellMultiplier)
end

function Creatures.totalIncome(list): number
	local total = 0
	for _, c in list do
		total += c.income
	end
	return total
end

-- Offline earnings for `seconds` away.
function Creatures.offlineEarnings(incomePerSecond: number, seconds: number, rate: number, cap: number): number
	if seconds <= 0 then
		return 0
	end
	return math.floor(incomePerSecond * math.min(seconds, cap) * rate)
end

return Creatures
