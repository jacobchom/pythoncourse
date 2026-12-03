-- RobloxMock: a small fake Roblox engine, just big enough to run this game's SERVER scripts
-- unmodified outside Studio. Time is virtual: nothing happens until you call mock.advance(seconds).
--
-- It is not Roblox. No physics, no rendering, no replication: characters only move when a test
-- moves them. It exists to test the server's logic and timing at its weakest moments.

local Sources = require("./generated/Sources")

math.randomseed(12345) -- same hatches and fusions every run, so failures are repeatable

local mock = {
	errors = {}, -- script errors (any entry = a bug)
	warnings = {}, -- warn() calls
	clock = 0, -- virtual os.clock()
	unixBase = 1700000000,
	unixOffset = 0, -- add to jump os.time() forward (offline earnings)
	ds = { failGet = false, failSet = false, errText = "DataStore request failed", getDelay = 0, sets = 0 },
	dsData = {}, -- [storeName] = { [key] = value }
}

---------------------------------------------------------------- Scheduler (virtual time)
local queue = {}
local seq = 0

local function resume(co, ...)
	local ok, err = coroutine.resume(co, ...)
	if not ok then
		table.insert(mock.errors, tostring(err) .. "\n" .. debug.traceback(co))
	end
end

local function schedule(at, co, ...)
	seq += 1
	table.insert(queue, { at = at, seq = seq, co = co, args = table.pack(...) })
end

local task = {}
function task.spawn(f, ...)
	local co = if type(f) == "thread" then f else coroutine.create(f)
	resume(co, ...)
	return co
end
function task.defer(f, ...)
	local co = if type(f) == "thread" then f else coroutine.create(f)
	schedule(mock.clock, co, ...)
	return co
end
function task.delay(t, f, ...)
	local co = if type(f) == "thread" then f else coroutine.create(f)
	schedule(mock.clock + (t or 0), co, ...)
	return co
end
function task.wait(t)
	t = math.max(t or 0.03, 0.001)
	local co = coroutine.running()
	assert(co, "task.wait called outside a script thread")
	schedule(mock.clock + t, co, t)
	return coroutine.yield()
end

-- Run everything due in the next `seconds` of game time, in order.
function mock.advance(seconds)
	local target = mock.clock + seconds
	while true do
		local bestIndex = nil
		for i, e in queue do
			if e.at <= target and (bestIndex == nil or e.at < queue[bestIndex].at or (e.at == queue[bestIndex].at and e.seq < queue[bestIndex].seq)) then
				bestIndex = i
			end
		end
		if not bestIndex then
			break
		end
		local e = table.remove(queue, bestIndex)
		mock.clock = math.max(mock.clock, e.at)
		resume(e.co, table.unpack(e.args, 1, e.args.n))
	end
	mock.clock = target
end

---------------------------------------------------------------- Signals
local Signal = {}
Signal.__index = Signal
function Signal.new()
	return setmetatable({ handlers = {} }, Signal)
end
function Signal:Connect(fn)
	local entry = { fn = fn, connected = true }
	table.insert(self.handlers, entry)
	return {
		Disconnect = function()
			entry.connected = false
		end,
	}
end
function Signal:Wait()
	local co = coroutine.running()
	local conn
	conn = self:Connect(function(...)
		conn.Disconnect()
		task.spawn(co, ...)
	end)
	return coroutine.yield()
end
function Signal:Fire(...)
	for _, h in table.clone(self.handlers) do
		if h.connected then
			task.spawn(h.fn, ...)
		end
	end
end

---------------------------------------------------------------- Datatypes
local Vector3 = {}
local V3MT = {}
function Vector3.new(x, y, z)
	return setmetatable({ X = x or 0, Y = y or 0, Z = z or 0 }, V3MT)
end
V3MT.__add = function(a, b)
	return Vector3.new(a.X + b.X, a.Y + b.Y, a.Z + b.Z)
