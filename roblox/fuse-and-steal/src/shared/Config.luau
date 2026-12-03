-- Config: every tunable number in one place. Change these to rebalance the game.
local Config = {
	-- Economy
	START_COINS = 50,
	EGG_COST = 25,
	FUSE_COST = 10,
	SELL_MULTIPLIER = 10, -- sell price = income per second * this
	INCOME_TICK = 1, -- seconds between income payouts

	-- Offline earnings: paid on join for time away
	OFFLINE_RATE = 0.5, -- fraction of normal income
	OFFLINE_CAP_SECONDS = 2 * 60 * 60,

	-- Plots
	PLOT_COUNT = 8,
	PLOT_SIZE = 40,
	PLOT_RING_RADIUS = 110, -- distance of plots from the map centre
	SLOTS_PER_PLOT = 10,

	-- Base lock
	LOCK_DURATION = 20,
	LOCK_COOLDOWN = 60,

	-- Stealing
	STEAL_HOLD_SECONDS = 1.5,
	STEAL_PROMPT_DISTANCE = 8,
	CARRY_TIMEOUT = 45, -- seconds a thief has to get home
	CATCH_DISTANCE = 6, -- owner this close to the thief takes the creature back
	CARRY_WALKSPEED = 12, -- thieves are slowed so owners can chase them
	NORMAL_WALKSPEED = 16,

	-- Saving
	DATASTORE_NAME = "FuseAndSteal_v1",
	AUTOSAVE_SECONDS = 60,

	-- Remote spam guard
	ACTION_COOLDOWN = 0.25,
}

return Config
