/********************
 * LAUNCH PYTHON API
 ********************/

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

async function testApi(inputString) {
  try {
    const response = await axios.post(API_URL, { input_string: inputString });
    console.log(`Result of f("${inputString}"):`, response.data.result);
  } catch (error) {
    console.error('Error calling the API:', error.message);
  }
}

//testApi('test');

/************************
 * LAUNCH MINEFLAYER BOT
 ***********************/

// Libraries
const mineflayer = require('mineflayer');
const Vec3 = require('Vec3');
const mcData = require('minecraft-data')
const { pathfinder, Movements, goals: { GoalNear } } = require('mineflayer-pathfinder')


const options = {
  host: 'localhost',
  port: 25565,
  username: 'MineGPT',
};

const bot = mineflayer.createBot(options);

bot.loadPlugin(pathfinder)

bot.on('login', () => {
  console.log(`Logged in as ${bot.username}`);
});

bot.on('chat', async (username, message) => {
  if (username === bot.username) return;

  try {
    bot.chat('GPT-4 is generating code...');
    const { data } = await axios.post(API_URL, { input_string: username+" : "+message });
    const code = data.result;
    console.log('Generated code :')
    console.log(code);
    eval(code);
  } catch (error) {
    console.error('Error processing chat message:', error);
    bot.chat(`${username}: Sorry, I couldn't process that message.`);
  }
});