end
V3MT.__sub = function(a, b)
	return Vector3.new(a.X - b.X, a.Y - b.Y, a.Z - b.Z)
end
V3MT.__mul = function(a, b)
	if type(a) == "number" then
		a, b = b, a
	end
	if type(b) == "number" then
		return Vector3.new(a.X * b, a.Y * b, a.Z * b)
	end
	return Vector3.new(a.X * b.X, a.Y * b.Y, a.Z * b.Z)
end
V3MT.__div = function(a, b)
	return Vector3.new(a.X / b, a.Y / b, a.Z / b)
end
V3MT.__unm = function(a)
	return Vector3.new(-a.X, -a.Y, -a.Z)
end
V3MT.__index = function(v, k)
	if k == "Magnitude" then
		return math.sqrt(v.X * v.X + v.Y * v.Y + v.Z * v.Z)
	elseif k == "Unit" then
		local m = math.sqrt(v.X * v.X + v.Y * v.Y + v.Z * v.Z)
		return Vector3.new(v.X / m, v.Y / m, v.Z / m)
	end
	return nil
end
V3MT.__tostring = function(v)
	return string.format("(%.2f, %.2f, %.2f)", v.X, v.Y, v.Z)
end
Vector3.zero = Vector3.new(0, 0, 0)
Vector3.one = Vector3.new(1, 1, 1)

local function cross(a, b)
	return Vector3.new(a.Y * b.Z - a.Z * b.Y, a.Z * b.X - a.X * b.Z, a.X * b.Y - a.Y * b.X)
end

-- CFrame: position p + rotation matrix R (rows).
local CFrame = {}
local CFMT = {}
local function makeCF(p, R)
	return setmetatable({ p = p, R = R }, CFMT)
end
local IDENTITY = { { 1, 0, 0 }, { 0, 1, 0 }, { 0, 0, 1 } }
function CFrame.new(x, y, z)
	if type(x) == "table" then
		return makeCF(x, IDENTITY)
	end
	return makeCF(Vector3.new(x, y, z), IDENTITY)
end
local function matMul(A, B)
	local C = {}
	for i = 1, 3 do
		C[i] = {}
		for j = 1, 3 do
			C[i][j] = A[i][1] * B[1][j] + A[i][2] * B[2][j] + A[i][3] * B[3][j]
		end
	end
	return C
end
local function matVec(A, v)
	return Vector3.new(
		A[1][1] * v.X + A[1][2] * v.Y + A[1][3] * v.Z,
		A[2][1] * v.X + A[2][2] * v.Y + A[2][3] * v.Z,
		A[3][1] * v.X + A[3][2] * v.Y + A[3][3] * v.Z
	)
end
local function transpose(A)
	return { { A[1][1], A[2][1], A[3][1] }, { A[1][2], A[2][2], A[3][2] }, { A[1][3], A[2][3], A[3][3] } }
end
function CFrame.Angles(rx, ry, rz)
	local cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
	local Rx = { { 1, 0, 0 }, { 0, cx, -sx }, { 0, sx, cx } }
	local Ry = { { cy, 0, sy }, { 0, 1, 0 }, { -sy, 0, cy } }
	local Rz = { { cz, -sz, 0 }, { sz, cz, 0 }, { 0, 0, 1 } }
	return makeCF(Vector3.zero, matMul(matMul(Rx, Ry), Rz))
end
function CFrame.lookAt(pos, target)
	local look = (target - pos).Unit
	local right = cross(look, Vector3.new(0, 1, 0)).Unit
	local up = cross(right, look)
	local back = -look
	-- Columns are the right, up and back vectors.
	return makeCF(pos, {
		{ right.X, up.X, back.X },
		{ right.Y, up.Y, back.Y },
		{ right.Z, up.Z, back.Z },
	})
end
CFMT.__mul = function(a, b)
	if getmetatable(b) == V3MT then
		return a.p + matVec(a.R, b)
	end
	return makeCF(a.p + matVec(a.R, b.p), matMul(a.R, b.R))
