-- Run with (from roblox/fuse-and-steal):
--   python3 tests/bundle_sources.py
--   luau tests/Client.sim.luau
-- Boots the real server AND the real UI script for one player, then clicks through it:
-- buttons, inventory selection, fusing, selling, lock countdown, messages, and being robbed.
local mock = require("./RobloxMock")
local Config = require("../src/shared/Config")
local V3 = mock.Vector3

local passed, failed = 0, 0
local function check(name, cond)
	if cond then
		passed += 1
	else
		failed += 1
		print("FAIL: " .. name)
	end
end
local function section(name)
	print("-- " .. name)
end

local function click(button)
	assert(button, "button not found")
	button.Activated:Fire()
	mock.advance(Config.ACTION_COOLDOWN + 0.05)
end

-- Inventory rows are the TextButtons inside the ScrollingFrame.
local function rows(gui)
	local list = mock.findAll(gui, "ScrollingFrame")[1]
	local out = {}
	for _, child in list:GetChildren() do
		if child.ClassName == "TextButton" then
			table.insert(out, child)
		end
	end
	return out
end

local function toasts(gui)
	local out = {}
	for _, label in mock.findAll(gui, "TextLabel") do
		if label.Parent and label.Parent.ClassName == "Frame" and label.Size and label.Size[1] == 500 then
			table.insert(out, label.Text)
		end
	end
	return out
end

local function hasToast(gui, needle)
	for _, t in toasts(gui) do
		if string.find(t, needle, 1, true) then
			return true
		end
	end
	return false
end

-- Walk up to the creature and hold its Steal prompt (the server checks distance).
local function steal(prompt, thief)
	mock.moveTo(thief, prompt.Parent.Position + V3.new(0, 0, 2))
	mock.triggerPrompt(prompt, thief)
end

---------------------------------------------------------------- Start
section("UI boots")
mock.start()
local robber = mock.join("Robber") -- joins first so their creature exists before Alice's UI starts
mock.spawn(robber)
mock.advance(0.5)

