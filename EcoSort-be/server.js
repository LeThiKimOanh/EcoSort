const app = require("./app");
const http = require("http");
const { Server } = require("socket.io");
const { registerChatSocket } = require("./src/socket/chat.socket");
const {
  processSubscriptionReminders,
} = require("./src/services/collector_subscription.service");

const PORT = process.env.PORT || 3000;
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: true,
    credentials: true,
  },
});

app.set("trust proxy", 1);
app.set("io", io);
registerChatSocket(io);

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
  const runSubscriptionMaintenance = () =>
    processSubscriptionReminders().catch((error) => {
      console.error("COLLECTOR SUBSCRIPTION MAINTENANCE ERROR:", error);
    });
  void runSubscriptionMaintenance();
  setInterval(runSubscriptionMaintenance, 6 * 60 * 60 * 1000).unref();
});
