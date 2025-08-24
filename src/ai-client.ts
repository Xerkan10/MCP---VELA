import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { Tool } from "@modelcontextprotocol/sdk/types.js";
import readline from "readline/promises";
import dotenv from "dotenv";
import OpenAI from "openai";

// Load environment variables
dotenv.config();

class VelaAIMCPClient {
  private mcp: Client;
  private openai: OpenAI;
  private transport: StdioClientTransport | null = null;
  private tools: Tool[] = [];

  constructor() {
    this.mcp = new Client({ name: "vela-ai-mcp-client", version: "1.0.0" });
    
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY environment variable is not set");
    }
    
    this.openai = new OpenAI({
      apiKey: apiKey,
    });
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
      console.log("🤖 AI Integration: OpenAI GPT-4");
      console.log("");
      
    } catch (e) {
      console.error("❌ Failed to connect to Vela MCP server:", e);
      throw e;
    }
  }

  // Process natural language queries using OpenAI
  async processQuery(query: string) {
    try {
      console.log(`🧠 Processing query: "${query}"`);
      
      // Prepare tools for OpenAI in the expected format
      const openaiTools = this.tools.map(tool => ({
        type: "function" as const,
        function: {
          name: tool.name,
          description: tool.description || `Tool: ${tool.name}`,
          parameters: tool.inputSchema || {
            type: "object",
            properties: {},
            required: []
          }
        }
      }));

      // Send query to OpenAI with available tools
      const completion = await this.openai.chat.completions.create({
        model: "gpt-4",
        messages: [
          {
            role: "system",
            content: `You are an AI assistant that helps users interact with marina services. You have access to tools for:
- Getting weather information for any city or coordinates
- Retrieving fuel prices from marinas
- Getting WiFi network information and passwords from marinas

When a user asks a question, analyze what information they need and use the appropriate tools. Always provide helpful, natural responses. If multiple tools are needed, use them in sequence and provide a comprehensive answer.`
          },
          {
            role: "user",
            content: query
          }
        ],
        tools: openaiTools,
        tool_choice: "auto",
        max_tokens: 1000,
        temperature: 0.7
      });

      const response = completion.choices[0];
      
      if (response.message.tool_calls && response.message.tool_calls.length > 0) {
        // Execute tool calls
        console.log("🔧 Executing tools...");
        
        let toolResults = "";
        for (const toolCall of response.message.tool_calls) {
          if (toolCall.type === 'function') {
            const toolName = toolCall.function.name;
            const toolArgs = JSON.parse(toolCall.function.arguments);
            
            console.log(`  📥 Calling ${toolName} with args:`, toolArgs);
            
            try {
              const result = await this.mcp.callTool({
                name: toolName,
                arguments: toolArgs,
              });
              
              if (result.content && Array.isArray(result.content) && result.content.length > 0) {
                const content = result.content[0];
                if (content.type === "text") {
                  toolResults += `\n[${toolName} result]: ${content.text}\n`;
                } else {
                  toolResults += `\n[${toolName} result]: ${JSON.stringify(content)}\n`;
                }
              }
              
              console.log(`  ✅ ${toolName} executed successfully`);
              
            } catch (error) {
              console.error(`  ❌ Error executing ${toolName}:`, error);
              toolResults += `\n[${toolName} error]: ${error}\n`;
            }
          }
        }
        
        // Send tool results back to OpenAI for final response
        const finalCompletion = await this.openai.chat.completions.create({
          model: "gpt-4",
          messages: [
            {
              role: "system",
              content: `You are an AI assistant that helps users interact with marina services. Provide helpful, natural responses based on the tool results.`
            },
            {
              role: "user",
              content: `Original query: ${query}\n\nTool results: ${toolResults}\n\nPlease provide a helpful response based on this information.`
            }
          ],
          max_tokens: 1000,
          temperature: 0.7
        });
        
        return finalCompletion.choices[0].message.content || "No response generated";
        
      } else {
        // No tools needed, return direct response
        return response.message.content || "No response generated";
      }
      
    } catch (error) {
      console.error("❌ Error processing query:", error);
      return `Sorry, I encountered an error: ${error}`;
    }
  }

  // Interactive AI chat interface
  async interactiveChat() {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    try {
      console.log("🎯 AI-Powered Marina Services Chat");
      console.log("==================================");
      console.log("Ask me anything about:");
      console.log("• Weather in any city or location");
      console.log("• Fuel prices at marinas");
      console.log("• WiFi networks and passwords");
      console.log("• Or any combination of the above!");
      console.log("");
      console.log("Commands:");
      console.log("  quit/exit    - Exit the chat");
      console.log("  help         - Show this help");
      console.log("");

      while (true) {
        const query = await rl.question("🤖 You: ");
        const trimmedQuery = query.trim();
        
        if (trimmedQuery.toLowerCase() === "quit" || trimmedQuery.toLowerCase() === "exit") {
          console.log("👋 Goodbye! Have a great day!");
          break;
        }
        
        if (trimmedQuery.toLowerCase() === "help") {
          console.log("\n🎯 AI-Powered Marina Services Chat");
          console.log("==================================");
          console.log("Ask me anything about:");
          console.log("• Weather in any city or location");
          console.log("• Fuel prices at marinas");
          console.log("• WiFi networks and passwords");
          console.log("• Or any combination of the above!");
          console.log("");
          console.log("Examples:");
          console.log("• What's the weather like in London?");
          console.log("• Get me fuel prices and WiFi info for Miami Beach Marina");
          console.log("• Tell me about the weather in Paris and fuel prices at any marina");
          console.log("");
          continue;
        }
        
        if (trimmedQuery === "") {
          continue;
        }
        
        console.log("\n🤖 AI: Processing your request...");
        const response = await this.processQuery(trimmedQuery);
        console.log(`\n🤖 AI: ${response}\n`);
      }
      
    } finally {
      rl.close();
    }
  }

  // Run predefined AI tests
  async runPredefinedAITests() {
    console.log("🚀 Running AI-Powered Tests");
    console.log("============================");
    
    const testQueries = [
      "What's the weather like in London?",
      "Get me fuel prices for Miami Beach Marina",
      "What WiFi networks are available at Miami Beach Marina?",
      "Tell me about the weather in New York and fuel prices at any marina"
    ];
    
    for (const query of testQueries) {
      console.log(`\n🧪 Test Query: "${query}"`);
      console.log("=".repeat(50));
      
      const response = await this.processQuery(query);
      console.log(`\n🤖 AI Response: ${response}`);
      console.log("=".repeat(50));
      
      // Small delay between tests
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log("\n✅ All AI tests completed!");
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
  const client = new VelaAIMCPClient();
  
  try {
    // Connect to the server
    await client.connectToServer();
    
    // Check command line arguments
    if (process.argv.includes("--test")) {
      // Run predefined AI tests
      await client.runPredefinedAITests();
    } else if (process.argv.includes("--interactive")) {
      // Start interactive AI chat mode
      await client.interactiveChat();
    } else {
      // Default: show info and start interactive mode
      console.log("🎯 AI-Enhanced MCP Client Ready!");
      console.log("Starting interactive chat mode...\n");
      await client.interactiveChat();
    }
    
  } catch (error) {
    console.error("❌ AI Client error:", error);
    process.exit(1);
  } finally {
    await client.cleanup();
    process.exit(0);
  }
}

// Run the AI client
main();
