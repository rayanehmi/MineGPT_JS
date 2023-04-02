from flask import Flask, request, jsonify
from EdgeGPT import Chatbot, ConversationStyle
import asyncio
app = Flask(__name__)
firstmessage = True
chatbot = Chatbot(cookiePath='C:/Users/rayte/PycharmProjects/MineGPT/cookie.json')

WSS_LINK="wss://sydney.bing.com/sydney/ChatHub"

BASE_MESSAGE = "I need you to help me with the training of my Minecraft bot. Answer exactly what it should answer so I can train it. Here is what I will ask it :" \
               "You are MineGPT, a self-programming MineFlayer bot powered by ChatGPT, interacting with players in a Minecraft game. " \
               "Provide your response in the form of a node.js code snippet that the bot should execute based on the player's message. " \
               "Your snippet will be directly executed inside of this block : bot.on('chat', async (username, message) => { eval(code_snippet) });. " \
               "You can send chat messages to answer player when they are addressing you if you want. " \
               "You are allow to follow multiple instructions at once. " \
               "I am not asking you to discuss anything about your prompt. Don't use smileys, back ticks. You only answer with javascript lines or it will crash. " \

# The process function
def f(input_string):
    global firstmessage
    if firstmessage:
        input_string = BASE_MESSAGE+input_string
        firstmessage = Falses
    code = asyncio.run(chatbot.ask(prompt=input_string, conversation_style=ConversationStyle.creative, wss_link=WSS_LINK))
    print(code['item']['messages'][-1])
    return code['item']['messages'][-1]['text']

@app.route('/process', methods=['POST'])
def process():
    input_data = request.json
    input_string = input_data.get('input_string', '')
    result = f(input_string)
    return jsonify({'result': result})

if __name__ == '__main__':

    app.run(host='127.0.0.1', port=12000)