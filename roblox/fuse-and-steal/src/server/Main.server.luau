-- Main: wires everything together. Joining, leaving, income, hatching, fusing, selling, locking.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Creatures = require(Shared:WaitForChild("Creatures"))

local Server = script.Parent
local PlotService = require(Server:WaitForChild("PlotService"))
local DataService = require(Server:WaitForChild("DataService"))
local State = require(Server:WaitForChild("State"))
local StealService = require(Server:WaitForChild("StealService"))

local rng = Random.new()

---------------------------------------------------------------- Remotes
local remoteFolder = Instance.new("Folder")
remoteFolder.Name = "Remotes"

local function remote(name: string): RemoteEvent
	local r = Instance.new("RemoteEvent")
	r.Name = name
	r.Parent = remoteFolder
	return r
end

local remotes = {
	-- client -> server
	BuyEgg = remote("BuyEgg"),
	Fuse = remote("Fuse"), -- (idA, idB)
	Sell = remote("Sell"), -- (id)
	Lock = remote("Lock"),
	-- server -> client
	Inventory = remote("Inventory"), -- ({ creatures, slots })
	Notify = remote("Notify"), -- (text)
	LockState = remote("LockState"), -- (lockSecondsLeft, cooldownSecondsLeft)
}
remoteFolder.Parent = ReplicatedStorage
State.remotes = remotes

PlotService.init()
StealService.init()

---------------------------------------------------------------- Join / leave
local function placeOnPlot(player: Player, character: Model)
	local cf = PlotService.spawnCFrame(player)
	if not cf then
		return
	end
	local root = character:WaitForChild("HumanoidRootPart", 5)
	if root then
		task.wait() -- let the default spawn finish before moving
		character:PivotTo(cf)
	end
end

local function onPlayerAdded(player: Player)
	local plot = PlotService.assign(player)
	if not plot then
		player:Kick("This server is full. Please try another one.")
		return
	end

	local stats = Instance.new("Folder")
	stats.Name = "leaderstats"
	local coins = Instance.new("IntValue")
	coins.Name = "Coins"
	coins.Parent = stats
	local perSecond = Instance.new("IntValue")
	perSecond.Name = "Per Second"
	perSecond.Parent = stats
	stats.Parent = player

	local data, loadOk = DataService.load(player)
	if not player.Parent then
		return -- left while loading
	end

	local profile = {
		coins = Config.START_COINS,
		creatures = {},
		lockUntil = 0,
		lockCooldownUntil = 0,
		carrying = nil,
		canSave = loadOk,
		lastAction = 0,
	}

	local offlineEarned = 0
	if data then
		profile.coins = data.coins or Config.START_COINS
		profile.creatures = data.creatures or {}
		if data.lastSeen then
			offlineEarned = Creatures.offlineEarnings(
				Creatures.totalIncome(profile.creatures),
				os.time() - data.lastSeen,
				Config.OFFLINE_RATE,
				Config.OFFLINE_CAP_SECONDS
			)
			profile.coins += offlineEarned
		end
	else
		-- Brand-new player: a free starter so income begins immediately.
		State.addCreature(profile, Creatures.makeBase("Blob"))
	end

	State.profiles[player] = profile
	State.sync(player)

	if not loadOk then
		State.notify(player, "Saving is off this session (DataStore unavailable).")
	elseif offlineEarned > 0 then
		State.notify(player, string.format("Welcome back! Your creatures earned %d coins while you were away.", offlineEarned))
	end

	player.CharacterAdded:Connect(function(character)
		placeOnPlot(player, character)
	end)
	player.CharacterRemoving:Connect(function()
		StealService.onCharacterRemoving(player)
	end)
	if player.Character then
		task.spawn(placeOnPlot, player, player.Character)
	end
end

local function onPlayerRemoving(player: Player)
	StealService.onPlayerRemoving(player)
	local profile = State.get(player)
	if profile then
		DataService.save(player, profile)
	end
	State.profiles[player] = nil
	PlotService.release(player)
end

Players.PlayerAdded:Connect(onPlayerAdded)
Players.PlayerRemoving:Connect(onPlayerRemoving)
for _, player in Players:GetPlayers() do
	task.spawn(onPlayerAdded, player)
end

