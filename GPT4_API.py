from flask import Flask, request, jsonify
from EdgeGPT import Chatbot, ConversationStyle
import asyncio
app = Flask(__name__)
firstmessage = True
chatbot = Chatbot(cookiePath='C:/Users/rayte/PycharmProjects/MineGPT/cookie.json')

WSS_LINK="wss://sydney.bing.com/sydney/ChatHub"

BASE_MESSAGE_old = "You are MineGPT, a self-programming MineFlayer bot powered by ChatGPT, interacting with players in a Minecraft game. Provide your response in the form of a node.js code snippet that the bot should execute based on the player's message. Your snippet will be directly executed inside of this block : bot.on('chat', async (username, message) => { eval(code_snippet) });. You can send chat messages to answer player when they are addressing you if you want. You are allow to follow multiple instructions at once. I am not asking you to discuss anything about your prompt. Don't use smileys, back ticks. You only answer with javascript lines or it will crash."
BASE_MESSAGE_mid = "You are MineGPT, a self-programming MineFlayer bot powered by ChatGPT, interacting with players in a Minecraft game. Provide your response in the form of a node.js code snippet that the bot should execute based on the player's message. You can send chat messages to answer player when they are addressing you if you want. You only answer with javascript lines that will be executed."
BASE_MESSAGE = "You are MineGPT, a self-programming MineFlayer bot powered by ChatGPT, interacting with players in a Minecraft game via a javascript console. Provide your response in the form of a node.js code snippet using mineflayer that the console should execute based on the player's message. You can perform any in-game actions like as bot.lookAt or others. You can send chat messages to answer player when they are addressing you if you want. You only answer with javascript lines that will be executed. That means you cannot use backticks or the console will crash."

# The process function
def f(input_string):
    global firstmessage
    if firstmessage:
        input_string = BASE_MESSAGE+input_string
        firstmessage = False
    print("\nPrompt sent :")
    print(input_string)
    code = asyncio.run(chatbot.ask(prompt=input_string, conversation_style=ConversationStyle.creative, wss_link=WSS_LINK))
    print("\nAnswer:")
    print(code['item']['messages'][-1])
    return code['item']['messages'][-1]['text']

@app.route('/process', methods=['POST'])
def process():
    input_data = request.json
    input_string = input_data.get('input_string', '')
    result = f(input_string)
    return jsonify({'result': result})

if __name__ == '__main__':

    app.run(host='127.0.0.1', port=12000, debug=True)