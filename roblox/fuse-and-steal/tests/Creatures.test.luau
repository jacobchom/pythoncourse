-- Run with: luau tests/Creatures.test.luau  (from roblox/fuse-and-steal)
-- Tests the pure game logic outside Roblox using a seeded fake Random.
local Creatures = require("../src/shared/Creatures")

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

local passed, failed = 0, 0
local function check(name, cond)
	if cond then
		passed += 1
	else
		failed += 1
		print("FAIL: " .. name)
	end
end

local rng = fakeRandom(42)

-- Hatching: all five creatures appear, rare ones rarely.
local counts = {}
local N = 20000
for _ = 1, N do
	local c = Creatures.rollEgg(rng)
	counts[c.head] = (counts[c.head] or 0) + 1
	check("egg has income", c.income > 0)
end
for _, base in Creatures.BASE do
	local share = (counts[base.head] or 0) / N * 100
	check(base.head .. " hatch rate near weight", math.abs(share - base.weight) < 2)
	print(string.format("  hatch %-6s %5.1f%% (target %d%%)", base.head, share, base.weight))
end

-- Fusion: name, generation, never loses income, colours valid.
local a = Creatures.makeBase("Blob")
local b = Creatures.makeBase("Spark")
local tierCounts = {}
for _ = 1, N do
	local h = Creatures.fuse(a, b, rng)
	tierCounts[h.rarity] = (tierCounts[h.rarity] or 0) + 1
	check("fused income >= parents", h.income >= a.income + b.income)
	check("fused head/tail", h.head == "Blob" and h.tail == "fin")
	check("fused name ends with Blobfin", string.sub(h.name, -7) == "Blobfin")
	check("fused gen", h.gen == 1)
	for i = 1, 3 do
		check("colour in range", h.color[i] >= 0 and h.color[i] <= 255)
	end
end
for _, tier in Creatures.TIERS do
	local share = (tierCounts[tier.name] or 0) / N * 100
	print(string.format("  fuse  %-9s %5.2f%% (target %.1f%%)", tier.name, share, tier.weight))
	check(tier.name .. " fuse rate near weight", math.abs(share - tier.weight) < 1.5)
end

-- Fusing does not change the parents.
check("parents untouched", a.name == "Blobby" and b.name == "Sparkfin" and a.color[1] == 120)

-- Second-generation fusion.
local h1 = Creatures.fuse(a, b, rng)
local h2 = Creatures.fuse(h1, Creatures.makeBase("Volt"), rng)
check("gen 2", h2.gen == 2)
check("gen 2 tail", h2.tail == "usk")

-- Economy helpers.
check("sell value", Creatures.sellValue({ income = 7 }, 10) == 70)
check("total income", Creatures.totalIncome({ { income = 1 }, { income = 4 } }) == 5)
check("offline capped", Creatures.offlineEarnings(10, 99999, 0.5, 7200) == 36000)
check("offline zero", Creatures.offlineEarnings(10, -5, 0.5, 7200) == 0)
check("unknown tier falls back", Creatures.getTier("Nope").name == "Common")
check("makeBase errors on bad name", not pcall(Creatures.makeBase, "Nope"))

print(string.format("%d passed, %d failed", passed, failed))
if failed > 0 then
	error("tests failed")
end