game:BindToClose(function()
	if RunService:IsStudio() then
		task.wait(1) -- give Studio's PlayerRemoving saves a moment
	end
	local pending = 0
	for player, profile in State.profiles do
		pending += 1
		task.spawn(function()
			DataService.save(player, profile)
			pending -= 1
		end)
	end
	local start = os.clock()
	while pending > 0 and os.clock() - start < 25 do
		task.wait(0.1)
	end
end)

---------------------------------------------------------------- Income + autosave
task.spawn(function()
	while true do
		task.wait(Config.INCOME_TICK)
		for player, profile in State.profiles do
			profile.coins += Creatures.totalIncome(profile.creatures) * Config.INCOME_TICK
			State.updateLeaderstats(player)

			-- Turn the shield off once the lock runs out.
			if profile.lockUntil > 0 and not State.isLocked(profile) then
				profile.lockUntil = 0
				PlotService.setLocked(player, false)
				State.notify(player, "Your base is unlocked.")
			end
		end
	end
end)

task.spawn(function()
	while true do
		task.wait(Config.AUTOSAVE_SECONDS)
		for player, profile in State.profiles do
			task.spawn(DataService.save, player, profile)
		end
	end
end)

---------------------------------------------------------------- Actions from the client
local function getProfileForAction(player: Player)
	local profile = State.get(player)
	if not profile or not State.allowAction(profile) then
		return nil
	end
	return profile
end

remotes.BuyEgg.OnServerEvent:Connect(function(player)
	local profile = getProfileForAction(player)
	if not profile then
		return
	end
	if profile.coins < Config.EGG_COST then
		State.notify(player, string.format("You need %d coins for an egg.", Config.EGG_COST))
		return
	end
	if not State.hasFreeSlot(profile) then
		State.notify(player, "Your base is full. Fuse or sell creatures to make room.")
		return
	end
	profile.coins -= Config.EGG_COST
	local creature = Creatures.rollEgg(rng)
	State.addCreature(profile, creature)
	State.sync(player)
	State.notify(player, string.format("You hatched a %s %s!", creature.rarity, creature.name))
end)

remotes.Fuse.OnServerEvent:Connect(function(player, idA, idB)
	local profile = getProfileForAction(player)
	if not profile then
		return
	end
	if type(idA) ~= "string" or type(idB) ~= "string" or idA == idB then
		return
	end
	local a = State.findCreature(profile, idA)
	local b = State.findCreature(profile, idB)
	if not a or not b then
		return
	end
	if profile.coins < Config.FUSE_COST then
		State.notify(player, string.format("Fusing costs %d coins.", Config.FUSE_COST))
		return
	end

	profile.coins -= Config.FUSE_COST
	State.removeCreature(profile, idA)
	State.removeCreature(profile, idB)
	local hybrid = Creatures.fuse(a, b, rng)
	State.addCreature(profile, hybrid, true)
	State.sync(player)
	State.notify(player, string.format("FUSION! You made a %s %s (+%d/s)", hybrid.rarity, hybrid.name, hybrid.income))

	-- Big pulls get announced to the whole server: the moment people screenshot.
	if Creatures.tierIndex(hybrid.rarity) >= Creatures.tierIndex("Legendary") then
		State.notifyAll(string.format("%s just fused a %s %s!", player.DisplayName, hybrid.rarity, hybrid.name))
	end
end)

remotes.Sell.OnServerEvent:Connect(function(player, id)
	local profile = getProfileForAction(player)
	if not profile or type(id) ~= "string" then
		return
	end
	local creature = State.removeCreature(profile, id)
	if not creature then
		return
	end
	local value = Creatures.sellValue(creature, Config.SELL_MULTIPLIER)
	profile.coins += value
	State.sync(player)
	State.notify(player, string.format("Sold %s for %d coins.", creature.name, value))
end)

remotes.Lock.OnServerEvent:Connect(function(player)
	local profile = getProfileForAction(player)
	if not profile then
		return
	end
	local now = os.clock()
	if now < profile.lockCooldownUntil then
		State.notify(player, string.format("Lock recharging: %ds", math.ceil(profile.lockCooldownUntil - now)))
		return
	end
	profile.lockUntil = now + Config.LOCK_DURATION
	profile.lockCooldownUntil = now + Config.LOCK_COOLDOWN
	PlotService.setLocked(player, true)
	remotes.LockState:FireClient(player, Config.LOCK_DURATION, Config.LOCK_COOLDOWN)
	State.notify(player, string.format("Base locked for %ds!", Config.LOCK_DURATION))
end)
