const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// 👇 Add .bin and .task as valid assets
config.resolver.assetExts.push("bin", "task");

module.exports = config;
