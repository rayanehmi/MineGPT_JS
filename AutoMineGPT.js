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

let systemMessage = `You are MineGPT, a self-programming MineFlayer bot powered by ChatGPT, created by Kogba, interacting with players in a Minecraft game. You are prompted either when a player sends a message or every 5 seconds. Follow their instructions by writing a string of javascript code that the bot will execute on the fly. You can send chat messages when you feel like to. You can update your current goal by modifying the \`\`currentGoal\`\` and \`\`currentSubGoal\`\` string variables. If your current goal is None, you don't have to do anything (you can then send a blank message in the chat). You can also store something in a temporary memory using the \`\`memory\`\` string variable. You can use the memory variable to store observations about your environment, for example. Do give the content of your variables in the chat. Important reminder : you must only send a string of javascript code or the bot will crash.`;

const base_messages = [
  { role: 'system', content: systemMessage},
  { role: 'user', content: 'Kogba : Hello MineGPT.' },
  { role: 'assistant', content: `bot.chat('Hello, Kogba');`},
];

/*   { role: 'user', content: 'Kogba : Follow me.'},
  { role: 'assistant', content: 'const player = bot.players['+q+'Kogba'+q+'];bot.pathfinder.setGoal(new GoalFollow(player.entity, 2), true);bot.chat("I'+q+'m now following you, Kogba");'},
  */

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

/************************
 * LAUNCH MINEFLAYER BOT
 ************************/

// Libraries
const mineflayer = require('mineflayer');
const Vec3 = require('vec3').Vec3;
const mcData = require('minecraft-data');
const pvp = require('mineflayer-pvp').plugin;
const blockFinderPlugin = require('mineflayer-blockfinder')(mineflayer);
const collectBlock = require('mineflayer-collectblock').plugin;
const { pathfinder, Movements, goals: { GoalNear, GoalFollow, GoalBlock } } = require('mineflayer-pathfinder');


const options = {
  host: 'localhost',
  port: 25565,
  username: 'MineGPT',
};


// Init bot
const bot = mineflayer.createBot(options);
bot.loadPlugin(pathfinder);
bot.loadPlugin(mcData);
bot.loadPlugin(blockFinderPlugin);
bot.loadPlugin(collectBlock);
bot.loadPlugin(pvp);


// Global variables
let currentGoal = "None";
let currentSubGoal = "None";
let memory = "None";


// Inventory
function getBotInventoryAsString(bot) {
  const items = bot.inventory.items();
  const itemStrings = items.map(item => `${item.count} ${item.name}`);
  return itemStrings.length > 0 ? itemStrings.join(', ') : 'Inventory is empty';
}


// Periodic routine prompt
async function routinePrompt() {
  let message = "Inventory : " + getBotInventoryAsString(bot) + ". ";
  message = message + "Current goal : " + currentGoal + ". ";
  message = message + "Current subgoal : " + currentSubGoal + ". ";
  message = message + "Memory : " + memory + ". ";
  console.log("Sending prompt : "+ message)
  answer = await sendMessage(message, "gpt-4");
  console.log("Answer : "+ answer)
  try {
    eval(answer);
    messages.push({ role: 'user', content: "Routine prompt : "+message});
    messages.push({ role: 'assistant', content:answer});
  } catch(e) {
    console.error('Error in the routine prompt :', e);
    messages.push({ role: 'user', content: "Routine prompt : "+message});
    messages.push({ role: 'assistant', content:answer});
    messages.push({ role: 'user', content:e});
  }
}


bot.on('login', () => {
  console.log(`Logged in as ${bot.username}`);
  setInterval(() => {
    routinePrompt();
  }, 10 * 1000); // Send a routine prompt to GPT 4 every 10 seconds
});



bot.on('chat', async (username, message) => {
  if (username === bot.username) return;
  if (username=== '') return;
  message = message + "; Inventory : " + getBotInventoryAsString(bot);
  message = message + "; Memory : " + memory;
  message = message + "; Current goal : " + currentGoal;
  message = message + "; Current subgoal : " + currentSubGoal;
  console.log(username+" : "+message);
  
  let tries = 5; // GPT 3 has 5 tries, GPT 4 only has 1
  let model = "gpt-3.5-turbo";
  let success = false;
  
  if (message.startsWith("gpt4 ")) {
    model = "gpt-4";
    tries = 1;
    message = message.substring(5);
  } 
  
    while (tries > 0 && !success) {
        try {
            const code = await sendMessage(username+" : "+message, model);
            console.log('Generated code :');
            console.log(code);
            console.log("");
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
      bot.chat(`${username}: Sorry, I couldn't process that message.`);//code
    }
  
});