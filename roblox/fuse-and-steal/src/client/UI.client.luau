-- UI: the player's screen. Coins, Buy Egg, Lock, inventory list, Fuse/Sell, and pop-up messages.
-- All buttons just ask the server; the server decides what actually happens.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local player = Players.LocalPlayer
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Creatures = require(Shared:WaitForChild("Creatures"))
local Remotes = ReplicatedStorage:WaitForChild("Remotes")

local inventory = {} -- latest creature list from the server
local slots = Config.SLOTS_PER_PLOT
local selected = {} -- ordered list of selected creature ids (max 2)

---------------------------------------------------------------- Hide Steal prompts on my own creatures
local function hideIfMine(obj: Instance)
	if obj:IsA("ProximityPrompt") and obj:GetAttribute("OwnerUserId") == player.UserId then
		obj.Enabled = false -- local only; other players still see it
	end
end
for _, obj in workspace:GetDescendants() do
	hideIfMine(obj)
end
workspace.DescendantAdded:Connect(hideIfMine)

---------------------------------------------------------------- Building blocks
local function corner(parent: Instance, radius: number)
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0, radius)
	c.Parent = parent
end

local function button(parent: Instance, text: string, color: Color3, size: UDim2): TextButton
	local b = Instance.new("TextButton")
	b.Size = size
	b.BackgroundColor3 = color
	b.Text = text
	b.TextColor3 = Color3.new(1, 1, 1)
	b.TextScaled = true
	b.Font = Enum.Font.FredokaOne
	b.AutoButtonColor = true
	corner(b, 10)
	b.Parent = parent
	return b
end

local gui = Instance.new("ScreenGui")
gui.Name = "FuseAndSteal"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = false
gui.Parent = player:WaitForChild("PlayerGui")

---------------------------------------------------------------- Coins (top centre)
local coinLabel = Instance.new("TextLabel")
coinLabel.Size = UDim2.fromOffset(320, 44)
coinLabel.Position = UDim2.new(0.5, -160, 0, 8)
coinLabel.BackgroundColor3 = Color3.fromRGB(30, 30, 40)
coinLabel.BackgroundTransparency = 0.2
coinLabel.TextColor3 = Color3.fromRGB(255, 215, 60)
coinLabel.TextScaled = true
coinLabel.Font = Enum.Font.FredokaOne
coinLabel.Text = "Coins: 0"
corner(coinLabel, 12)
coinLabel.Parent = gui

local function refreshCoins()
	local stats = player:FindFirstChild("leaderstats")
	if not stats then
		return
	end
	local coins = stats:FindFirstChild("Coins")
	local perSecond = stats:FindFirstChild("Per Second")
	if coins and perSecond then
		coinLabel.Text = string.format("Coins: %d  (+%d/s)", coins.Value, perSecond.Value)
	end
end

task.spawn(function()
	local stats = player:WaitForChild("leaderstats")
	local coins = stats:WaitForChild("Coins")
	local perSecond = stats:WaitForChild("Per Second")
	coins.Changed:Connect(refreshCoins)
	perSecond.Changed:Connect(refreshCoins)
	refreshCoins()
end)

---------------------------------------------------------------- Action buttons (bottom centre)
local bar = Instance.new("Frame")
bar.Size = UDim2.fromOffset(420, 56)
bar.Position = UDim2.new(0.5, -210, 1, -70)
bar.BackgroundTransparency = 1
bar.Parent = gui
local barLayout = Instance.new("UIListLayout")
barLayout.FillDirection = Enum.FillDirection.Horizontal
barLayout.HorizontalAlignment = Enum.HorizontalAlignment.Center
barLayout.Padding = UDim.new(0, 10)
barLayout.Parent = bar

local eggButton = button(bar, string.format("Buy Egg (%d)", Config.EGG_COST), Color3.fromRGB(60, 170, 90), UDim2.fromOffset(150, 56))
local lockButton = button(bar, "Lock Base", Color3.fromRGB(60, 120, 220), UDim2.fromOffset(120, 56))
local bagButton = button(bar, "Creatures", Color3.fromRGB(150, 90, 210), UDim2.fromOffset(130, 56))

eggButton.Activated:Connect(function()
	Remotes.BuyEgg:FireServer()
end)
lockButton.Activated:Connect(function()
	Remotes.Lock:FireServer()
end)