local alice = mock.join("Alice")
mock.spawn(alice)
local gui = mock.startClient(alice)
mock.advance(1)
check("no errors starting the UI", #mock.errors == 0)
check("UI created", gui ~= nil)

local coinLabel = mock.findText(gui, "Coins:", "TextLabel")
check("coin label shows coins", coinLabel ~= nil)
mock.advance(5)
check("coin label updates with income", coinLabel and string.find(coinLabel.Text, tostring(mock.leaderstat(alice, "Coins")), 1, true) ~= nil)
check("coin label shows per second", coinLabel and string.find(coinLabel.Text, "+1/s", 1, true) ~= nil)

---------------------------------------------------------------- Own vs other prompts
section("steal prompts")
local mine = mock.promptsOf(alice)[1]
local theirs = mock.promptsOf(robber)[1]
check("my own creature's Steal prompt is hidden", mine and mine.Enabled == false)
check("other players' Steal prompts stay visible", theirs and theirs.Enabled ~= false)

---------------------------------------------------------------- Buying
section("buy egg button")
local eggButton = mock.findText(gui, "Buy Egg", "TextButton")
click(eggButton)
check("egg bought via the button", #mock.promptsOf(alice) == 2)
check("hatch message shown", hasToast(gui, "You hatched"))
check("new creature's prompt is hidden too", mock.promptsOf(alice)[2].Enabled == false)

---------------------------------------------------------------- Inventory panel
section("inventory panel")
local bag = mock.findText(gui, "Creatures", "TextButton")
local panel = mock.findAll(gui, "ScrollingFrame")[1].Parent
check("panel starts hidden", panel.Visible == false)
click(bag)
check("bag opens the panel", panel.Visible == true)
check("panel lists both creatures", #rows(gui) == 2)
check("panel title shows slots", mock.findText(gui, "Creatures 2/" .. Config.SLOTS_PER_PLOT) ~= nil)

-- Selecting.
local fuseButton = mock.findText(gui, "Fuse (", "TextButton")
local sellButton = mock.findText(gui, "Sell", "TextButton")
click(fuseButton) -- nothing selected: must do nothing
check("fuse with nothing selected does nothing", #mock.promptsOf(alice) == 2)

click(rows(gui)[1])
check("one selected: sell shows the price", string.find(sellButton.Text, "+", 1, true) ~= nil)
click(rows(gui)[1]) -- deselect
check("deselect works", sellButton.Text == "Sell")

-- Selecting 3 keeps only the latest 2.
click(eggButton)
check("third creature listed", #rows(gui) == 3)
click(rows(gui)[1])
click(rows(gui)[2])
click(rows(gui)[3])
local selectedCount = 0
for _, r in rows(gui) do
	if r.BackgroundColor3:ToHex() == "5A5A8C" then
		selectedCount += 1
	end
end
check("never more than 2 selected", selectedCount == 2)

-- Fuse through the UI.
mock.advance(30) -- afford the fee
click(fuseButton)
check("fused via the UI", #mock.promptsOf(alice) == 2)
check("fusion message shown", hasToast(gui, "FUSION"))
check("selection cleared after fuse", sellButton.Text == "Sell")

-- Sell through the UI.
click(rows(gui)[#rows(gui)])
click(sellButton)
check("sold via the UI", #mock.promptsOf(alice) == 1)
check("sold message", hasToast(gui, "Sold"))

---------------------------------------------------------------- Lock countdown
section("lock button")
local lockButton = mock.findText(gui, "Lock Base", "TextButton")
click(lockButton)
mock.advance(1)
check("button counts down while locked", string.find(lockButton.Text, "Locked", 1, true) ~= nil)
mock.advance(Config.LOCK_DURATION)
check("then shows recharge", string.find(lockButton.Text, "Ready in", 1, true) ~= nil)
click(lockButton)
check("pressing during recharge is refused", hasToast(gui, "recharging"))
mock.advance(Config.LOCK_COOLDOWN)
check("button resets when ready", lockButton.Text == "Lock Base")

---------------------------------------------------------------- Messages
section("messages")
for _ = 1, 8 do
	click(fuseButton) -- nothing selected: no message; use egg spam instead
	click(eggButton)
end
mock.advance(0.1)
check("never more than 4 messages on screen", #toasts(gui) == 4)
mock.advance(5)
check("messages fade away", #toasts(gui) == 0)

---------------------------------------------------------------- Being robbed while something is selected
section("robbed while selected")
local before = #rows(gui)
click(rows(gui)[1])
local victimPrompt = nil
for _, prompt in mock.promptsOf(alice) do
	victimPrompt = prompt
end
mock.moveTo(robber, mock.plotCenter(alice) + V3.new(0, 3, 0))
mock.moveTo(alice, V3.new(0, 3, 0)) -- far from the thief
-- Steal the creature that's selected in Alice's UI.
local selectedRow = rows(gui)[1]
local selectedId = nil
for _, c in mock.lastInventory(alice).creatures do
	if string.find(selectedRow.Text, c.name, 1, true) then
		selectedId = c.id
	end
end
for _, prompt in mock.promptsOf(alice) do
	if prompt:GetAttribute("CreatureId") == selectedId then
		victimPrompt = prompt
	end
end
steal(victimPrompt, robber)
mock.advance(0.1)
check("list updates when robbed", #rows(gui) == before - 1)
check("stolen creature dropped from selection", sellButton.Text == "Sell")
check("warning shown", hasToast(gui, "is stealing your"))

click(sellButton) -- must not try to sell the stolen one
check("sell after robbery does nothing", #rows(gui) == before - 1)

---------------------------------------------------------------- Summary
for _, e in mock.errors do
	print("SCRIPT ERROR: " .. e)
end
print(string.format("%d passed, %d failed", passed, failed))
if failed > 0 or #mock.errors > 0 then
	error("client simulation failed")
end
