const app = require("./app");
const http = require("http");
const { Server } = require("socket.io");
const { registerChatSocket } = require("./src/socket/chat.socket");

const PORT = process.env.PORT || 3000;
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: true,
    credentials: true,
  },
});

app.set("io", io);
registerChatSocket(io);

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
