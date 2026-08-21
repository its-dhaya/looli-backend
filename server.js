const express = require("express");
const cors = require("cors");
const { spawn } = require("child_process");

const app = express();

app.use(cors());
app.use(express.json());

// ==============================
// HEALTH CHECK
// ==============================

app.get("/", (req, res) => {
  console.log("Health check requested from:", req.ip);

  res.json({
    status: "ok",
    message: "Looli backend is running",
  });
});

// ==============================
// AUDIO STREAM
// ==============================

app.get("/audio/:videoId", (req, res) => {
  const { videoId } = req.params;

  console.log("\n==============================");
  console.log(`Streaming audio for: ${videoId}`);

  const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;

  const ytDlp = spawn("python3", [
    "-m",
    "yt_dlp",
    "--no-playlist",
    "--no-warnings",
    "-f",
    "bestaudio[ext=m4a]/bestaudio/best",
    "-o",
    "-",
    videoUrl,
  ]);

  let startedStreaming = false;
  let errorOutput = "";

  // AUDIO DATA
  ytDlp.stdout.on("data", (chunk) => {
    if (!startedStreaming) {
      startedStreaming = true;

      console.log("Audio stream started");

      res.status(200);
      res.setHeader("Content-Type", "audio/mp4");
      res.setHeader("Transfer-Encoding", "chunked");
      res.setHeader("Access-Control-Allow-Origin", "*");
    }

    res.write(chunk);
  });

  // YT-DLP ERRORS
  ytDlp.stderr.on("data", (data) => {
    const message = data.toString();

    errorOutput += message;

    console.error(`YTDLP ERROR: ${message}`);
  });

  // PROCESS ERROR
  ytDlp.on("error", (error) => {
    console.error("Failed to start yt-dlp:", error);

    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        error: "Failed to start yt-dlp",
      });
    }
  });

  // PROCESS FINISHED
  ytDlp.on("close", (code) => {
    console.log(`yt-dlp finished with code: ${code}`);
    console.log("==============================\n");

    // yt-dlp failed before sending audio
    if (code !== 0 && !startedStreaming) {
      if (!res.headersSent) {
        res.status(500).json({
          success: false,
          error: "Failed to fetch audio from YouTube",
          details: errorOutput,
        });
      }

      return;
    }

    if (!res.writableEnded) {
      res.end();
    }
  });

  // CLIENT DISCONNECTED
  req.on("close", () => {
    console.log("Client disconnected. Stopping yt-dlp.");

    if (!ytDlp.killed) {
      ytDlp.kill();
    }
  });
});

// ==============================
// START SERVER
// ==============================

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Looli backend running on port ${PORT}`);
});
