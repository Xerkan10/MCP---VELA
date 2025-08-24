import { MongoClient } from "mongodb";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017";
const dbName = process.env.MONGODB_DB_NAME || "vela";

async function setupDatabase() {
  let client;
  
  try {
    console.log("Connecting to MongoDB...");
    client = new MongoClient(mongoUri);
    await client.connect();
    
    const db = client.db(dbName);
    console.log(`Connected to database: ${dbName}`);
    
    // Check marinas collection
    const marinasCollectionName = process.env.MONGODB_COLLECTION || "marinas";
    const marinasCollection = db.collection(marinasCollectionName);
    
    // Check if marinas collection exists and has data
    const marinasCount = await marinasCollection.countDocuments();
    console.log(`Found ${marinasCount} documents in ${marinasCollectionName} collection`);
    
    if (marinasCount === 0) {
      console.log("Creating sample marina data...");
      
      const sampleMarina = {
        marina_id: "sample_marina_001",
        name: "Sample Marina",
        address: {
          street: "123 Harbor Way",
          city: "Marina City",
          state: "FL",
          country: "USA",
          postal_code: "12345"
        },
        coordinates: {
          latitude: 25.7617,
          longitude: -80.1918
        },
        contact: {
          phone: "+1-555-0123",
          email: "info@samplemarina.com",
          website: "https://samplemarina.com"
        },
        operating_hours: {
          monday: "06:00-22:00",
          tuesday: "06:00-22:00",
          wednesday: "06:00-22:00",
          thursday: "06:00-22:00",
          friday: "06:00-22:00",
          saturday: "06:00-22:00",
          sunday: "08:00-20:00"
        },
        amenities: {
          fuel: true,
          wifi: true,
          restrooms: true,
          showers: true,
          laundry: true,
          restaurant: true
        },
        fuel_prices: {
          gasoline: { price: 4.25, last_updated: new Date() },
          diesel: { price: 4.85, last_updated: new Date() },
          premium: { price: 4.65, last_updated: new Date() }
        },
        wifi_networks: [
          {
            ssid: "Marina_Guest",
            password: "marina123",
            security: "WPA2",
            notes: "Guest WiFi for marina visitors"
          },
          {
            ssid: "Marina_Premium",
            password: "premium456",
            security: "WPA2",
            notes: "Premium WiFi for slip holders"
          }
        ],
        slips: [
          { slip_number: "A1", size: "30ft", available: true, daily_rate: 85 },
          { slip_number: "A2", size: "40ft", available: false, daily_rate: 120 },
          { slip_number: "B1", size: "50ft", available: true, daily_rate: 150 }
        ],
        dock_services: [
          { service: "Pump Out", price: 25, available: true },
          { service: "Fresh Water", price: 10, available: true },
          { service: "Electrical", price: 15, available: true }
        ],
        emergency_contacts: {
          harbor_master: "+1-555-0199",
          coast_guard: "+1-555-0911",
          local_police: "+1-555-0911"
        },
        tide_information: {
          high_tide: "14:30",
          low_tide: "08:15",
          tide_range: "3.2ft"
        },
        notes: "Full-service marina with modern amenities",
        created_at: new Date(),
        updated_at: new Date()
      };
      
      await marinasCollection.insertOne(sampleMarina);
      console.log("✓ Created sample marina data");
    } else {
      console.log("✓ Marinas collection already has data");
      
      // Show some statistics about the existing data
      const withFuelPrices = await marinasCollection.countDocuments({ fuel_prices: { $exists: true, $ne: null } });
      const withWifiNetworks = await marinasCollection.countDocuments({ wifi_networks: { $exists: true, $not: { $size: 0 } } });
      
      console.log(`  - ${withFuelPrices} marinas have fuel price data`);
      console.log(`  - ${withWifiNetworks} marinas have WiFi network data`);
    }
    
    console.log("\nDatabase setup completed successfully!");
    console.log("You can now run the MCP server with: pnpm start");
    
  } catch (error) {
    console.error("Error setting up database:", error);
    process.exit(1);
  } finally {
    if (client) {
      await client.close();
      console.log("Database connection closed");
    }
  }
}

setupDatabase();