end
CFMT.__index = function(cf, k)
	if k == "Position" then
		return cf.p
	elseif k == "PointToObjectSpace" then
		return function(self, v)
			return matVec(transpose(self.R), v - self.p)
		end
	end
	return nil
end

local Color3 = {}
local C3MT = {}
C3MT.__index = {
	ToHex = function(c)
		return string.format("%02X%02X%02X", math.floor(c.R * 255 + 0.5), math.floor(c.G * 255 + 0.5), math.floor(c.B * 255 + 0.5))
	end,
}
function Color3.new(r, g, b)
	return setmetatable({ R = r or 0, G = g or 0, B = b or 0 }, C3MT)
end
function Color3.fromRGB(r, g, b)
	assert(type(r) == "number" and type(g) == "number" and type(b) == "number", "Color3.fromRGB needs numbers")
	return Color3.new(r / 255, g / 255, b / 255)
end

local UDim2 = {
	new = function(...)
		return { ... }
	end,
	fromOffset = function(...)
		return { ... }
	end,
	fromScale = function(...)
		return { ... }
	end,
}

local UDim = {
	new = function(...)
		return { ... }
	end,
}
local TweenInfo = {
	new = function(t)
		return { Time = t or 1 }
	end,
}

local RandomLib = {
	new = function(_seed)
		return {
			NextNumber = function(_self, lo, hi)
				lo, hi = lo or 0, hi or 1
				return lo + math.random() * (hi - lo)
			end,
			NextInteger = function(_self, lo, hi)
				return math.random(lo, hi)
			end,
		}
	end,
}

local Enum = setmetatable({}, {
	__index = function(_, group)
		return setmetatable({}, {
			__index = function(_, item)
				return "Enum." .. group .. "." .. item
			end,
		})
	end,
})

---------------------------------------------------------------- Instances
local Methods = {}
local SIGNAL_NAMES = {
	Changed = true,
	CharacterAdded = true,
	CharacterRemoving = true,
	OnServerEvent = true,
	PlayerAdded = true,
	PlayerRemoving = true,
	PromptTriggered = true,
	DescendantAdded = true,
	Activated = true,
	OnClientEvent = true,
	Completed = true,
}
local IS_A = {
	Part = { BasePart = true, PVInstance = true },
	Model = { PVInstance = true },
	IntValue = { ValueBase = true },
}

local InstanceMT = {}
InstanceMT.__index = function(self, k)
	local m = Methods[k]
	if m then
		return m
	end
	if k == "Parent" then
		return rawget(self, "_parent")
	elseif k == "ClassName" then
		return rawget(self, "_class")
	end
	local props = rawget(self, "_props")
	local v = props[k]
	if v ~= nil then
		return v
	end
	if k == "Position" and props.CFrame then
		return props.CFrame.Position
	end
	if SIGNAL_NAMES[k] then
		local s = Signal.new()
		props[k] = s
		return s
	end
	for _, child in rawget(self, "_children") do
		if child.Name == k then
			return child
		end
	end
	return nil
end
InstanceMT.__newindex = function(self, k, v)
	if rawget(self, "_destroyed") and k == "Parent" and v ~= nil then
		error("The Parent property of " .. tostring(self.Name) .. " is locked (it was destroyed)", 2)
	end
	if k == "Parent" then
		local old = rawget(self, "_parent")
		if old then
			local list = rawget(old, "_children")
			local i = table.find(list, self)
			if i then
				table.remove(list, i)
			end
		end
		rawset(self, "_parent", v)
		if v then
			table.insert(rawget(v, "_children"), self)
			if mock._onParented then
				mock._onParented(self)
			end
		end
		return
	end
	if k == "Position" then
		rawget(self, "_props").CFrame = CFrame.new(v)
		return
	end
	local props = rawget(self, "_props")
	local old = props[k]
	props[k] = v
	if k == "Value" and old ~= v and props.Changed then
		props.Changed:Fire(v)
	end
