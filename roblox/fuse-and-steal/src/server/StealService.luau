-- StealService: hold the Steal prompt on someone else's creature, carry it home before
-- time runs out, and don't let the owner catch you. Failing returns it to the owner.

local ProximityPromptService = game:GetService("ProximityPromptService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Creatures = require(Shared:WaitForChild("Creatures"))

local State = require(script.Parent:WaitForChild("State"))
local PlotService = require(script.Parent:WaitForChild("PlotService"))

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

-- A glowing copy of the creature that floats above the thief's head.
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
	ball.Massless = true
	ball.CFrame = root.CFrame * CFrame.new(0, 4 + tier.size / 2, 0)

	local weld = Instance.new("WeldConstraint")
	weld.Part0 = root
	weld.Part1 = ball
	weld.Parent = ball
	ball.Parent = player.Character
	return ball
end

-- End a carry. `delivered` = thief made it home.
local function finishCarry(thief: Player, delivered: boolean, reason: string)
	local thiefProfile = State.get(thief)
	local carry = thiefProfile and thiefProfile.carrying
	if not carry then
		return
	end
	thiefProfile.carrying = nil
	if carry.visual then
		carry.visual:Destroy()
	end
	setWalkSpeed(thief, Config.NORMAL_WALKSPEED)

	local creature = carry.creature
	local owner = carry.owner
	local ownerProfile = owner and owner.Parent and State.get(owner)

	if delivered then
		State.addCreature(thiefProfile, creature, true)
		State.sync(thief)
		State.notify(thief, "You stole " .. creature.name .. "!")
		if ownerProfile then
			State.notify(owner, thief.DisplayName .. " got away with your " .. creature.name .. "!")
		end
		return
	end

	if ownerProfile then
		State.addCreature(ownerProfile, creature, true)
		State.sync(owner)
		State.notify(owner, creature.name .. " came back to you (" .. reason .. ")")
	end
	if thief.Parent then
		State.notify(thief, "Steal failed: " .. reason)
	end
end

local function tryStartSteal(thief: Player, prompt: ProximityPrompt)
	local ownerId = prompt:GetAttribute("OwnerUserId")
	local creatureId = prompt:GetAttribute("CreatureId")
	if type(ownerId) ~= "number" or type(creatureId) ~= "string" then
		return
	end

	local thiefProfile = State.get(thief)
	local owner = State.playerByUserId(ownerId)
	local ownerProfile = owner and State.get(owner)
	if not thiefProfile or not owner or not ownerProfile then
		return
	end
	if owner == thief then
		return
	end
	if thiefProfile.carrying then
		State.notify(thief, "You're already carrying something!")
		return
	end
	if State.isLocked(ownerProfile) then
		State.notify(thief, owner.DisplayName .. "'s base is locked!")
		return
	end
	if not State.hasFreeSlot(thiefProfile) then
		State.notify(thief, "Your base is full. Sell or fuse something first.")
		return
	end
	if not rootOf(thief) then
		return
	end

	local creature = State.removeCreature(ownerProfile, creatureId)
	if not creature then
		return -- already gone (someone else got there first)
	end
	State.sync(owner)

	thiefProfile.carrying = {
		creature = creature,
		owner = owner,
		deadline = os.clock() + Config.CARRY_TIMEOUT,
		visual = attachCarryVisual(thief, creature),
	}
	setWalkSpeed(thief, Config.CARRY_WALKSPEED)

	State.notify(thief, string.format("Run home with %s! %ds left", creature.name, Config.CARRY_TIMEOUT))
	State.notify(owner, thief.DisplayName .. " is stealing your " .. creature.name .. "! Catch them!")
end

-- Checked several times a second for everyone who is carrying.
local function updateCarries()
	local now = os.clock()
	for thief, profile in State.profiles do
		local carry = profile.carrying
		if carry then
			local root = rootOf(thief)
			if not root then
				finishCarry(thief, false, "the thief was knocked out")
			elseif now > carry.deadline then
				finishCarry(thief, false, "took too long")
			elseif PlotService.isOnOwnPlot(thief, root.Position) then
				finishCarry(thief, true, "")
			else
				local owner = carry.owner
				local ownerRoot = owner and owner.Parent and rootOf(owner)
				if ownerRoot and (ownerRoot.Position - root.Position).Magnitude <= Config.CATCH_DISTANCE then
					finishCarry(thief, false, "caught by " .. owner.DisplayName)
				end
			end
		end
	end
end

-- Called by Main when a player leaves: return anything they were carrying.
function StealService.onPlayerRemoving(player: Player)
	finishCarry(player, false, player.DisplayName .. " left the game")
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
			updateCarries()
		end
	end)
end

-- Called by Main when a character is removed: thieves who reset lose the carry at once.
function StealService.onCharacterRemoving(player: Player)
	local profile = State.get(player)
	if profile and profile.carrying then
		finishCarry(player, false, "the thief was knocked out")
	end
end

return StealService
