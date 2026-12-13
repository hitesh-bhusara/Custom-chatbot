import { ChatGroq } from '@langchain/groq';
import { MessagesAnnotation, StateGraph } from '@langchain/langgraph';
import readline from 'node:readline/promises'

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
})


//node 
async function callModel(state){
    // call the LLM using APIs
    console.log("calling LLM...")

    const response = await llm.invoke(state.messages);

    return {messages:[response]};

    
}

// graph
const workflow = new StateGraph(MessagesAnnotation).addNode('agent' ,callModel)
.addEdge('__start__','agent')
.addEdge('agent','__end__');

// compile the graph

const app = workflow.compile();


async function main(){
    const rl = readline.createInterface({ input: process.stdin , output: process.stdout});


    while(true){
        const userInput = await rl.question('You:');
        if(userInput == '/bye') break;

        // invoke
        const finalState = await app.invoke({
            messages: [{role: 'user' , content : userInput}],
        });

        // to get last messege which we got from AI  in state 

        const lastMessage = finalState.messages[finalState.messages.length - 1];

        console.log('AI: ',lastMessage.content); 
    }


    rl.close();
}

main();