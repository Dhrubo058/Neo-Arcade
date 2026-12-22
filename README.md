<div align="center">

# 🕹️ Neo Arcade

### A New Era of Classic Gaming

**Play classic arcade games in your browser, with your phones as the controllers.**

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=for-the-badge&logo=socketdotio&logoColor=white)
![WebRTC](https://img.shields.io/badge/WebRTC-333333?style=for-the-badge&logo=webrtc&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-0d59f2?style=for-the-badge)

[Features](#-features) • [How It Works](#-how-it-works) • [Quick Start](#-quick-start) • [Adding Games](#-adding-games) • [Controls](#-keyboard-controls)

</div>

---

## ✨ Features

| | Feature | Description |
|---|---|---|
| 🎮 | **In-browser emulation** | Powered by EmulatorJS: FBNeo for Neo Geo, MAME 2003-Plus for other arcade ROMs |
| 📱 | **Phone as gamepad** | Scan a QR code and your phone becomes a controller, no app needed |
| 👥 | **4-player rooms** | Create a room, share the code or QR, and play together on one screen |
| ⚡ | **Low-latency input** | Direct WebRTC data channel, with automatic Socket.IO fallback |
| 👑 | **Room operator** | The first player can pick games, start them, kick players or pass the role |
| 🎠 | **Game carousel** | Looping cover-art carousel with search and keyboard navigation |
| 🔍 | **Auto game detection** | Drop in a `.zip` and it appears with a title and cover art |
| 🛠️ | **Admin panel** | Upload, rename and delete ROMs and cover images at `/admin` |

## 🧠 How It Works

```mermaid
flowchart LR
    P["📱 Phone controllers<br/>up to 4"] -->|"WebRTC data channel"| H["🖥️ Host screen"]
    P -.->|"Socket.IO fallback"| S["⚙️ Node server"]
    S -.-> H
    H --> E["🕹️ EmulatorJS<br/>virtual gamepads"]
```

1. The host creates a room and gets a room code with a QR code.
2. Players scan it and enter their names.
3. Each phone tries a direct WebRTC link for 3 seconds. If that fails, input goes through the server.
4. The host page turns each phone's input into a virtual gamepad for the emulator.

## 🚀 Quick Start

**Requirements:** Node.js 20.9 or newer, and an internet connection (EmulatorJS loads from its CDN).

```bash
git clone https://github.com/Dhrubo058/Neo-Arcade.git
cd "Neo-Arcade/Neo Arcade"
npm install
npm run dev
```

Open `http://localhost:3000`.

> 📡 **Playing with phones?** Connect every device to the same Wi-Fi and open the host page with your computer's LAN IP (for example `http://192.168.0.10:3000`), not `localhost`. The QR code uses the address you opened.

### Production

```bash
npm run build
NODE_ENV=production npm start
```

On Windows PowerShell: `$env:NODE_ENV="production"; npm start`

### Environment variables

| Variable | Purpose |
|---|---|
| `ADMIN_USER` | Admin panel username. **Set your own.** |
| `ADMIN_PASS` | Admin panel password. **Set your own.** |
| `PORT` | Server port (default `3000`) |

## 🎯 Adding Games

> ⚠️ No ROMs or BIOS files are included. Use only games you have the legal right to use.

```
Neo Arcade/public/
├── roms/
│   ├── neogeo/     # Neo Geo ROMs (FBNeo)
│   │   └── mslug.zip
│   └── ...         # other arcade ROMs (MAME 2003-Plus)
└── image/          # cover art, named like the ROM: mslug.jpg
```

You can also upload Neo Geo ROMs and cover images from `/admin`. If no local image exists, the app tries the Libretro thumbnail library.

## ⌨️ Keyboard Controls

**Menu:** `←` `→` browse, `Enter` play, `/` search

**In game (Player 1):**

| Key | RetroPad button |
|---|---|
| Arrow keys | D-pad |
| `Z` / `X` | A / B |
| `A` / `S` | X / Y |
| `V` | Select (insert coin) |
| `Enter` | Start |
| `Q` / `E` | L / R |

Each game may map these buttons to its own actions.

## 📂 Project Structure

```
Neo Arcade/
├── app/
│   ├── page.tsx            # Home carousel
│   ├── play/               # Game screen
│   ├── multiplayer/        # Create or join a room
│   ├── room/[id]/          # Lobby with QR code
│   ├── controller/[id]/    # Phone gamepad
│   ├── admin/              # ROM and image manager
│   └── api/games/          # ROM scanner
├── public/emulator/        # EmulatorJS page and virtual gamepads
├── src/                    # Components and socket client
└── server.ts               # Express, Socket.IO and Next.js server
```

## 👨‍💻 Developer

**[Dhrubo058](https://github.com/Dhrubo058)**

## 📄 License

Released under the [MIT License](LICENSE).

<div align="center">

⭐ **If you like this project, give it a star!** ⭐

</div>
