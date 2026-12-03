-- DataService: loads and saves each player's coins and creatures with a DataStore.
-- In Studio this only works after Game Settings > Security > "Enable Studio Access to API Services".
-- If loading fails we play with fresh data but never save, so real progress is not overwritten.

local DataStoreService = game:GetService("DataStoreService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))

local DataService = {}

local store = nil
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

local function withRetries(fn)
	local lastErr
	for attempt = 1, 3 do
		local ok, result = pcall(fn)
		if ok then
			return true, result
		end
		lastErr = result
		task.wait(attempt)
	end
	return false, lastErr
end

-- Returns (data, ok). `data` is nil for a brand-new player. `ok` is false if loading failed.
function DataService.load(player: Player)
	if not store then
		return nil, false
	end
	local ok, result = withRetries(function()
		return store:GetAsync(keyFor(player))
	end)
	if not ok then
		warn("[DataService] Load failed for " .. player.Name .. ": " .. tostring(result))
		return nil, false
	end
	return result, true
end

function DataService.save(player: Player, profile): boolean
	if not store or not profile.canSave then
		return false
	end
	-- Only plain data goes into the store.
	local data = {
		coins = math.floor(profile.coins),
		creatures = profile.creatures,
		lastSeen = os.time(),
	}
	local ok, err = withRetries(function()
		store:SetAsync(keyFor(player), data, { player.UserId })
	end)
	if not ok then
		warn("[DataService] Save failed for " .. player.Name .. ": " .. tostring(err))
	end
	return ok
end

return DataService
