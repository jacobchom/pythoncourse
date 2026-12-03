-- Main: wires everything together. Joining, leaving, income, saving, and the buttons
-- players press. Game rules live in ReplicatedStorage.Shared.GameLogic.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Creatures = require(Shared:WaitForChild("Creatures"))

local Server = script.Parent
local PlotService = require(Server:WaitForChild("PlotService"))
local DataService = require(Server:WaitForChild("DataService"))
local State = require(Server:WaitForChild("State"))
local StealService = require(Server:WaitForChild("StealService"))

local Logic = State.logic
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
	LockState = remote("LockState"), -- (lockSeconds, cooldownSeconds)
}
remoteFolder.Parent = ReplicatedStorage
State.remotes = remotes

PlotService.init()
StealService.init()

local function save(player: Player, profile)
	return DataService.save(player, Logic.saveData(profile, os.time()), profile.canSave)
end

---------------------------------------------------------------- Join / leave
local function placeOnPlot(player: Player, character: Model)
	local root = character:WaitForChild("HumanoidRootPart", 5)
	local cf = PlotService.spawnCFrame(player)
	if root and cf then
		task.wait() -- let the default spawn finish before moving
		if character.Parent then
			character:PivotTo(cf)
		end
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

	-- Hook spawning before the (slow) data load so players land on their base straight away.
	player.CharacterAdded:Connect(function(character)
		placeOnPlot(player, character)
	end)
	player.CharacterRemoving:Connect(function()
		StealService.onCharacterRemoving(player)
	end)
	if player.Character then
		task.spawn(placeOnPlot, player, player.Character)
	end

	local data, loadOk = DataService.load(player)
	if not player.Parent then
		return -- left while loading: nothing changed, nothing to save
	end

	local profile, offlineEarned = Logic.loadProfile(data, os.time())
	profile.canSave = loadOk
	State.profiles[player] = profile
	State.sync(player)

	if not loadOk then
		State.notify(player, "Saving is off this session (DataStore unavailable).")
	elseif offlineEarned > 0 then
		State.notify(player, string.format("Welcome back! Your creatures earned %d coins while you were away.", offlineEarned))
	end
end

local function onPlayerRemoving(player: Player)
	local profile = State.get(player)
	if profile then
		StealService.onPlayerRemoving(player) -- settle steals first, so saves never duplicate
		State.profiles[player] = nil
		save(player, profile)
	end
	PlotService.release(player)
end

Players.PlayerAdded:Connect(onPlayerAdded)
Players.PlayerRemoving:Connect(onPlayerRemoving)
for _, player in Players:GetPlayers() do
	task.spawn(onPlayerAdded, player)
end

game:BindToClose(function()
	Logic.cancelAllCarries(State.profiles) -- everything goes home before the final saves
	local pending = 0
	for player, profile in State.profiles do
		pending += 1
		task.spawn(function()
			save(player, profile)
			pending -= 1
		end)
	end
	local start = os.clock()
	while pending > 0 and os.clock() - start < 25 do
		task.wait(0.1)
	end
end)

---------------------------------------------------------------- Income + lock expiry + autosave
task.spawn(function()
	while true do
		task.wait(Config.INCOME_TICK)
		local now = os.clock()
		for player, profile in State.profiles do
			Logic.tickIncome(profile, Config.INCOME_TICK)
			State.updateLeaderstats(player)

			if profile.lockUntil > 0 and not Logic.isLocked(profile, now) then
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
			task.spawn(save, player, profile)
		end
	end
end)

---------------------------------------------------------------- Buttons from the client
-- Returns the profile if this player may act right now (loaded, not spamming).
local function actor(player: Player)
	local profile = State.get(player)
	if profile and Logic.allowAction(profile, os.clock()) then
		return profile
	end
	return nil
end

remotes.BuyEgg.OnServerEvent:Connect(function(player)
	local profile = actor(player)
	if not profile then
		return
	end
	local ok, message = Logic.buyEgg(profile, rng)
	if ok then
		State.sync(player)
	end
	State.notify(player, message)
end)

remotes.Fuse.OnServerEvent:Connect(function(player, idA, idB)
	local profile = actor(player)
	if not profile then
		return
	end
	local ok, message, hybrid = Logic.fuse(profile, idA, idB, rng)
	if ok then
		State.sync(player)
	end
	State.notify(player, message)

	-- Big pulls get announced to the whole server: the moment people screenshot.
	if ok and Creatures.tierIndex(hybrid.rarity) >= Creatures.tierIndex("Legendary") then
		State.notifyAll(string.format("%s just fused a %s %s!", player.DisplayName, hybrid.rarity, hybrid.name))
	end
end)

remotes.Sell.OnServerEvent:Connect(function(player, id)
	local profile = actor(player)
	if not profile then
		return
	end
	local ok, message = Logic.sell(profile, id)
	if ok then
		State.sync(player)
	end
	State.notify(player, message)
end)

remotes.Lock.OnServerEvent:Connect(function(player)
	local profile = actor(player)
	if not profile then
		return
	end
	local ok, message = Logic.lock(profile, os.clock())
	if ok then
		PlotService.setLocked(player, true)
		remotes.LockState:FireClient(player, Config.LOCK_DURATION, Config.LOCK_COOLDOWN)
	end
	State.notify(player, message)
end)
