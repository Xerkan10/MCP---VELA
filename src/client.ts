import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { Tool } from "@modelcontextprotocol/sdk/types.js";
import readline from "readline/promises";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

class VelaMCPClient {
  private mcp: Client;
  private transport: StdioClientTransport | null = null;
  private tools: Tool[] = [];

  constructor() {
    this.mcp = new Client({ name: "vela-mcp-client", version: "1.0.0" });
  }

  // Connect to the Vela MCP server
  async connectToServer() {
    try {
      console.log("🔌 Connecting to Vela MCP Server...");
      
      // Use the built server script
      this.transport = new StdioClientTransport({
        command: "node",
        args: ["dist/index.js"],
      });
      
      await this.mcp.connect(this.transport);

      // Get the list of available tools
      const toolsResult = await this.mcp.listTools();
      this.tools = toolsResult.tools;
      
      console.log("✅ Connected to Vela MCP Server!");
      console.log("🛠️  Available tools:", this.tools.map(({ name }) => name));
      console.log("");
      
    } catch (e) {
      console.error("❌ Failed to connect to Vela MCP server:", e);
      throw e;
    }
  }

  // List all available tools with descriptions
  async listTools() {
    console.log("📋 Available Tools:");
    console.log("==================");
    
    this.tools.forEach((tool, index) => {
      console.log(`${index + 1}. ${tool.name}`);
      console.log(`   Description: ${tool.description || 'No description'}`);
      if (tool.inputSchema?.properties) {
        const props = Object.entries(tool.inputSchema.properties);
        if (props.length > 0) {
          console.log(`   Parameters:`);
          props.forEach(([key, prop]: [string, any]) => {
            console.log(`     - ${key}: ${prop.description || 'No description'}`);
          });
        }
      }
      console.log("");
    });
  }

  // Test a specific tool
  async testTool(toolName: string, args: any = {}) {
    try {
      console.log(`🧪 Testing tool: ${toolName}`);
      console.log(`📥 Arguments:`, JSON.stringify(args, null, 2));
      
      const result = await this.mcp.callTool({
        name: toolName,
        arguments: args,
      });
      
      console.log(`✅ Tool executed successfully!`);
      console.log(`📤 Result:`);
      
      if (result.content && Array.isArray(result.content) && result.content.length > 0) {
        result.content.forEach((content: any) => {
          if (content.type === "text") {
            console.log(content.text);
          } else {
            console.log(JSON.stringify(content, null, 2));
          }
        });
      } else {
        console.log("No content returned");
      }
      
    } catch (error) {
      console.error(`❌ Error testing tool ${toolName}:`, error);
    }
    console.log("");
  }

  // Interactive testing interface
  async interactiveTest() {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    try {
      console.log("🎯 Interactive Tool Testing Mode");
      console.log("=================================");
      console.log("Commands:");
      console.log("  list                    - Show all available tools");
      console.log("  test <tool> [args]     - Test a specific tool");
      console.log("  examples                - Show example tool calls");
      console.log("  quit                    - Exit the client");
      console.log("");

      while (true) {
        const input = await rl.question("🔄 Command: ");
        const parts = input.trim().split(" ");
        const command = parts[0].toLowerCase();

        switch (command) {
          case "list":
            await this.listTools();
            break;
            
          case "test":
            if (parts.length < 2) {
              console.log("❌ Usage: test <tool_name> [args]");
              console.log("   Example: test get_weather city=London");
              break;
            }
            
            const toolName = parts[1];
            const args: any = {};
            
            // Parse arguments (format: key=value)
            for (let i = 2; i < parts.length; i++) {
              const arg = parts[i];
              if (arg.includes("=")) {
                const [key, value] = arg.split("=");
                args[key] = value;
              }
            }
            
            await this.testTool(toolName, args);
            break;
            
          case "examples":
            console.log("📚 Example Tool Calls:");
            console.log("=====================");
            console.log("test get_weather city=London");
            console.log("test get_weather city=New York countryCode=US");
            console.log("test get_weather lat=40.7128 lon=-74.0060");
            console.log("test get_fuel_prices name=Miami Beach Marina");
            console.log("test get_fuel_prices name=Miami Beach Marina fuelType=diesel");
            console.log("test get_wifi_password name=Miami Beach Marina");
            console.log("test get_wifi_password name=Miami Beach Marina networkName=Guest");
            console.log("");
            break;
            
          case "quit":
          case "exit":
            console.log("👋 Goodbye!");
            return;
            
          default:
            console.log("❌ Unknown command. Type 'help' for available commands.");
            break;
        }
      }
    } finally {
      rl.close();
    }
  }

  // Run predefined tests
  async runPredefinedTests() {
    console.log("🚀 Running Predefined Tests");
    console.log("============================");
    
    // Test 1: Weather tool
    console.log("\n🌤️  Test 1: Weather Tool");
    await this.testTool("get_weather", { city: "London" });
    
    // Test 2: Fuel prices tool
    console.log("\n⛽ Test 2: Fuel Prices Tool");
    await this.testTool("get_fuel_prices", { name: "Miami Beach Marina" });
    
    // Test 3: WiFi password tool
    console.log("\n📶 Test 3: WiFi Password Tool");
    await this.testTool("get_wifi_password", { name: "Miami Beach Marina" });
    
    console.log("✅ All predefined tests completed!");
  }

  // Cleanup
  async cleanup() {
    if (this.transport) {
      await this.mcp.close();
      console.log("🔌 Disconnected from Vela MCP Server");
    }
  }
}

// Main execution
async function main() {
  const client = new VelaMCPClient();
  
  try {
    // Connect to the server
    await client.connectToServer();
    
    // Check command line arguments
    if (process.argv.includes("--test")) {
      // Run predefined tests
      await client.runPredefinedTests();
    } else if (process.argv.includes("--interactive")) {
      // Start interactive mode
      await client.interactiveTest();
    } else {
      // Default: show tools and run predefined tests
      await client.listTools();
      console.log("\n" + "=".repeat(50));
      await client.runPredefinedTests();
    }
    
  } catch (error) {
    console.error("❌ Client error:", error);
    process.exit(1);
  } finally {
    await client.cleanup();
    process.exit(0);
  }
}

// Run the client
main();
