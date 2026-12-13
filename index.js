/**
 * Custome chatbot (AI Agent)
 * Features:
 * 1.A user can have chat with the Agent
 * 2.Agent can browse the internet 
 * 3.Agent can remember the full conversation 
 */

/**
 * future features
 * 1.Frontend integration
 * 2.Add new conversation - Database 
 */


import { ChatGroq } from '@langchain/groq';
import { MemorySaver, MessagesAnnotation, StateGraph } from '@langchain/langgraph';
import { ToolNode } from '@langchain/langgraph/prebuilt';
import { TavilySearch } from '@langchain/tavily';
import readline from 'node:readline/promises'

// for memory across multiple interactions in sigle thread
const checkpointer =new MemorySaver()

// tool for search
const tool = new TavilySearch({
    maxResults:3,
    topic: 'general',

});

// Initialise the tool node 
const tools = [tool];
const toolnode  = new ToolNode(tools);


/**
 * 1. define node function
 * 2. Build the graph
 * 3. compile and invoke the graph
 */

// initialise the LLM 
const llm = new ChatGroq({
    model: "openai/gpt-oss-120b",
    temperature: 0,
    // maxTokens: undefined,
    maxRetries: 2,
    // other params...
}).bindTools(tools);


//node 
async function callModel(state){
    // call the LLM using APIs
    console.log("calling LLM...")

    const response = await llm.invoke(state.messages);

    return {messages:[response]};

    
}

function shouldContinue(state){
    // put the condition 
    // whether to call tool or end 

    const lastMessage = state.messages[state.messages.length - 1];
    // console.log('state',state);
    if(lastMessage.tool_calls.length > 0){
        return 'tools';
    }
    return '__end__';
}

// graph
const workflow = new StateGraph(MessagesAnnotation)
.addNode('agent' ,callModel)
.addNode('tools' , toolnode)
.addEdge('__start__','agent')
.addEdge('tools','agent')
.addConditionalEdges('agent', shouldContinue);

// compile the graph

const app = workflow.compile({checkpointer});


async function main(){
    const rl = readline.createInterface({ input: process.stdin , output: process.stdout});


    while(true){
        const userInput = await rl.question('You:');
        if(userInput == '/bye') break;

        // invoke
        const finalState = await app.invoke({
            messages: [{role: 'user' , content : userInput}],
        },{configurable: {thread_id:'1'}});

        // to get last messege which we got from AI  in state 

        const lastMessage = finalState.messages[finalState.messages.length - 1];

        console.log('AI: ',lastMessage.content); 
    }


    rl.close();
}

main();