-- PlotService: builds the plots in a ring, gives one to each player and draws their creatures.
-- Everything is created from code, so the game runs on an empty Baseplate place.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Creatures = require(Shared:WaitForChild("Creatures"))

local PlotService = {}

local plots = {} -- array of plot records
local plotByPlayer = {} -- [Player] = plot record

local function rgb(c)
	return Color3.fromRGB(c[1], c[2], c[3])
end

local function makePart(props): Part
	local part = Instance.new("Part")
	part.Anchored = true
	part.TopSurface = Enum.SurfaceType.Smooth
	part.BottomSurface = Enum.SurfaceType.Smooth
	for key, value in props do
		(part :: any)[key] = value
	end
	return part
end

local function makeLabel(parent: Instance, text: string, color: Color3, size: UDim2, offsetY: number)
	local gui = Instance.new("BillboardGui")
	gui.Size = size
	gui.StudsOffset = Vector3.new(0, offsetY, 0)
	gui.AlwaysOnTop = false
	gui.MaxDistance = 120
	gui.Parent = parent

	local label = Instance.new("TextLabel")
	label.Size = UDim2.fromScale(1, 1)
	label.BackgroundTransparency = 1
	label.Text = text
	label.TextColor3 = color
	label.TextStrokeTransparency = 0.3
	label.TextScaled = true
	label.Font = Enum.Font.FredokaOne
	label.RichText = true
	label.Parent = gui
	return gui, label
end

local function ensureGround()
	if workspace:FindFirstChild("Baseplate") then
		return
	end
	makePart({
		Name = "Baseplate",
		Size = Vector3.new(512, 4, 512),
		Position = Vector3.new(0, -2, 0),
		Color = Color3.fromRGB(110, 170, 90),
		Material = Enum.Material.Grass,
		Parent = workspace,
	})
end

-- Slot positions: 2 rows of 5 pedestals near the back of the plot.
local function slotOffset(index: number): Vector3
	local perRow = 5
	local row = (index - 1) // perRow
	local col = (index - 1) % perRow
	local spacing = Config.PLOT_SIZE / (perRow + 1)
	local x = -Config.PLOT_SIZE / 2 + spacing * (col + 1)
	local z = -Config.PLOT_SIZE / 2 + 6 + row * 9
	return Vector3.new(x, 0, z)
end

function PlotService.init()
	ensureGround()

	local folder = Instance.new("Folder")
	folder.Name = "Plots"
	folder.Parent = workspace

	for i = 1, Config.PLOT_COUNT do
		local angle = (i - 1) / Config.PLOT_COUNT * math.pi * 2
		local position = Vector3.new(math.cos(angle), 0, math.sin(angle)) * Config.PLOT_RING_RADIUS
		-- Face each plot towards the map centre: its open "front" (+Z local) points inward.
		local cf = CFrame.lookAt(position, Vector3.zero) * CFrame.Angles(0, math.pi, 0)

		local model = Instance.new("Model")
		model.Name = "Plot" .. i

		local base = makePart({
			Name = "Base",
			Size = Vector3.new(Config.PLOT_SIZE, 1, Config.PLOT_SIZE),
			CFrame = cf * CFrame.new(0, 0.5, 0),
			Color = Color3.fromRGB(150, 150, 160),
			Material = Enum.Material.SmoothPlastic,
			Parent = model,
		})

		local pedestals = {}
		for s = 1, Config.SLOTS_PER_PLOT do
			pedestals[s] = makePart({
				Name = "Pedestal" .. s,
				Size = Vector3.new(4, 1, 4),
				CFrame = cf * CFrame.new(slotOffset(s) + Vector3.new(0, 1.5, 0)),
				Color = Color3.fromRGB(90, 90, 100),
				Material = Enum.Material.Slate,
				Parent = model,
			})
		end

		local sign = makePart({
			Name = "Sign",
			Size = Vector3.new(1, 1, 1),
			Transparency = 1,
			CanCollide = false,
			CFrame = cf * CFrame.new(0, 10, -Config.PLOT_SIZE / 2 + 2),
			Parent = model,
		})
		local _, signLabel = makeLabel(sign, "Empty plot", Color3.new(1, 1, 1), UDim2.fromOffset(300, 60), 0)

		-- Visual shield shown while the base is locked. It does not block movement;
		-- the server simply refuses steals while it is up.
		local shield = makePart({
			Name = "Shield",
			Shape = Enum.PartType.Ball,
			Size = Vector3.one * Config.PLOT_SIZE * 1.45, -- balls must be uniform; half sits underground
			CFrame = cf,
			Color = Color3.fromRGB(80, 160, 255),
			Material = Enum.Material.ForceField,
			Transparency = 1,
			CanCollide = false,
			CanQuery = false,
			CanTouch = false,
			Parent = model,
		})

		local creatureFolder = Instance.new("Folder")
		creatureFolder.Name = "Creatures"
		creatureFolder.Parent = model

		model.PrimaryPart = base
		model.Parent = folder

		plots[i] = {
			index = i,
			model = model,
			cframe = cf,
			pedestals = pedestals,
			signLabel = signLabel,
			shield = shield,
			creatureFolder = creatureFolder,
			owner = nil,
		}
	end