end
InstanceMT.__tostring = function(self)
	return tostring(self.Name)
end

local DEFAULTS = {
	IntValue = { Value = 0 },
	Humanoid = { Health = 100, WalkSpeed = 16 },
	Part = { Transparency = 0, CanCollide = true },
}

local function newInstance(class, name)
	local obj = setmetatable({ _class = class, _props = {}, _children = {}, _attrs = {} }, InstanceMT)
	for k, v in DEFAULTS[class] or {} do
		obj._props[k] = v
	end
	obj._props.Name = name or class
	return obj
end

function Methods.FindFirstChild(self, name)
	for _, c in rawget(self, "_children") do
		if c.Name == name then
			return c
		end
	end
	return nil
end
function Methods.FindFirstChildOfClass(self, class)
	for _, c in rawget(self, "_children") do
		if c.ClassName == class then
			return c
		end
	end
	return nil
end
function Methods.WaitForChild(self, name, timeout)
	local waited = 0
	while true do
		local c = Methods.FindFirstChild(self, name)
		if c then
			return c
		end
		if timeout and waited >= timeout then
			return nil
		end
		if waited >= 5 and not timeout then
			table.insert(mock.warnings, "Infinite yield possible on WaitForChild(" .. name .. ")")
		end
		waited += task.wait(0.03)
	end
end
function Methods.GetChildren(self)
	return table.clone(rawget(self, "_children"))
end
function Methods.GetDescendants(self)
	local out = {}
	local function walk(o)
		for _, c in rawget(o, "_children") do
			table.insert(out, c)
			walk(c)
		end
	end
	walk(self)
	return out
end
function Methods.ClearAllChildren(self)
	for _, c in Methods.GetChildren(self) do
		c:Destroy()
	end
end
function Methods.Destroy(self)
	for _, c in Methods.GetChildren(self) do
		c:Destroy()
	end
	self.Parent = nil
	rawset(self, "_destroyed", true)
end
function Methods.IsA(self, class)
	local c = rawget(self, "_class")
	return c == class or class == "Instance" or (IS_A[c] ~= nil and IS_A[c][class] == true)
end
function Methods.IsDescendantOf(self, ancestor)
	local p = self.Parent
	while p do
		if p == ancestor then
			return true
		end
		p = p.Parent
	end
	return false
end
function Methods.SetAttribute(self, k, v)
	assert(v == nil or type(v) == "number" or type(v) == "string" or type(v) == "boolean", "unsupported attribute type")
	rawget(self, "_attrs")[k] = v
end
function Methods.GetAttribute(self, k)
	return rawget(self, "_attrs")[k]
end
function Methods.PivotTo(self, cf)
	local root = Methods.FindFirstChild(self, "HumanoidRootPart") or self.PrimaryPart
	if root then
		root.CFrame = cf
	end
end

-- Instance.new(class) is what scripts see.
local InstanceAPI = {
	new = function(class)
		return newInstance(class)
	end,
}

---------------------------------------------------------------- Services and the DataModel
local game = newInstance("DataModel", "Game")
local services = {}
local closeCallbacks = {}

local function service(class)
	local s = newInstance(class, class)
	s.Parent = game
	services[class] = s
	return s
end

local Players = service("Players")
local ReplicatedStorage = service("ReplicatedStorage")
local ServerScriptService = service("ServerScriptService")
local workspace = service("Workspace")
service("HttpService")
service("DataStoreService")
service("ProximityPromptService")
service("RunService")
service("TweenService")

function Methods.GetService(_self, name)
	return services[name] or error("Unknown service " .. tostring(name))
end
function Methods.BindToClose(_self, fn)
	table.insert(closeCallbacks, fn)
end

local guid = 0
function Methods.GenerateGUID(_self, _braces)
	guid += 1
	return string.format("GUID-%06d", guid)
end

