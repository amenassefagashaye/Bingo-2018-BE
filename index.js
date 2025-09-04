const express = require("express");
const app = express();
const cors = require("cors");
const fs = require("fs");
const http = require("http");
const WebSocket = require("ws");

app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Load or initialize data
let data = { users: [], calledNumbers: [], winners: [] };
const dataFile = "./data.json";
if(fs.existsSync(dataFile)) data = JSON.parse(fs.readFileSync(dataFile));

// Save data
function saveData(){ fs.writeFileSync(dataFile, JSON.stringify(data,null,2)); }

// Register user
app.post("/register", (req,res)=>{
    const user = req.body;
    data.users.push({...user, balance:0, bingo:false});
    saveData();
    res.json({ status:"ok", userId: user.id });
});

// Withdraw
app.post("/withdraw", (req,res)=>{
    const { id, amount } = req.body;
    const user = data.users.find(u=>u.id===id);
    if(!user) return res.status(404).json({error:"User not found"});
    if(amount > user.balance) return res.status(400).json({error:"Insufficient balance"});
    user.balance -= amount;
    saveData();
    console.log(`Withdraw request: ${id} -> ${amount}`);
    res.json({status:"ok"});
});

// Called numbers
app.get("/calledNumbers", (req,res)=> res.json(data.calledNumbers));

// WebSocket live
wss.on("connection", ws=>{
    ws.send("Welcome to Bingo!");
});

// Admin: call number every 10s
setInterval(()=>{
    if(data.calledNumbers.length>=75) return;
    let num;
    do { num = Math.floor(Math.random()*75)+1 } while(data.calledNumbers.includes(num));
    data.calledNumbers.push(num);
    saveData();
    wss.clients.forEach(c => { if(c.readyState===WebSocket.OPEN) c.send(num.toString()); });
},10000);

const PORT = process.env.PORT || 3000;
server.listen(PORT, ()=>console.log("Backend running on port", PORT));
