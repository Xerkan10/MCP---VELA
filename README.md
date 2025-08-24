# MCP Vela Server

A Model Context Protocol (MCP) server that provides tools for:
- Getting weather information from OpenWeather API
- Retrieving fuel prices from MongoDB database
- Accessing WiFi passwords from MongoDB database

## Features

- **Weather Tool**: Get current weather data for any city using OpenWeather API
- **Fuel Prices Tool**: Query fuel prices from your MongoDB database
- **WiFi Password Tool**: Retrieve WiFi network credentials from your database

## Prerequisites

- Node.js 18+ 
- pnpm package manager
- MongoDB instance (local or remote)
- OpenWeather API key

## Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd MCP---VELA
```

2. Install dependencies:
```bash
pnpm install
```

3. Set up environment variables:
```bash
cp env.example .env
```

Edit `.env` file with your actual values:
```env
WEATHER_API_KEY=your_actual_weather_api_key
WEATHER_BASE_URL=https://api.openweathermap.org/data/2.5/weather
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB_NAME=dashboardyedek
MONGODB_COLLECTION=marinas
OPENAI_API_KEY=your_openai_api_key_here
```

## Database Setup

### MongoDB Collection

The server uses a single **marinas** collection containing comprehensive marina data:

#### marinas collection structure
```json
{
  "_id": "ObjectId",
  "marina_id": "miami_beach_marina",
  "name": "Miami Beach Marina",
  "address": {
    "street": "300 Alton Rd",
    "city": "Miami Beach",
    "state": "FL",
    "country": "USA",
    "postal_code": "33139"
  },
  "coordinates": {
    "latitude": 25.7617,
    "longitude": -80.1918
  },
  "fuel_prices": {
    "gasoline": { "price": 4.25, "last_updated": "2024-01-01T00:00:00.000Z" },
    "diesel": { "price": 4.85, "last_updated": "2024-01-01T00:00:00.000Z" }
  },
  "wifi_networks": [
    {
      "ssid": "Marina_Guest",
      "password": "marina123",
      "security": "WPA2",
      "notes": "Guest WiFi for visitors"
    }
  ],
  "amenities": { "fuel": true, "wifi": true, "restrooms": true },
  "operating_hours": { "monday": "06:00-22:00" },
  "contact": { "phone": "+1-305-555-0123" },
  "created_at": "2024-01-01T00:00:00.000Z",
  "updated_at": "2024-01-01T00:00:00.000Z"
}
```

## Usage

### Development Mode
```bash
pnpm dev
```

### Production Build
```bash
pnpm build
pnpm start
```

### Clean Build
```bash
pnpm clean
pnpm build
```

## 🧪 Testing with MCP Client

The project includes an MCP client for testing your tools. This follows the MCP specification and allows you to interact with your server tools programmatically.

### Run Predefined Tests
```bash
pnpm client:test
```

### Interactive Testing Mode
```bash
pnpm client:interactive
```

### Custom Client Usage
```bash
pnpm client
```

### Interactive Mode Commands
- `list` - Show all available tools
- `test <tool_name> [args]` - Test a specific tool
- `examples` - Show example tool calls
- `quit` - Exit the client

### Example Tool Calls
```bash
# Test weather tool
test get_weather city=London

# Test fuel prices tool
test get_fuel_prices name="Miami Beach Marina"

# Test WiFi password tool
test get_wifi_password name="Miami Beach Marina" networkName=Guest
```

## 🤖 AI-Enhanced MCP Client

The project now includes an **AI-powered MCP client** that uses OpenAI GPT-4 to intelligently handle natural language queries and automatically select which tools to use.

### Features
- **🧠 Natural Language Processing**: Ask questions in plain English
- **🔧 Intelligent Tool Selection**: AI automatically chooses which tools to use
- **📊 Multi-Tool Queries**: Handle complex requests that need multiple tools
- **💬 Conversational Interface**: Get helpful, natural responses

### Run AI Tests
```bash
pnpm ai:test
```

### Interactive AI Chat
```bash
pnpm ai:interactive
```

### Default AI Mode
```bash
pnpm ai
```

### Example Natural Language Queries
```bash
# Simple queries
> What's the weather like in London?
> Get me fuel prices for Miami Beach Marina
> What WiFi networks are available at Miami Beach Marina?

# Complex multi-tool queries
> Tell me about the weather in Paris and fuel prices at any marina
> Get me fuel prices and WiFi info for Miami Beach Marina
> What's the weather like in New York and what are the fuel prices?
```

### AI Client Commands
- `help` - Show available commands and examples
- `quit` or `exit` - Exit the AI chat

## Tools

### get_weather
Get current weather information for a specific city or coordinates.

**Parameters:**
- `city` (optional): City name
- `countryCode` (optional): Country code (e.g., "US", "GB")
- `lat` (optional): Latitude coordinate (use with lon)
- `lon` (optional): Longitude coordinate (use with lat)

**Note:** Provide either city name or coordinates (lat/lon). If using city name, countryCode is optional.

**Examples:**

City name:
```json
{
  "city": "New York",
  "countryCode": "US"
}
```

Coordinates:
```json
{
  "lat": 40.7128,
  "lon": -74.0060
}
```

### get_fuel_prices
Get fuel prices from marinas in the database.

**Parameters:**
- `name` (optional): The marina name to get fuel prices for
- `fuelType` (optional): Filter by fuel type (e.g., 'gasoline', 'diesel')

**Examples:**
```json
{
  "name": "Miami Beach Marina"
}
```

```json
{
  "name": "Miami Beach Marina",
  "fuelType": "diesel"
}
```

### get_wifi_password
Get WiFi network passwords from marinas in the database.

**Parameters:**
- `name` (optional): The marina name to get WiFi networks for
- `networkName` (optional): Filter by specific WiFi network name (SSID)

**Examples:**
```json
{
  "name": "Miami Beach Marina"
}
```

```json
{
  "name": "Miami Beach Marina",
  "networkName": "Guest"
}
```

## Configuration

### OpenWeather API
1. Sign up at [OpenWeather](https://openweathermap.org/api)
2. Get your API key
3. Add it to your `.env` file

### MongoDB
1. Ensure MongoDB is running
2. Create the required collections with sample data
3. Update the connection string in `.env` if needed

## Error Handling

The server includes comprehensive error handling:
- API key validation
- Database connection checks
- Graceful fallbacks for missing data
- Informative error messages

## Development

### Project Structure
```
src/
├── index.ts          # Main server entry point
├── tools/
│   ├── weather.ts    # Weather tool implementation
│   ├── fuel-prices.ts # Fuel prices tool implementation
│   └── wifi-password.ts # WiFi password tool implementation
```

### Adding New Tools
1. Create a new tool class in `src/tools/`
2. Implement the `Tool` interface
3. Add the tool to the server in `src/index.ts`
4. Update the tool handler switch statement

## License

MIT License