-- Countdown on the lock button so players know when it is up/ready.
Remotes.LockState.OnClientEvent:Connect(function(lockSeconds: number, cooldownSeconds: number)
	task.spawn(function()
		for t = cooldownSeconds, 1, -1 do
			local elapsed = cooldownSeconds - t
			if elapsed < lockSeconds then
				lockButton.Text = string.format("Locked %ds", lockSeconds - elapsed)
				lockButton.BackgroundColor3 = Color3.fromRGB(40, 200, 255)
			else
				lockButton.Text = string.format("Ready in %ds", t)
				lockButton.BackgroundColor3 = Color3.fromRGB(90, 90, 110)
			end
			task.wait(1)
		end
		lockButton.Text = "Lock Base"
		lockButton.BackgroundColor3 = Color3.fromRGB(60, 120, 220)
	end)
end)

---------------------------------------------------------------- Inventory panel (right side)
local panel = Instance.new("Frame")
panel.Size = UDim2.fromOffset(300, 420)
panel.Position = UDim2.new(1, -316, 0.5, -210)
panel.BackgroundColor3 = Color3.fromRGB(30, 30, 40)
panel.BackgroundTransparency = 0.1
panel.Visible = false
corner(panel, 14)
panel.Parent = gui

local title = Instance.new("TextLabel")
title.Size = UDim2.new(1, -20, 0, 34)
title.Position = UDim2.fromOffset(10, 6)
title.BackgroundTransparency = 1
title.TextColor3 = Color3.new(1, 1, 1)
title.TextScaled = true
title.Font = Enum.Font.FredokaOne
title.Text = "Creatures"
title.Parent = panel

local hint = Instance.new("TextLabel")
hint.Size = UDim2.new(1, -20, 0, 20)
hint.Position = UDim2.fromOffset(10, 40)
hint.BackgroundTransparency = 1
hint.TextColor3 = Color3.fromRGB(180, 180, 200)
hint.TextScaled = true
hint.Font = Enum.Font.Gotham
hint.Text = "Pick 2 to fuse, or 1 to sell"
hint.Parent = panel

local list = Instance.new("ScrollingFrame")
list.Size = UDim2.new(1, -20, 1, -136)
list.Position = UDim2.fromOffset(10, 66)
list.BackgroundTransparency = 1
list.BorderSizePixel = 0
list.ScrollBarThickness = 6
list.AutomaticCanvasSize = Enum.AutomaticSize.Y
list.CanvasSize = UDim2.new()
list.Parent = panel
local listLayout = Instance.new("UIListLayout")
listLayout.Padding = UDim.new(0, 6)
listLayout.SortOrder = Enum.SortOrder.LayoutOrder
listLayout.Parent = list

local actions = Instance.new("Frame")
actions.Size = UDim2.new(1, -20, 0, 54)
actions.Position = UDim2.new(0, 10, 1, -62)
actions.BackgroundTransparency = 1
actions.Parent = panel
local actionsLayout = Instance.new("UIListLayout")
actionsLayout.FillDirection = Enum.FillDirection.Horizontal
actionsLayout.Padding = UDim.new(0, 10)
actionsLayout.Parent = actions

local fuseButton = button(actions, string.format("Fuse (%d)", Config.FUSE_COST), Color3.fromRGB(230, 90, 160), UDim2.new(0.5, -5, 1, 0))
local sellButton = button(actions, "Sell", Color3.fromRGB(200, 140, 40), UDim2.new(0.5, -5, 1, 0))

bagButton.Activated:Connect(function()
	panel.Visible = not panel.Visible
end)

local function isSelected(id: string): boolean
	return table.find(selected, id) ~= nil
end

local renderList -- forward declaration

local function toggle(id: string)
	local index = table.find(selected, id)
	if index then
		table.remove(selected, index)
	else
		table.insert(selected, id)
		if #selected > 2 then
			table.remove(selected, 1) -- keep the two most recent picks
		end
	end
	renderList()
end

local function refreshActionButtons()
	fuseButton.BackgroundTransparency = if #selected == 2 then 0 else 0.6
	sellButton.BackgroundTransparency = if #selected == 1 then 0 else 0.6
	if #selected == 1 then
		for _, c in inventory do
			if c.id == selected[1] then
				sellButton.Text = string.format("Sell (+%d)", Creatures.sellValue(c, Config.SELL_MULTIPLIER))
			end
		end
	else
		sellButton.Text = "Sell"
	end