function Methods.IsStudio(_self)
	return false
end

function Methods.GetPlayers(_self)
	local out = {}
	for _, c in rawget(Players, "_children") do
		if c.ClassName == "Player" then
			table.insert(out, c)
		end
	end
	return out
end
function Methods.GetPlayerByUserId(_self, id)
	for _, p in Methods.GetPlayers(Players) do
		if p.UserId == id then
			return p
		end
	end
	return nil
end
function Methods.Kick(self, _reason)
	rawset(self, "_kicked", true)
	mock.leave(self)
end

-- RemoteEvents: messages to clients are kept in each player's inbox.
function Methods.FireClient(self, player, ...)
	assert(player and player.ClassName == "Player", "FireClient needs a Player")
	table.insert(rawget(player, "_inbox"), { remote = self.Name, args = table.pack(...) })
	if player == mock.clientPlayer then
		self.OnClientEvent:Fire(...)
	end
end
function Methods.FireServer(self, ...)
	assert(mock.clientPlayer, "FireServer with no client running")
	self.OnServerEvent:Fire(mock.clientPlayer, ...)
end
function Methods.Create(_self, _instance, info, _goals)
	local tween = { Completed = Signal.new() }
	function tween.Play()
		task.delay(info.Time, function()
			tween.Completed:Fire()
		end)
	end
	return tween
end
function Methods.FireAllClients(self, ...)
	for _, p in Methods.GetPlayers(Players) do
		Methods.FireClient(self, p, ...)
	end
end

-- DataStores, stored in memory. Values must be plain data, like the real thing.
local function deepCopyPlain(v, path)
	local t = type(v)
	if t == "table" then
		if getmetatable(v) ~= nil then
			error("DataStore can't store a Roblox object at " .. path)
		end
		local out = {}
		for k, x in v do
			if type(k) ~= "string" and type(k) ~= "number" then
				error("DataStore can't store key type " .. type(k) .. " at " .. path)
			end
			out[k] = deepCopyPlain(x, path .. "." .. tostring(k))
		end
		return out
	elseif t == "number" then
		if v ~= v or v == math.huge or v == -math.huge then
			error("DataStore can't store NaN/inf at " .. path)
		end
		return v
	elseif t == "string" or t == "boolean" or t == "nil" then
		return v
	end
	error("DataStore can't store " .. t .. " at " .. path)
end

function Methods.GetDataStore(_self, name)
	mock.dsData[name] = mock.dsData[name] or {}
	local data = mock.dsData[name]
	return {
		GetAsync = function(_s, key)
			if mock.ds.getDelay > 0 then
				task.wait(mock.ds.getDelay)
			end
			if mock.ds.failGet then
				error(mock.ds.errText)
			end
			-- Reads aren't validated: tests plant deliberately corrupt saves here.
			local function copy(v)
				if type(v) ~= "table" then
					return v
				end
				local out = {}
				for k, x in v do
					out[k] = copy(x)
				end
				return out
			end
			return copy(data[key])
		end,
		SetAsync = function(_s, key, value, _userIds)
			if mock.ds.failSet then
				error(mock.ds.errText)
			end
			mock.ds.sets += 1
			data[key] = deepCopyPlain(value, key)
		end,
	}
end

---------------------------------------------------------------- Loading the game's scripts
local function moduleFor(path, class, name, parent)
	local inst = newInstance(class, name)
	rawset(inst, "_source", Sources[path] or error("missing source " .. path))
	rawset(inst, "_path", path)
	inst.Parent = parent
	return inst
end

local shared = newInstance("Folder", "Shared")
shared.Parent = ReplicatedStorage
moduleFor("src/shared/Config.luau", "ModuleScript", "Config", shared)
moduleFor("src/shared/Creatures.luau", "ModuleScript", "Creatures", shared)
moduleFor("src/shared/GameLogic.luau", "ModuleScript", "GameLogic", shared)

