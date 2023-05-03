/********************
 * LAUNCH PYTHON API
 ********************/
console.log("debug python")

const { spawn } = require('child_process');

// Start the Python API
const pythonApi = spawn('python', ['GPT4_API.py']);

// Log output and errors from the Python API
pythonApi.stdout.on('data', (data) => {
    console.log(`Python API stdout: ${data}`);
});

pythonApi.stderr.on('data', (data) => {
    console.error(`Python API stderr: ${data}`);
});

// Handle Python API exit
pythonApi.on('close', (code) => {
    console.log(`Python API exited with code ${code}`);
});

const axios = require('axios');
const API_URL = 'http://localhost:12000/process';


/********************
 * LAUNCH OPENAI API
 ********************/
console.log("debug openai")

const { Configuration, OpenAIApi } = require("openai");
const fs = require('fs');

// Read the API key from the "openai.txt" file
const API_KEY = fs.readFileSync('openai.txt', 'utf-8').trim();


const configuration = new Configuration({
    organization: "org-6YlFCltGbzqBKj0LMc2gUH7O",
    apiKey: API_KEY,
});

const q = "'";

const base_messages = [
  { role: 'system', content: "You simulate MineGPT, a self-programming MineFlayer bot powered by ChatGPT, interacting with players in a Minecraft game. You will receive player messages. Follow their instructions by writing a string of javascript code that the bot will execute. Additionally, you can send chat messages to answer player when they are addressing you if you want. Do NOT redefine the bot.on('chat', async (username, message) =>) method. Only answer with a string of javascript code or the bot will crash. Do not talk, only answer with the string of javascript code."},
  { role: 'user', content: 'Kogba : Defend me from mobs.' },
  { role: 'assistant', content: `const attackMobs = () => Object.values(bot.entities).filter(entity => entity.kind === 'Hostile mobs' && bot.entity.position.distanceTo(entity.position) < 8).forEach(target => bot.pvp.attack(target)); setInterval(attackMobs, 500);`},
  { role: 'user', content: 'Kogba : Can you look at the pig ?' },
  { role: 'assistant', content: 'const pigEntity = bot.nearestEntity(entity => entity.type === '+q+'mob'+q+' && entity.mobType === '+q+'Pig'+q+');if (pigEntity) {const { x, y, z } = pigEntity.position;bot.lookAt(new Vec3(x, y + 1,5, z), true);} //adjust offset to the height of eyes'},
  { role: 'user', content: 'Kogba : Follow me.'},
  { role: 'assistant', content: 'const player = bot.players['+q+'Kogba'+q+'];bot.pathfinder.setGoal(new GoalFollow(player.entity, 2), true);bot.chat("I'+q+'m now following you, Kogba");'},
  { role: 'user', content: 'Kogba : What is 1+1 ?'},
  { role: 'assistant', content: 'bot.chat("1+1 is equal to 2.")'}
];


const messages = base_messages;

const openai = new OpenAIApi(configuration);

async function sendMessage(userMessage) {

  let chatGPT = ''
  let messagesTemp = messages;
  messagesTemp.push({ role: 'user', content: userMessage });
  
  try {
    chatGPT = await openai.createChatCompletion({
      model: 'gpt-3.5-turbo',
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
console.log("debug libraries");

const options = {
  host: 'localhost',
  port: 37545,
  username: 'MineGPT',
};

const bot = mineflayer.createBot(options);

bot.loadPlugin(pathfinder);
bot.loadPlugin(mcData);
bot.loadPlugin(blockFinderPlugin);
bot.loadPlugin(collectBlock);
bot.loadPlugin(pvp);
console.log("debug loading");

bot.on('login', () => {
  console.log(`Logged in as ${bot.username}`);
});


bot.on('chat', async (username, message) => {
  if (username === bot.username) return;
  if (username=== '') return;

  let tries = 5;
  let success = false;
  console.log(username+" : "+message);
  if (message.startsWith("gpt4 ")) {
    try {
        bot.chat('GPT-4 is generating code...');
        const { data } = await axios.post(API_URL, { input_string: username+" : "+message.substring(5) });
        const code = data.result;
        console.log('Generated code :')
        console.log(code);
        console.log("")
        eval(code);
        
        if (messages.length === 18) { // Supprime les 8e et 9e messages (qui ne sont pas des messages de bases) quand la taille atteint 18
            messages.splice(7, 2);
        }
        
        messages.push({ role: 'user', content: username+" : "+message.substring(5) });
        messages.push({ role: 'assistant', content:code});
    } catch (error) {
        console.error('Error processing chat message:', error);
        bot.chat(`${username}: Sorry, GPT-4 made an error.`);
    }
  } else {
    while (tries > 0 && !success) {
        try {
            const code = await sendMessage(username+" : "+message);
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
    if (tries === 0) {
      bot.chat(`${username}: Sorry, I couldn't process that message. Start your message with "gpt4 " to ask my big brother.`);//code
    }
  }
  
});