end

function renderList()
	for _, child in list:GetChildren() do
		if child:IsA("TextButton") then
			child:Destroy()
		end
	end

	-- Best creatures first.
	local sorted = table.clone(inventory)
	table.sort(sorted, function(a, b)
		return a.income > b.income
	end)

	for order, c in sorted do
		local tier = Creatures.getTier(c.rarity)
		local tierColor = Color3.fromRGB(tier.color[1], tier.color[2], tier.color[3])
		local row = Instance.new("TextButton")
		row.LayoutOrder = order
		row:SetAttribute("CreatureId", c.id)
		row.Size = UDim2.new(1, -8, 0, 44)
		row.BackgroundColor3 = if isSelected(c.id) then Color3.fromRGB(90, 90, 140) else Color3.fromRGB(50, 50, 65)
		row.RichText = true
		row.Text = string.format('  %s  <font color="#%s">%s</font>  +%d/s', c.name, tierColor:ToHex(), c.rarity, c.income)
		row.TextXAlignment = Enum.TextXAlignment.Left
		row.TextColor3 = Color3.new(1, 1, 1)
		row.TextSize = 16
		row.Font = Enum.Font.GothamBold
		row.AutoButtonColor = true
		corner(row, 8)

		local swatch = Instance.new("Frame")
		swatch.Size = UDim2.fromOffset(6, 32)
		swatch.Position = UDim2.new(1, -14, 0.5, -16)
		swatch.BackgroundColor3 = Color3.fromRGB(c.color[1], c.color[2], c.color[3])
		swatch.BorderSizePixel = 0
		swatch.Parent = row

		row.Activated:Connect(function()
			toggle(c.id)
		end)
		row.Parent = list
	end

	title.Text = string.format("Creatures %d/%d", #inventory, slots)
	refreshActionButtons()
end

fuseButton.Activated:Connect(function()
	if #selected == 2 then
		Remotes.Fuse:FireServer(selected[1], selected[2])
		table.clear(selected)
	end
end)

sellButton.Activated:Connect(function()
	if #selected == 1 then
		Remotes.Sell:FireServer(selected[1])
		table.clear(selected)
	end
end)

Remotes.Inventory.OnClientEvent:Connect(function(payload)
	inventory = payload.creatures or {}
	slots = payload.slots or slots
	-- Drop selections for creatures we no longer own (stolen, fused, sold).
	for i = #selected, 1, -1 do
		local stillOwned = false
		for _, c in inventory do
			if c.id == selected[i] then
				stillOwned = true
				break
			end
		end
		if not stillOwned then
			table.remove(selected, i)
		end
	end
	renderList()
end)

---------------------------------------------------------------- Pop-up messages (stacked under coins)
local toastHolder = Instance.new("Frame")
toastHolder.Size = UDim2.fromOffset(520, 200)
toastHolder.Position = UDim2.new(0.5, -260, 0, 60)
toastHolder.BackgroundTransparency = 1
toastHolder.Parent = gui
local toastLayout = Instance.new("UIListLayout")
toastLayout.Padding = UDim.new(0, 4)
toastLayout.HorizontalAlignment = Enum.HorizontalAlignment.Center
toastLayout.Parent = toastHolder

Remotes.Notify.OnClientEvent:Connect(function(text: string)
	local toast = Instance.new("TextLabel")
	toast.Size = UDim2.fromOffset(500, 34)
	toast.BackgroundColor3 = Color3.fromRGB(20, 20, 28)
	toast.BackgroundTransparency = 0.15
	toast.TextColor3 = Color3.new(1, 1, 1)
	toast.TextScaled = true
	toast.Font = Enum.Font.GothamBold
	toast.Text = text
	corner(toast, 8)
	toast.Parent = toastHolder

	-- Keep at most 4 messages on screen.
	local toasts = {}
	for _, child in toastHolder:GetChildren() do
		if child:IsA("TextLabel") then
			table.insert(toasts, child)
		end
	end
	if #toasts > 4 then
		toasts[1]:Destroy()
	end

	task.delay(3.5, function()
		if toast.Parent then
			local fade = TweenService:Create(toast, TweenInfo.new(0.5), { TextTransparency = 1, BackgroundTransparency = 1 })
			fade:Play()
			fade.Completed:Wait()
			toast:Destroy()
		end
	end)
end)
