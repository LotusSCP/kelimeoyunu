import express from "express";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Server } from "socket.io";
import type { ClientRole, Command } from "../../shared/index.ts";
import { Game } from "./game.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3001);
const HOST = process.env.HOST ?? "0.0.0.0";

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: true },
});

const game = new Game();
let writableHostId: string | null = null;

const webDist = path.resolve(__dirname, "../../web/dist");
app.use(express.static(webDist));
app.get("*", (_req, res, next) => {
  res.sendFile(path.join(webDist, "index.html"), (err) => {
    if (err) next();
  });
});

function parseRole(raw: unknown): ClientRole {
  if (raw === "host" || raw === "buzz") return raw;
  return "display";
}

function broadcast() {
  for (const socket of io.sockets.sockets.values()) {
    const role = socket.data.role as ClientRole | undefined;
    if (role === "display" || role === "buzz") {
      socket.emit("state:public", game.publicSnapshot());
    } else if (role === "host") {
      socket.emit("state:host", game.hostSnapshot(socket.id === writableHostId));
    }
  }
}

game.subscribe(broadcast);

io.on("connection", (socket) => {
  const role = parseRole(socket.handshake.query.role);
  socket.data.role = role;

  if (role === "display") {
    game.displayCount += 1;
    socket.emit("state:public", game.publicSnapshot());
  } else if (role === "buzz") {
    game.buzzCount += 1;
    socket.emit("state:public", game.publicSnapshot());
  } else {
    writableHostId = socket.id;
    socket.emit("state:host", game.hostSnapshot(true));
  }
  broadcast();

  socket.on("host:command", (command: Command) => {
    if (!command || typeof command !== "object" || !("type" in command)) return;
    if (role === "buzz") {
      if (command.type !== "buzz") return;
      game.apply(command);
      return;
    }
    if (role !== "host") return;
    if (socket.id !== writableHostId) return;
    game.apply(command);
  });

  socket.on("disconnect", () => {
    if (role === "display") {
      game.displayCount = Math.max(0, game.displayCount - 1);
    }
    if (role === "buzz") {
      game.buzzCount = Math.max(0, game.buzzCount - 1);
    }
    if (socket.id === writableHostId) {
      writableHostId = null;
      for (const other of io.sockets.sockets.values()) {
        if (other.data.role === "host") {
          writableHostId = other.id;
          break;
        }
      }
    }
    broadcast();
  });
});

function lanAddresses() {
  const extras: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const net of list ?? []) {
      if (net.family === "IPv4" && !net.internal) extras.push(net.address);
    }
  }
  return extras;
}

httpServer.listen(PORT, HOST, () => {
  console.log(`Kelime Zinciri http://localhost:${PORT}/display`);
  console.log(`Host          http://localhost:${PORT}/host`);
  console.log(`Buzzer        http://localhost:${PORT}/buzz`);
  for (const ip of lanAddresses()) {
    console.log(`LAN LED       http://${ip}:${PORT}/display`);
    console.log(`LAN host      http://${ip}:${PORT}/host`);
    console.log(`LAN buzzer    http://${ip}:${PORT}/buzz`);
    console.log(`OBS overlay   http://${ip}:${PORT}/display?overlay=1`);
  }
});