local server = newInstance("Folder", "Server")
server.Parent = ServerScriptService
local mainScript = moduleFor("src/server/Main.server.luau", "Script", "Main", server)
moduleFor("src/server/State.luau", "ModuleScript", "State", server)
moduleFor("src/server/PlotService.luau", "ModuleScript", "PlotService", server)
moduleFor("src/server/DataService.luau", "ModuleScript", "DataService", server)
moduleFor("src/server/StealService.luau", "ModuleScript", "StealService", server)

local realGlobals = getfenv(1)
local loaded = {}

local function envFor(scriptInstance)
	local env = {
		script = scriptInstance,
		game = game,
		workspace = workspace,
		Instance = InstanceAPI,
		Vector3 = Vector3,
		CFrame = CFrame,
		Color3 = Color3,
		UDim2 = UDim2,
		UDim = UDim,
		TweenInfo = TweenInfo,
		Random = RandomLib,
		Enum = Enum,
		task = task,
		os = {
			clock = function()
				return mock.clock
			end,
			time = function()
				return mock.unixBase + math.floor(mock.clock) + mock.unixOffset
			end,
		},
		warn = function(...)
			local parts = table.pack(...)
			for i = 1, parts.n do
				parts[i] = tostring(parts[i])
			end
			table.insert(mock.warnings, table.concat(parts, " "))
		end,
		print = function() end,
	}
	env.require = function(target)
		if loaded[target] then
			return loaded[target]
		end
		local src = rawget(target, "_source")
		assert(src, "require target has no source: " .. tostring(target))
		local fn, err = loadstring(src, "=" .. rawget(target, "_path"))
		assert(fn, err)
		setfenv(fn, setmetatable(envFor(target), { __index = realGlobals }))
		local result = fn()
		loaded[target] = result
		return result
	end
	return env
end

function mock.start()
	local fn, err = loadstring(rawget(mainScript, "_source"), "=" .. rawget(mainScript, "_path"))
	assert(fn, err)
	setfenv(fn, setmetatable(envFor(mainScript), { __index = realGlobals }))
	task.spawn(fn)
	mock.advance(0.1)
end

---------------------------------------------------------------- Test helpers: players and characters
local nextUserId = 1000

-- Join as a new account, or pass userId to rejoin as an existing one.
function mock.join(name, userId)
	if not userId then
		nextUserId += 1
		userId = nextUserId
	end
	local p = newInstance("Player", name)
	p.UserId = userId
	p.DisplayName = name
	rawset(p, "_inbox", {})
	newInstance("PlayerGui", "PlayerGui").Parent = p
	p.Parent = Players
	Players.PlayerAdded:Fire(p)
	return p
end

function mock.spawn(player)
	local char = newInstance("Model", player.Name)
	local humanoid = newInstance("Humanoid")
	humanoid.Parent = char
	local root = newInstance("Part", "HumanoidRootPart")
	root.CFrame = CFrame.new(0, 5, 0)
	root.Parent = char
	char.PrimaryPart = root
	player.Character = char
	char.Parent = workspace
	player.CharacterAdded:Fire(char)
	return char
end

function mock.removeCharacter(player)
	local char = player.Character
	if char then
		player.CharacterRemoving:Fire(char)
		player.Character = nil
		char:Destroy()
	end
end

function mock.leave(player)
	if rawget(player, "_left") then
		return
	end
	rawset(player, "_left", true)
	mock.removeCharacter(player)
	Players.PlayerRemoving:Fire(player)
	player.Parent = nil
end

function mock.rootOf(player)
	return player.Character and player.Character:FindFirstChild("HumanoidRootPart")
end

function mock.moveTo(player, position)
	mock.rootOf(player).CFrame = CFrame.new(position)
end

function mock.kill(player)
	player.Character:FindFirstChildOfClass("Humanoid").Health = 0
end

function mock.walkSpeed(player)
	return player.Character:FindFirstChildOfClass("Humanoid").WalkSpeed
