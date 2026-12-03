-- State: the server's in-memory copy of every player's progress, plus helpers that
-- keep the world (plots, leaderstats, client UI) in step with it.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local HttpService = game:GetService("HttpService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Creatures = require(Shared:WaitForChild("Creatures"))

local PlotService = require(script.Parent:WaitForChild("PlotService"))

local State = {}
State.profiles = {} -- [Player] = profile
State.remotes = nil -- set by Main

--[[ profile = {
	coins: number,
	creatures: { creature },
	lockUntil: number,          -- os.clock() time the base lock ends
	lockCooldownUntil: number,
	carrying: carry?,           -- set while this player is carrying a stolen creature
	canSave: boolean,           -- false if loading failed, so we never overwrite real data
	lastAction: number,
} ]]

function State.get(player: Player)
	return State.profiles[player]
end

function State.newId(): string
	return HttpService:GenerateGUID(false)
end

function State.findCreature(profile, id: string)
	for i, c in profile.creatures do
		if c.id == id then
			return c, i
		end
	end
	return nil, nil
end

function State.hasFreeSlot(profile): boolean
	return #profile.creatures < Config.SLOTS_PER_PLOT
end

-- Add a creature. `force` ignores the slot limit (used when returning a stolen creature).
function State.addCreature(profile, creature, force: boolean?): boolean
	if not force and not State.hasFreeSlot(profile) then
		return false
	end
	if not creature.id then
		creature.id = State.newId()
	end
	table.insert(profile.creatures, creature)
	return true
end

function State.removeCreature(profile, id: string)
	local c, i = State.findCreature(profile, id)
	if c then
		table.remove(profile.creatures, i)
	end
	return c
end

function State.isLocked(profile): boolean
	return os.clock() < profile.lockUntil
end

function State.updateLeaderstats(player: Player)
	local profile = State.get(player)
	local stats = player:FindFirstChild("leaderstats")
	if not profile or not stats then
		return
	end
	stats.Coins.Value = math.floor(profile.coins)
	stats["Per Second"].Value = Creatures.totalIncome(profile.creatures)
end

-- Call after any change to a player's creatures or coins.
function State.sync(player: Player)
	local profile = State.get(player)
	if not profile then
		return
	end
	State.updateLeaderstats(player)
	PlotService.render(player, profile.creatures)
	if State.remotes then
		State.remotes.Inventory:FireClient(player, {
			creatures = profile.creatures,
			slots = Config.SLOTS_PER_PLOT,
		})
	end
end

function State.notify(player: Player, text: string)
	if State.remotes then
		State.remotes.Notify:FireClient(player, text)
	end
end

function State.notifyAll(text: string)
	if State.remotes then
		State.remotes.Notify:FireAllClients(text)
	end
end

-- Simple spam guard for remote events.
function State.allowAction(profile): boolean
	local now = os.clock()
	if now - profile.lastAction < Config.ACTION_COOLDOWN then
		return false
	end
	profile.lastAction = now
	return true
end

function State.playerByUserId(userId: number): Player?
	return Players:GetPlayerByUserId(userId)
end

return State
