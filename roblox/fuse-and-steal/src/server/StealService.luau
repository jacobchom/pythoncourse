-- StealService: hold the Steal prompt on someone else's creature, carry it home before
-- time runs out, and don't let the owner catch you. The rules live in GameLogic;
-- this script handles prompts, characters, the floating creature and messages.

local ProximityPromptService = game:GetService("ProximityPromptService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Creatures = require(Shared:WaitForChild("Creatures"))

local State = require(script.Parent:WaitForChild("State"))
local PlotService = require(script.Parent:WaitForChild("PlotService"))

local Logic = State.logic
local StealService = {}

local function rootOf(player: Player): BasePart?
	local character = player.Character
	if not character then
		return nil
	end
	local humanoid = character:FindFirstChildOfClass("Humanoid")
	if not humanoid or humanoid.Health <= 0 then
		return nil
	end
	return character:FindFirstChild("HumanoidRootPart") :: BasePart?
end

local function setWalkSpeed(player: Player, speed: number)
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if humanoid then
		humanoid.WalkSpeed = speed
	end
end

-- A glowing copy of the creature floating above the thief's head.
local function attachCarryVisual(player: Player, creature): BasePart?
	local root = rootOf(player)
	if not root then
		return nil
	end
	local tier = Creatures.getTier(creature.rarity)
	local ball = Instance.new("Part")
	ball.Name = "CarriedCreature"
	ball.Shape = Enum.PartType.Ball
	ball.Size = Vector3.one * tier.size
	ball.Color = Color3.fromRGB(creature.color[1], creature.color[2], creature.color[3])
	ball.Material = Enum.Material.Neon
	ball.CanCollide = false
	ball.CanQuery = false
	ball.CanTouch = false
	ball.Massless = true
	ball.CFrame = root.CFrame * CFrame.new(0, 4 + tier.size / 2, 0)

	local weld = Instance.new("WeldConstraint")
	weld.Part0 = root
	weld.Part1 = ball
	weld.Parent = ball
	ball.Parent = player.Character
	return ball
end

local function clearCarryEffects(thief: Player, carry)
	if carry.visual then
		carry.visual:Destroy()
	end
	setWalkSpeed(thief, Config.NORMAL_WALKSPEED)
end

-- End this thief's carry: delivered = made it home.
local function finish(thief: Player, delivered: boolean, reason: string?)
	local profile = State.get(thief)
	local carry = profile and profile.carrying
	if not carry then
		return
	end
	clearCarryEffects(thief, carry)
	local owner: Player = carry.ownerPlayer
	local result = Logic.finishCarry(profile, delivered)
	local name = result.creature.name

	State.sync(thief)
	State.sync(owner)
	if delivered then
		State.notify(thief, "You stole " .. name .. "!")
		State.notify(owner, thief.DisplayName .. " got away with your " .. name .. "!")
	else
		State.notify(thief, "Steal failed: " .. (reason or "unknown"))
		if result.toOwner then
			State.notify(owner, name .. " came back to you (" .. (reason or "steal failed") .. ")")
		elseif result.refund > 0 then
			State.notify(owner, string.format("%s came back, but your base is full: +%d coins", name, result.refund))
		end
	end
end

local function tryStartSteal(thief: Player, prompt: ProximityPrompt)
	local ownerId = prompt:GetAttribute("OwnerUserId")
	local creatureId = prompt:GetAttribute("CreatureId")
	if type(ownerId) ~= "number" or type(creatureId) ~= "string" then
		return
	end
	local owner = State.playerByUserId(ownerId)
	local root = rootOf(thief)
	if not owner or owner == thief or not root then
		return
	end

	-- Anti-exploit: the thief must really be next to the creature.
	local body = prompt.Parent
	if not body or not body:IsA("BasePart") then
		return
	end
	if (root.Position - (body :: BasePart).Position).Magnitude > prompt.MaxActivationDistance + 6 then
		return
	end

	-- Anti-exploit: how long the walk home must take at least (corner of the plot counts as home).
	local home = PlotService.homePosition(thief)
	if not home then
		return
	end
	local distanceHome = (home - root.Position).Magnitude - Config.PLOT_SIZE * 0.75

	local thiefProfile = State.get(thief)
	local ownerProfile = State.get(owner)
	local ok, message, creature =
		Logic.startSteal(thiefProfile, ownerProfile, creatureId, os.clock(), Logic.minTravelTime(distanceHome))
	if not ok then
		State.notify(thief, message)
		return
	end

	thiefProfile.carrying.ownerPlayer = owner
	thiefProfile.carrying.visual = attachCarryVisual(thief, creature)
	setWalkSpeed(thief, Config.CARRY_WALKSPEED)
	State.sync(owner)
	State.notify(thief, message)
	State.notify(owner, thief.DisplayName .. " is stealing your " .. creature.name .. "! Catch them!")
end

-- Checked 5 times a second for everyone carrying.
local function updateCarries()
	local now = os.clock()
	for thief, profile in State.profiles do
		local carry = profile.carrying
		if carry then
			local root = rootOf(thief)
			local onOwnPlot = root ~= nil and PlotService.isOnOwnPlot(thief, root.Position)
			local ownerRoot = rootOf(carry.ownerPlayer)
			local ownerDistance = if root and ownerRoot then (ownerRoot.Position - root.Position).Magnitude else nil

			local outcome, reason = Logic.checkCarry(carry, now, root ~= nil, onOwnPlot, ownerDistance)
			if outcome == "deliver" then
				finish(thief, true)
			elseif outcome == "fail" then
				if reason == "caught" then
					reason = "caught by " .. carry.ownerPlayer.DisplayName
				end
				finish(thief, false, reason)
			end
		end
	end
end

-- A player is leaving. Call BEFORE saving them.
function StealService.onPlayerRemoving(player: Player)
	-- As a thief: whatever they carry goes back to its owner.
	finish(player, false, player.DisplayName .. " left the game")

	-- As an owner: steals in progress are handed to their thieves now, so the
	-- creature is never in two saves at once.
	local profile = State.get(player)
	if not profile then
		return
	end
	for thief, p in State.profiles do
		if p.carrying and p.carrying.ownerProfile == profile then
			clearCarryEffects(thief, p.carrying)
		end
	end
	for _, entry in Logic.ownerLeft(profile, State.profiles) do
		local thief: Player = entry.thiefKey
		State.sync(thief)
		State.notify(thief, player.DisplayName .. " left, so " .. entry.result.creature.name .. " is yours!")
	end
end

-- A character is being removed (reset, death cleanup): the carry fails at once.
function StealService.onCharacterRemoving(player: Player)
	finish(player, false, "the thief was knocked out")
end

function StealService.init()
	ProximityPromptService.PromptTriggered:Connect(function(prompt, player)
		if prompt.Name == "StealPrompt" then
			tryStartSteal(player, prompt)
		end
	end)

	task.spawn(function()
		while true do
			task.wait(0.2)
			local ok, err = pcall(updateCarries)
			if not ok then
				warn("[StealService] " .. tostring(err)) -- never let one error stop all steals
			end
		end
	end)
end

return StealService