end

-- A button press from this player's UI.
function mock.fire(player, remoteName, ...)
	local remote = ReplicatedStorage:FindFirstChild("Remotes"):FindFirstChild(remoteName)
	remote.OnServerEvent:Fire(player, ...)
end

-- Player finishes holding a Steal prompt.
function mock.triggerPrompt(prompt, player)
	services.ProximityPromptService.PromptTriggered:Fire(prompt, player)
end

function mock.plotOf(player)
	for _, plot in workspace:FindFirstChild("Plots"):GetChildren() do
		if plot:GetAttribute("OwnerUserId") == player.UserId then
			return plot
		end
	end
	return nil
end

-- Steal prompts on a player's base, in slot order.
function mock.promptsOf(player)
	local out = {}
	local plot = mock.plotOf(player)
	if plot then
		for _, body in plot:FindFirstChild("Creatures"):GetChildren() do
			local prompt = body:FindFirstChild("StealPrompt")
			if prompt then
				table.insert(out, prompt)
			end
		end
	end
	return out
end

function mock.plotCenter(player)
	return mock.plotOf(player).PrimaryPart.Position
end

-- Every Notify message this player has received (and clears them).
function mock.messages(player)
	local out = {}
	for _, m in rawget(player, "_inbox") do
		if m.remote == "Notify" then
			table.insert(out, m.args[1])
		end
	end
	table.clear(rawget(player, "_inbox"))
	return out
end

function mock.lastInventory(player)
	local inbox = rawget(player, "_inbox")
	for i = #inbox, 1, -1 do
		if inbox[i].remote == "Inventory" then
			return inbox[i].args[1]
		end
	end
	return nil
end

function mock.leaderstat(player, name)
	return player:FindFirstChild("leaderstats"):FindFirstChild(name).Value
end

function mock.saved(player)
	return mock.dsData["FuseAndSteal_v1"] and mock.dsData["FuseAndSteal_v1"]["u_" .. player.UserId]
end

function mock.shutdown()
	for _, fn in closeCallbacks do
		task.spawn(fn)
	end
	mock.advance(30)
	for _, p in Methods.GetPlayers(Players) do
		mock.leave(p)
	end
end

function mock._onParented(inst)
	local signal = rawget(workspace, "_props").DescendantAdded
	if signal and Methods.IsDescendantOf(inst, workspace) then
		signal:Fire(inst)
		for _, d in Methods.GetDescendants(inst) do
			signal:Fire(d)
		end
	end
end

-- Run the real UI LocalScript as `player`. One client at a time.
function mock.startClient(player)
	mock.clientPlayer = player
	Players.LocalPlayer = player
	local client = newInstance("Folder", "Client")
	client.Parent = player:FindFirstChild("PlayerGui")
	local ui = moduleFor("src/client/UI.client.luau", "LocalScript", "UI", client)
	local fn, err = loadstring(rawget(ui, "_source"), "=" .. rawget(ui, "_path"))
	assert(fn, err)
	setfenv(fn, setmetatable(envFor(ui), { __index = realGlobals }))
	task.spawn(fn)
	mock.advance(0.1)
	return player:FindFirstChild("PlayerGui"):FindFirstChild("FuseAndSteal")
end

-- Find a GUI object under `root` whose Text contains `needle`.
function mock.findText(root, needle, class)
	for _, d in Methods.GetDescendants(root) do
		local text = rawget(d, "_props").Text
		if type(text) == "string" and string.find(text, needle, 1, true) and (class == nil or d.ClassName == class) then
			return d
		end
	end
	return nil
end

function mock.findAll(root, class)
	local out = {}
	for _, d in Methods.GetDescendants(root) do
		if d.ClassName == class then
			table.insert(out, d)
		end
	end
	return out
end

mock.Players = Players
mock.workspace = workspace
mock.ReplicatedStorage = ReplicatedStorage
mock.Vector3 = Vector3

return mock
