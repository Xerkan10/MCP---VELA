import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import axios from "axios";
import { MongoClient } from "mongodb";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

class VelaMCPServer {
  private server: McpServer;
  private mongoClient: MongoClient | null = null;
  private db: any = null;

  constructor() {
    this.server = new McpServer({
      name: "vela-mcp-server",
      version: "1.0.0",
    });
  }

  private async initializeMongoDB() {
    try {
      const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017";
      this.mongoClient = new MongoClient(mongoUri);
      await this.mongoClient.connect();
      
      const dbName = process.env.MONGODB_DB_NAME || "vela";
      this.db = this.mongoClient.db(dbName);
      console.error("Connected to MongoDB");
    } catch (error) {
      console.error("Failed to connect to MongoDB:", error);
    }
  }

  private async setupTools() {
    // Wait for MongoDB connection to be ready
    await this.initializeMongoDB();
    
    // Weather tool
    this.server.tool(
      "get_weather",
      "Get current weather information for a specific city or coordinates",
      {
        city: z.string().optional().describe("The city name to get weather for"),
        countryCode: z.string().optional().describe("The country code (e.g., 'US', 'GB')"),
        lat: z.number().optional().describe("Latitude coordinate (use with lon)"),
        lon: z.number().optional().describe("Longitude coordinate (use with lat)"),
      },
      async ({ city, countryCode, lat, lon }) => {
        try {
          const apiKey = process.env.WEATHER_API_KEY;
          const baseUrl = process.env.WEATHER_BASE_URL || "https://api.openweathermap.org/data/2.5/weather";
          
          if (!apiKey) {
            return {
              content: [
                {
                  type: "text",
                  text: "Error: Weather API key not configured. Please set WEATHER_API_KEY environment variable.",
                },
              ],
            };
          }

          let url: string;
          
          if (lat !== undefined && lon !== undefined) {
            // Use coordinates
            url = `${baseUrl}?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
          } else if (city) {
            // Use city name
            const location = countryCode ? `${city},${countryCode}` : city;
            url = `${baseUrl}?q=${encodeURIComponent(location)}&appid=${apiKey}&units=metric`;
          } else {
            return {
              content: [
                {
                  type: "text",
                  text: "Error: Please provide either city name or coordinates (lat/lon).",
                },
              ],
            };
          }

          const response = await axios.get(url);
          const data = response.data;

          const weatherInfo = {
            city: data.name,
            country: data.sys.country,
            temperature: `${Math.round(data.main.temp)}°C`,
            feels_like: `${Math.round(data.main.feels_like)}°C`,
            humidity: `${data.main.humidity}%`,
            description: data.weather[0].description,
            wind_speed: `${data.wind.speed} m/s`,
            pressure: `${data.main.pressure} hPa`,
          };

          return {
            content: [
              {
                type: "text",
                text: `Weather in ${weatherInfo.city}, ${weatherInfo.country}:
• Temperature: ${weatherInfo.temperature} (feels like ${weatherInfo.feels_like})
• Description: ${weatherInfo.description}
• Humidity: ${weatherInfo.humidity}
• Wind Speed: ${weatherInfo.wind_speed}
• Pressure: ${weatherInfo.pressure}`,
              },
            ],
          };
        } catch (error: any) {
          return {
            content: [
              {
                type: "text",
                text: `Error fetching weather data: ${error.response?.data?.message || error.message}`,
              },
            ],
          };
        }
      },
    );

    // Fuel prices tool
    this.server.tool(
      "get_fuel_prices",
      "Get current fuel prices from marinas in the database",
      {
        name: z.string().optional().describe("The marina name to get fuel prices for"),
        fuelType: z.string().optional().describe("The type of fuel (e.g., 'gasoline', 'diesel')"),
      },
      async ({ name, fuelType }) => {
        try {
          if (!this.db) {
            return {
              content: [
                {
                  type: "text",
                  text: "Error: Not connected to MongoDB. Please check your database connection.",
                },
              ],
            };
          }

          const collectionName = process.env.MONGODB_COLLECTION || "marinas";
          const collection = this.db.collection(collectionName);

          let query: any = {};
          
          if (name) {
            query.name = { $regex: name, $options: "i" };
          }

          // Only get marinas that have fuel_prices data
          query.fuel_prices = { $exists: true, $ne: null };

          const marinas = await collection.find(query).limit(10).toArray();

          if (marinas.length === 0) {
            return {
              content: [
                {
                  type: "text",
                  text: "No marinas with fuel price data found for the specified criteria.",
                },
              ],
            };
          }

          let result = "Fuel Prices at Marinas:\n\n";
          marinas.forEach((marina: any, index: number) => {
            result += `${index + 1}. ${marina.name}\n`;
            result += `   Marina ID: ${marina.marina_id}\n`;
            
            if (marina.address) {
              result += `   Location: ${marina.address.city || ''}, ${marina.address.state || ''}\n`;
            }
            
            if (marina.fuel_prices && marina.fuel_prices.fuel_types) {
              if (fuelType) {
                // Filter by specific fuel type if requested
                const fuelData = marina.fuel_prices.fuel_types[fuelType.toLowerCase()];
                if (fuelData) {
                  result += `   ${fuelType}: $${fuelData.price}/${fuelData.unit} (${fuelData.currency})\n`;
                } else {
                  result += `   ${fuelType}: Not available\n`;
                }
              } else {
                // Show all available fuel types
                result += `   Fuel Prices:\n`;
                Object.entries(marina.fuel_prices.fuel_types).forEach(([type, fuelData]: [string, any]) => {
                  result += `     • ${type}: $${fuelData.price}/${fuelData.unit} (${fuelData.currency})\n`;
                });
              }
              
              // Add payment methods and notes
              if (marina.fuel_prices.payment_methods && marina.fuel_prices.payment_methods.length > 0) {
                result += `   Payment Methods: ${marina.fuel_prices.payment_methods.join(', ')}\n`;
              }
              
              if (marina.fuel_prices.notes) {
                result += `   Notes: ${marina.fuel_prices.notes}\n`;
              }
              
              if (marina.fuel_prices.last_updated) {
                result += `   Price Last Updated: ${new Date(marina.fuel_prices.last_updated).toLocaleString()}\n`;
              }
            }
            
            result += `   Updated: ${new Date(marina.updated_at || Date.now()).toLocaleString()}\n\n`;
          });

          return {
            content: [
              {
                type: "text",
                text: result,
              },
            ],
          };
        } catch (error: any) {
          return {
            content: [
              {
                type: "text",
                text: `Error fetching fuel prices: ${error.message}`,
              },
            ],
          };
        }
      },
    );

    // WiFi password tool
    this.server.tool(
      "get_wifi_password",
      "Get WiFi network passwords from marinas in the database",
      {
        name: z.string().optional().describe("The marina name to get WiFi networks for"),
        networkName: z.string().optional().describe("Filter by specific WiFi network name (SSID)"),
      },
      async ({ name, networkName }) => {
        try {
          if (!this.db) {
            return {
              content: [
                {
                  type: "text",
                  text: "Error: Not connected to MongoDB. Please check your database connection.",
                },
              ],
            };
          }

          const collectionName = process.env.MONGODB_COLLECTION || "marinas";
          const collection = this.db.collection(collectionName);

          let query: any = {};
          
          if (name) {
            query.name = { $regex: name, $options: "i" };
          }

          // Only get marinas that have wifi_networks data
          query.wifi_networks = { $exists: true, $ne: null, $not: { $size: 0 } };

          const marinas = await collection.find(query).toArray();

          if (marinas.length === 0) {
            return {
              content: [
                {
                  type: "text",
                  text: "No marinas with WiFi network data found for the specified criteria.",
                },
              ],
            };
          }

          let result = "WiFi Networks at Marinas:\n\n";
          let networkCount = 0;
          
          marinas.forEach((marina: any, marinaIndex: number) => {
            if (marina.wifi_networks && marina.wifi_networks.length > 0) {
              result += `Marina: ${marina.name}\n`;
              result += `Marina ID: ${marina.marina_id}\n`;
              
              if (marina.address) {
                result += `Location: ${marina.address.city || ''}, ${marina.address.state || ''}\n`;
              }
              
              result += `WiFi Networks:\n`;
              
              marina.wifi_networks.forEach((network: any, networkIndex: number) => {
                // Filter by network name if specified
                if (networkName && !network.name.toLowerCase().includes(networkName.toLowerCase())) {
                  return;
                }
                
                networkCount++;
                result += `  ${networkIndex + 1}. Network: ${network.name}\n`;
                result += `     Password: ${network.password || 'N/A'}\n`;
                result += `     Type: ${network.type || 'N/A'}\n`;
                result += `     Signal Strength: ${network.signal_strength || 'N/A'}\n`;
                result += `     Guest Access: ${network.guest_access ? 'Yes' : 'No'}\n`;
                if (network.restrictions) {
                  result += `     Restrictions: ${network.restrictions}\n`;
                }
              });
              
              result += `\n`;
            }
          });

          if (networkCount === 0 && networkName) {
            return {
              content: [
                {
                  type: "text",
                  text: `No WiFi networks matching "${networkName}" found in the marinas.`,
                },
              ],
            };
          }

          return {
            content: [
              {
                type: "text",
                text: result,
              },
            ],
          };
        } catch (error: any) {
          return {
            content: [
              {
                type: "text",
                text: `Error fetching WiFi passwords: ${error.message}`,
              },
            ],
          };
        }
      },
    );
  }

  async run() {
    // Initialize MongoDB and tools before starting the server
    await this.setupTools();
    
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error("MCP Vela Server started");
  }
}

// Export the class for testing
export { VelaMCPServer };

const server = new VelaMCPServer();
server.run().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
