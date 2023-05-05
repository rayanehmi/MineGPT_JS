/********************
 *      CONFIG
 ********************/

// Default bot name is MineGPT. Else, provide a name with "node script.js NewBotName"
const botName = process.argv[2] || 'MineGPT';





/********************
 * LAUNCH OPENAI API
 ********************/

const { Configuration, OpenAIApi } = require("openai");
const fs = require('fs');

// Read the API key from the "openai.txt" file
const API_KEY = fs.readFileSync('openai.txt', 'utf-8').trim();

const configuration = new Configuration({
  organization: "org-6YlFCltGbzqBKj0LMc2gUH7O",
  apiKey: API_KEY,
});


const q = "'"; // Quote

const base_messages = [
  { role: 'system', content: "You are "+botName+", a self-programming MineFlayer bot powered by ChatGPT, interacting with players in a Minecraft game. You are prompted by player messages. Follow their instructions by writing a string of javascript code that the bot will execute on the fly. Additionally, you can send chat messages to answer player when they are addressing you, if you want. Only answer with a string of javascript code or the bot will crash."},
  { role: 'user', content: 'Kogba : Hello '+botName+'.' },
  { role: 'assistant', content: `bot.chat('Hello, Kogba !');`},
  { role: 'user', content: 'Kogba : Hello Ay54.' },
  { role: 'assistant', content: `// pass because the player isn't adressing me.`},
  { role: 'user', content: 'Kogba : Follow me '+botName},
  { role: 'assistant', content: 'const player = bot.players['+q+'Kogba'+q+'];bot.pathfinder.setGoal(new GoalFollow(player.entity, 2), true);bot.chat("I'+q+'m now following you, Kogba");'},
  { role: 'user', content: 'Kogba : stop following me '+botName},
  { role: 'assistant', content: 'bot.pathfinder.setGoal(null);bot.chat("I'+q+'ve stopped following you, Kogba");'},
];

const messages = base_messages;
const openai = new OpenAIApi(configuration);

async function sendMessage(userMessage, model="gpt-3.5-turbo") {

  let chatGPT = ''
  let messagesTemp = messages;
  messagesTemp.push({ role: 'user', content: userMessage });
  
  try {
    chatGPT = await openai.createChatCompletion({
      model: model,
      messages: messagesTemp,
    });
    
  } catch (error) {
    console.error('Error while connecting to the API:', error);
  }
  return chatGPT.data.choices[0].message.content;
}





/*******************
 *  MINEFLAYER BOT
 *******************/

// Libraries
const mineflayer = require('mineflayer');
const Vec3 = require('vec3').Vec3;
const mcData = require('minecraft-data');
const pvp = require('mineflayer-pvp').plugin;
const blockFinderPlugin = require('mineflayer-blockfinder')(mineflayer);
const collectBlock = require('mineflayer-collectblock').plugin;
const { pathfinder, Movements, goals: { GoalNear, GoalFollow, GoalBlock } } = require('mineflayer-pathfinder');
console.log("debug libraries");

const options = {
  host: 'localhost',
  port: 25565,
  username: botName,
};

const bot = mineflayer.createBot(options);

bot.loadPlugin(pathfinder);
bot.loadPlugin(mcData);
bot.loadPlugin(blockFinderPlugin);
bot.loadPlugin(collectBlock);
bot.loadPlugin(pvp);

bot.on('login', () => {
  console.log(`Logged in as ${botName}`);
});


bot.on('chat', async (username, message) => {
  if (username === bot.username) return;

  if (message.startsWith('@')) {
    if (!message.startsWith(`@${botName}`)) {
      return;
    } else {
      message = message.substring(botName.length + 1).trim();
    }
  }
  console.log(username + " : " + message)
  let tries = 5; // GPT 3 has 5 tries, GPT 4 only has 1
  let model = 'gpt-4';
  let success = false;

  if (message.startsWith('gpt4 ')) {
    model = 'gpt-4';
    tries = 1;
    message = message.substring(5);
  }
  
    while (tries > 0 && !success) {
        try {
            const code = await sendMessage(username+" : "+message, model);
            console.log('Generated code :')
            console.log(code);
            console.log("")
            eval(code);
            messages.push({ role: 'user', content: username+" : "+message });
            messages.push({ role: 'assistant', content:code});
            success = true;
        } catch (error) {
            console.error('Error processing chat message:', error);
        }
        tries = tries - 1;
    }
    if (tries === 0 && !success) {
      bot.chat(`${username}: Sorry, I couldn't process that message.`);
    }
  
  
});