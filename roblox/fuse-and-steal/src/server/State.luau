-- State: the server's live player profiles, the shared GameLogic instance, and helpers
-- that push changes out to the world (plots, leaderboard, the player's UI).

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local HttpService = game:GetService("HttpService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Creatures = require(Shared:WaitForChild("Creatures"))
local GameLogic = require(Shared:WaitForChild("GameLogic"))

local PlotService = require(script.Parent:WaitForChild("PlotService"))

local State = {}
State.profiles = {} -- [Player] = profile (see GameLogic.newProfile)
State.remotes = nil -- set by Main
State.logic = GameLogic.new({
	config = Config,
	creatures = Creatures,
	newId = function()
		return HttpService:GenerateGUID(false)
	end,
})

function State.get(player: Player)
	return State.profiles[player]
end

function State.updateLeaderstats(player: Player)
	local profile = State.get(player)
	local stats = player:FindFirstChild("leaderstats")
	if not profile or not stats then
		return
	end
	local coins = stats:FindFirstChild("Coins") :: IntValue?
	local perSecond = stats:FindFirstChild("Per Second") :: IntValue?
	if coins and perSecond then
		coins.Value = math.floor(profile.coins)
		perSecond.Value = Creatures.totalIncome(profile.creatures)
	end
end

-- Call after any change to a player's creatures or coins.
function State.sync(player: Player)
	local profile = State.get(player)
	if not profile or not player.Parent then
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

function State.notify(player: Player, text: string?)
	if State.remotes and text and player.Parent then
		State.remotes.Notify:FireClient(player, text)
	end
end

function State.notifyAll(text: string)
	if State.remotes then
		State.remotes.Notify:FireAllClients(text)
	end
end

function State.playerByUserId(userId: number): Player?
	return Players:GetPlayerByUserId(userId)
end

return State