end

function PlotService.assign(player: Player)
	for _, plot in plots do
		if plot.owner == nil then
			plot.owner = player
			plotByPlayer[player] = plot
			plot.signLabel.Text = player.DisplayName .. "'s Base"
			plot.model:SetAttribute("OwnerUserId", player.UserId)
			return plot
		end
	end
	return nil -- server full; Main kicks the player
end

function PlotService.release(player: Player)
	local plot = plotByPlayer[player]
	if not plot then
		return
	end
	plot.owner = nil
	plotByPlayer[player] = nil
	plot.signLabel.Text = "Empty plot"
	plot.model:SetAttribute("OwnerUserId", nil)
	plot.creatureFolder:ClearAllChildren()
	plot.shield.Transparency = 1
end

function PlotService.getPlot(player: Player)
	return plotByPlayer[player]
end

-- Where a player's character should stand on their own plot.
function PlotService.spawnCFrame(player: Player): CFrame?
	local plot = plotByPlayer[player]
	if not plot then
		return nil
	end
	return plot.cframe * CFrame.new(0, 5, Config.PLOT_SIZE / 2 - 6)
end

-- Centre of the player's plot, at ground level.
function PlotService.homePosition(player: Player): Vector3?
	local plot = plotByPlayer[player]
	return plot and plot.cframe.Position
end

-- True if `position` is on top of this player's plot.
function PlotService.isOnOwnPlot(player: Player, position: Vector3): boolean
	local plot = plotByPlayer[player]
	if not plot then
		return false
	end
	local localPos = plot.cframe:PointToObjectSpace(position)
	local half = Config.PLOT_SIZE / 2
	return math.abs(localPos.X) <= half and math.abs(localPos.Z) <= half and localPos.Y < 20
end

function PlotService.setLocked(player: Player, locked: boolean)
	local plot = plotByPlayer[player]
	if plot then
		plot.shield.Transparency = if locked then 0.4 else 1
	end
end

-- Redraw every creature on the player's pedestals, with a Steal prompt on each.
function PlotService.render(player: Player, creatureList)
	local plot = plotByPlayer[player]
	if not plot then
		return
	end
	plot.creatureFolder:ClearAllChildren()

	for i, c in creatureList do
		local pedestal = plot.pedestals[i]
		if not pedestal then
			break -- more creatures than slots (can happen briefly after a returned steal)
		end
		local tier = Creatures.getTier(c.rarity)

		local body = makePart({
			Name = c.id,
			Shape = Enum.PartType.Ball,
			Size = Vector3.one * tier.size,
			CFrame = pedestal.CFrame * CFrame.new(0, 0.5 + tier.size / 2, 0),
			Color = rgb(c.color),
			Material = if tier.name == "Mythic" or tier.name == "Legendary" then Enum.Material.Neon else Enum.Material.SmoothPlastic,
			CanCollide = false,
			Parent = plot.creatureFolder,
		})

		local tierHex = rgb(tier.color):ToHex()
		makeLabel(
			body,
			string.format('%s\n<font color="#%s">%s</font>  +%d/s', c.name, tierHex, tier.name, c.income),
			Color3.new(1, 1, 1),
			UDim2.fromOffset(160, 50),
			tier.size / 2 + 1.5
		)

		local prompt = Instance.new("ProximityPrompt")
		prompt.Name = "StealPrompt"
		prompt.ActionText = "Steal"
		prompt.ObjectText = c.name
		prompt.HoldDuration = Config.STEAL_HOLD_SECONDS
		prompt.MaxActivationDistance = Config.STEAL_PROMPT_DISTANCE
		prompt.RequiresLineOfSight = false
		prompt:SetAttribute("OwnerUserId", player.UserId)
		prompt:SetAttribute("CreatureId", c.id)
		prompt.Parent = body
	end
end

return PlotService
