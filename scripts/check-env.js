import dotenv from "dotenv";

// Load environment variables
dotenv.config();

console.log("🔍 Checking Environment Variables...\n");

const requiredVars = [
  "WEATHER_API_KEY",
  "WEATHER_BASE_URL", 
  "MONGODB_URI"
];

const optionalVars = [
  "MONGODB_DB_NAME",
  "OPENAI_API_KEY",
  "MONGODB_COLLECTION"
];

console.log("📋 Required Variables:");
requiredVars.forEach(varName => {
  const value = process.env[varName];
  if (value) {
    console.log(`  ✅ ${varName}: ${value.substring(0, 20)}${value.length > 20 ? '...' : ''}`);
  } else {
    console.log(`  ❌ ${varName}: NOT SET`);
  }
});

console.log("\n📋 Optional Variables:");
optionalVars.forEach(varName => {
  const value = process.env[varName];
  if (value) {
    console.log(`  ✅ ${varName}: ${value.substring(0, 20)}${value.length > 20 ? '...' : ''}`);
  } else {
    console.log(`  ⚠️  ${varName}: NOT SET (optional)`);
  }
});

console.log("\n🔧 Current Configuration:");
console.log(`  Weather API Base URL: ${process.env.WEATHER_BASE_URL || 'NOT SET'}`);
console.log(`  MongoDB URI: ${process.env.MONGODB_URI || 'NOT SET'}`);
console.log(`  Database Name: ${process.env.MONGODB_DB_NAME || 'vela (default)'}`);

console.log("\n💡 To set environment variables:");
console.log("  1. Copy env.example to .env");
console.log("  2. Edit .env with your actual values");
console.log("  3. Restart your terminal or run: source .env");
