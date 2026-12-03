-- DataService: loads and saves each player's data with a DataStore.
-- In Studio this only works after Game Settings > Security > "Enable Studio Access to API Services".
-- If loading fails we play with fresh data but never save, so real progress is not overwritten.

local DataStoreService = game:GetService("DataStoreService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))

local DataService = {}

local store: DataStore? = nil
do
	local ok, result = pcall(function()
		return DataStoreService:GetDataStore(Config.DATASTORE_NAME)
	end)
	if ok then
		store = result
	else
		warn("[DataService] DataStore unavailable: " .. tostring(result))
	end
end

local function keyFor(player: Player): string
	return "u_" .. player.UserId
end

-- Errors that will never succeed on retry (e.g. Studio API access off).
local function isPermanent(err): boolean
	local text = tostring(err)
	return string.find(text, "StudioAccessToApisNotAllowed", 1, true) ~= nil
		or string.find(text, "403", 1, true) ~= nil
end

local function withRetries(fn)
	local lastErr
	for attempt = 1, 3 do
		local ok, result = pcall(fn)
		if ok then
			return true, result
		end
		lastErr = result
		if isPermanent(result) then
			break
		end
		task.wait(attempt)
	end
	return false, lastErr
end

-- Returns (data, ok). `data` is nil for a brand-new player. `ok` is false if loading failed.
function DataService.load(player: Player)
	local ds = store
	if not ds then
		return nil, false
	end
	local ok, result = withRetries(function()
		return ds:GetAsync(keyFor(player))
	end)
	if not ok then
		warn("[DataService] Load failed for " .. player.Name .. ": " .. tostring(result))
		return nil, false
	end
	return result, true
end

-- `data` comes from GameLogic.saveData. `canSave` is false if this player's load failed.
function DataService.save(player: Player, data, canSave: boolean): boolean
	local ds = store
	if not ds or not canSave then
		return false
	end
	local ok, err = withRetries(function()
		ds:SetAsync(keyFor(player), data, { player.UserId })
	end)
	if not ok then
		warn("[DataService] Save failed for " .. player.Name .. ": " .. tostring(err))
	end
	return ok
end

return DataService
